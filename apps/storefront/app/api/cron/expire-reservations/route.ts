import { NextResponse } from 'next/server'
import { listExpiredReservations, transitionReservation } from '../../../../lib/db'
import { hasBearer } from '../../../../lib/auth'
import { notifyAdmin } from '../../../../lib/notify'
import { getPieceInfo, setPieceStatus } from '../../../../lib/catalog'
import { revalidateTag } from 'next/cache'

export const runtime = 'nodejs'

// Vercel Cron: runs daily on the Hobby plan, hourly if vercel.json is set to "0 * * * *" on Pro (see vercel.json).
// Moves reservations past their 48-hour expiry to 'admin_hold'. This NEVER
// releases items back to the storefront (Boundary 2 — anti-double-sell).
// The owner is emailed and must verify the bank dashboard before calling
// POST /api/admin/release-item.
export async function GET(req: Request): Promise<Response> {
  // Vercel sends `Authorization: Bearer $CRON_SECRET` on scheduled invocations
  if (!hasBearer(req, 'CRON_SECRET')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const now = new Date()
  let expired
  try {
    expired = await listExpiredReservations(now)
  } catch (err) {
    console.error('[expire-reservations] DB query failed:', err)
    return NextResponse.json({ error: 'Database error' }, { status: 500 })
  }

  const results: { id: string; status: 'admin_hold' | 'skipped' | 'error'; productId: string }[] = []

  for (const reservation of expired) {
    try {
      // Compare-and-set: if the webhook completed it meanwhile, leave it alone.
      const moved = await transitionReservation(reservation.id, 'reserved', 'admin_hold', {
        admin_notified_at: now.toISOString(),
      })
      if (!moved) {
        results.push({ id: reservation.id, status: 'skipped', productId: reservation.product_id })
        continue
      }

      // Keep the piece hidden but flag it for review in the admin area.
      await setPieceStatus(reservation.product_id, 'admin_hold')
      const piece = await getPieceInfo(reservation.product_id)

      await notifyAdmin(
        `[ACTION REQUIRED] Wire reservation expired — ${piece?.title ?? reservation.product_id}`,
        {
          'Reservation ID': reservation.id,
          'Piece':          piece?.title ?? reservation.product_id,
          'Buyer email':    reservation.customer_email ?? null,
          'Cart ID':        reservation.cart_id,
          'Stripe PI':      reservation.stripe_pi_id ?? null,
          'Reserved at':    reservation.reserved_at,
          'Expired at':     reservation.expires_at,
        },
        `<p><strong>Next steps:</strong></p>
         <ol>
           <li>Check Stripe / your bank: has the wire cleared? Wires can take 3 business days.</li>
           <li>If it HAS arrived, do nothing — the Stripe webhook fulfils the order automatically.</li>
           <li>If it has NOT arrived and you want the piece back on sale, open <em>Admin → Wire holds</em>
               and press <em>Release</em>. Releasing cancels the buyer's bank instructions first.</li>
         </ol>`,
      )

      results.push({ id: reservation.id, status: 'admin_hold', productId: reservation.product_id })
    } catch (err) {
      console.error(`[expire-reservations] Failed for reservation ${reservation.id}:`, err)
      results.push({ id: reservation.id, status: 'error', productId: reservation.product_id })
    }
  }

  if (results.some((r) => r.status === 'admin_hold')) revalidateTag('products')
  const failed = results.filter((r) => r.status === 'error').length
  console.log(`[expire-reservations] Processed ${results.length} expired reservation(s), ${failed} failed`)
  return NextResponse.json({ processed: results.length, failed, results }, { status: failed ? 500 : 200 })
}
