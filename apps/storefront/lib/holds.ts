import { revalidateTag } from 'next/cache'
import { getReservationById, transitionReservation } from './db'
import { setPieceStatus } from './catalog'
import { stripe } from './stripe'

export type ReleaseResult =
  | { ok: true; warnings: string[] }
  | { ok: false; status: number; error: string }

/**
 * Human-gated release of an expired wire hold (Boundary 2). The owner calls
 * this ONLY after checking the wire did NOT arrive. It is the ONLY path that
 * returns an admin_hold piece to sale. Used by the /admin Release button and
 * the scripted POST /api/admin/release-item.
 */
export async function releaseHold(reservationId: string): Promise<ReleaseResult> {
  const reservation = await getReservationById(reservationId)
  if (!reservation) return { ok: false, status: 404, error: 'Reservation not found' }

  // Only admin_hold may be released — never `reserved` (wire may still clear) or `completed`.
  if (reservation.status !== 'admin_hold') {
    return {
      ok: false,
      status: 409,
      error: `Cannot release a reservation with status '${reservation.status}'. Only 'admin_hold' items can be released.`,
    }
  }

  // Kill the wire PaymentIntent FIRST, otherwise the buyer's bank details stay valid,
  // a late wire settles it, and the piece is sold twice. If the money is in, refuse.
  if (reservation.stripe_pi_id) {
    try {
      const pi = await stripe.paymentIntents.retrieve(reservation.stripe_pi_id)
      if (pi.status === 'succeeded' || pi.status === 'processing') {
        return { ok: false, status: 409, error: `Stripe shows this payment as '${pi.status}' — the wire arrived. Do not release; fulfil the order.` }
      }
      if (pi.status !== 'canceled') {
        await stripe.paymentIntents.cancel(pi.id, { cancellation_reason: 'abandoned' })
      }
    } catch (err) {
      console.error('[holds] could not cancel PaymentIntent:', err)
      return { ok: false, status: 502, error: 'Could not cancel the Stripe payment for this hold — nothing was released. Try again, or cancel it in the Stripe Dashboard first.' }
    }
  }

  const released = await transitionReservation(reservationId, 'admin_hold', 'released')
  if (!released) return { ok: false, status: 409, error: 'Reservation changed while releasing — reload and retry' }

  const warnings: string[] = []
  await setPieceStatus(reservation.product_id, 'available').catch((err) => {
    console.error('[holds] status update failed:', err)
    warnings.push('Could not put the piece back on sale — check it in the admin area')
  })
  revalidateTag('products')
  console.log(`[holds] reservation ${reservationId} released by admin (product ${reservation.product_id})`)
  return { ok: true, warnings }
}
