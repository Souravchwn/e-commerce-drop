import { NextResponse }  from 'next/server'
import { revalidateTag } from 'next/cache'
import { getReservationById, transitionReservation } from '../../../../lib/db'
import { setStatusByMedusaId } from '../../../../lib/sanity'
import { stripe } from '../../../../lib/stripe'
import { hasBearer } from '../../../../lib/auth'

export const runtime = 'nodejs'

// Human-gated inventory release endpoint (Boundary 2).
// The store owner calls this ONLY after verifying the wire was NOT received.
// This is the ONLY path that returns an item to the live storefront.
export async function POST(req: Request): Promise<Response> {
  // ── 1. Verify admin secret (constant-time, fails closed if unset) ────────────
  if (!hasBearer(req, 'ADMIN_API_SECRET')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  let body: { reservationId?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { reservationId } = body
  if (!reservationId || typeof reservationId !== 'string' || !/^[0-9a-f-]{36}$/i.test(reservationId)) {
    return NextResponse.json({ error: 'reservationId (uuid) is required' }, { status: 400 })
  }

  // ── 2. Fetch reservation ──────────────────────────────────────────────────────
  const reservation = await getReservationById(reservationId)
  if (!reservation) {
    return NextResponse.json({ error: 'Reservation not found' }, { status: 404 })
  }

  // ── 3. Guard: only admin_hold reservations may be released ───────────────────
  if (reservation.status !== 'admin_hold') {
    return NextResponse.json(
      {
        error: `Cannot release a reservation with status '${reservation.status}'. Only 'admin_hold' items can be manually released.`,
      },
      { status: 409 },
    )
  }

  // ── 4. Kill the wire PaymentIntent FIRST ──────────────────────────────────────
  // Otherwise the buyer's bank instructions stay valid, a late wire settles the
  // PI, and the piece is sold twice. If Stripe already has the money, refuse.
  if (reservation.stripe_pi_id) {
    try {
      const pi = await stripe.paymentIntents.retrieve(reservation.stripe_pi_id)
      if (pi.status === 'succeeded' || pi.status === 'processing') {
        return NextResponse.json(
          { error: `Stripe shows this payment as '${pi.status}' — the wire arrived. Do not release; fulfil the order.` },
          { status: 409 },
        )
      }
      if (pi.status !== 'canceled') {
        await stripe.paymentIntents.cancel(pi.id, { cancellation_reason: 'abandoned' })
      }
    } catch (err) {
      console.error('[release-item] could not cancel PaymentIntent:', err)
      return NextResponse.json(
        { error: 'Could not cancel the Stripe payment for this hold — nothing was released. Try again or cancel it in the Stripe Dashboard first.' },
        { status: 502 },
      )
    }
  }

  // ── 5. admin_hold → released (compare-and-set) ────────────────────────────────
  const released = await transitionReservation(reservationId, 'admin_hold', 'released')
  if (!released) {
    return NextResponse.json({ error: 'Reservation changed while releasing — reload and retry' }, { status: 409 })
  }

  // ── 6. Restore Medusa product to 'published' ──────────────────────────────────
  const warnings: string[] = []
  if (reservation.product_id.startsWith('prod_')) {
    const { setProductStatus } = await import('../../../../lib/medusa-admin')
    const ok = await setProductStatus(reservation.product_id, 'published').catch(() => false)
    if (!ok) warnings.push('Medusa publish failed — run Sync products to restore visibility')
  }

  // ── 7. Sanity → live ──────────────────────────────────────────────────────────
  await setStatusByMedusaId(reservation.product_id, 'live').catch((err) => {
    console.error('[release-item] Sanity status update failed:', err)
    warnings.push('Sanity status update failed')
  })

  // ── 8. Bust Next.js cache ──────────────────────────────────────────────────────
  revalidateTag('products')
  revalidateTag(`product-${reservation.product_id}`)

  console.log(`[release-item] Reservation ${reservationId} released by admin. Product: ${reservation.product_id}`)

  return NextResponse.json({ released: true, reservationId, warnings })
}
