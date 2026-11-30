import { NextResponse }  from 'next/server'
import { revalidateTag } from 'next/cache'
import { stripe } from '../../../lib/stripe'
import {
  insertReservation,
  setReservationPaymentIntent,
  deleteUnpaidReservation,
  countRecentWireHolds,
  isUniqueViolation,
} from '../../../lib/db'
import { loadPurchasableCart, CheckoutError } from '../../../lib/checkout'
import { setProductStatus } from '../../../lib/medusa-admin'
import { setStatusByMedusaId } from '../../../lib/sanity'
import { clientIp } from '../../../lib/auth'
import { getCartTier } from '../../../types'
import type { WireIntentResponse } from '../../../types'

export const runtime = 'nodejs'

const HOLD_HOURS = 48

// Anti-hoarding limits: wire holds hide a piece for 48h and then park it in
// admin_hold until the owner releases it, so an unthrottled endpoint would let
// one script lock every ≥ $5k piece.
const MAX_ACTIVE_HOLDS_PER_EMAIL = 1
const MAX_HOLDS_PER_EMAIL_24H    = 2
const MAX_HOLDS_PER_IP_24H       = 3

// Creates a wire-tier PaymentIntent (customer_balance / bank transfer) and
// reserves the item for 48 hours.
// SECURITY: amount and product are derived server-side from the Medusa cart.
// The reservation row is claimed BEFORE the Stripe PI exists — the unique
// partial index makes the claim atomic, so two buyers can never both get bank
// details for the same piece.
export async function POST(req: Request): Promise<Response> {
  let body: { cartId?: string; customerEmail?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const cartId        = typeof body.cartId === 'string' ? body.cartId : ''
  const customerEmail = typeof body.customerEmail === 'string' ? body.customerEmail.trim() : ''

  // ── Validate inputs ──────────────────────────────────────────────────────────
  if (!cartId || !customerEmail) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }
  if (customerEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    return NextResponse.json({ error: 'Invalid email address' }, { status: 400 })
  }

  // ── Availability (published, not held/sold, live, drop started) ──────────────
  let item
  try {
    item = await loadPurchasableCart(cartId)
  } catch (err) {
    if (err instanceof CheckoutError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    console.error('[wire-intent] availability check failed:', err)
    return NextResponse.json({ error: 'Could not verify availability' }, { status: 503 })
  }

  if (getCartTier(item.amountCents) !== 'wire') {
    return NextResponse.json(
      { error: 'Wire transfers are only available above the card limit' },
      { status: 400 },
    )
  }

  // ── Rate limit ───────────────────────────────────────────────────────────────
  const ip = clientIp(req)
  const recent = await countRecentWireHolds(customerEmail, ip, 24)
  if (
    recent.activeByEmail >= MAX_ACTIVE_HOLDS_PER_EMAIL ||
    recent.byEmail >= MAX_HOLDS_PER_EMAIL_24H ||
    recent.byIp >= MAX_HOLDS_PER_IP_24H
  ) {
    return NextResponse.json(
      { error: 'Too many wire reservations. Please contact us to arrange your purchase.' },
      { status: 429 },
    )
  }

  // ── 1. Claim the piece (atomic via unique partial index) ─────────────────────
  const reservedAt = new Date()
  const expiresAt  = new Date(reservedAt.getTime() + HOLD_HOURS * 60 * 60 * 1000)
  let reservationId: string
  try {
    const row = await insertReservation({
      cart_id:        cartId,
      product_id:     item.productId,
      stripe_pi_id:   null,
      customer_email: customerEmail,
      client_ip:      ip,
      status:         'reserved',
      reserved_at:    reservedAt.toISOString(),
      expires_at:     expiresAt.toISOString(),
    })
    reservationId = row.id
  } catch (err) {
    if (isUniqueViolation(err)) {
      return NextResponse.json(
        { error: 'This item was just reserved by another buyer' },
        { status: 409 },
      )
    }
    console.error('[wire-intent] reservation insert failed:', err)
    return NextResponse.json({ error: 'Failed to reserve item' }, { status: 500 })
  }

  // ── 2. Create the Stripe PaymentIntent (customer_balance → bank wire) ────────
  let paymentIntent
  try {
    // Always a fresh Customer: reusing one looked up by an unverified email
    // would attach this order to a stranger's Stripe cash balance.
    const customer = await stripe.customers.create({
      email:    customerEmail,
      metadata: { source: 'wire-intent', cart_id: cartId },
    })

    paymentIntent = await stripe.paymentIntents.create({
      amount:               item.amountCents,
      currency:             'usd',
      payment_method_types: ['customer_balance'],
      payment_method_data:  { type: 'customer_balance' },
      confirm:              true,
      customer:             customer.id,
      payment_method_options: {
        customer_balance: {
          funding_type: 'bank_transfer',
          bank_transfer: {
            type: 'us_bank_transfer',
            requested_address_types: ['aba'],
          },
        },
      },
      metadata: {
        cart_id:        cartId,
        product_id:     item.productId,
        customer_email: customerEmail,
        reservation_id: reservationId,
        tier:           'wire',
      },
    })
    await setReservationPaymentIntent(reservationId, paymentIntent.id)
  } catch (err) {
    console.error('[wire-intent] Stripe PI creation failed — releasing claim:', err)
    if (paymentIntent) await stripe.paymentIntents.cancel(paymentIntent.id).catch(console.error)
    await deleteUnpaidReservation(reservationId).catch(console.error)
    return NextResponse.json(
      { error: 'Failed to create wire intent. Please try again.' },
      { status: 500 },
    )
  }

  // ── 3. Hide the piece everywhere (DB reservation already blocks checkout) ────
  const hidden = await setProductStatus(item.productId, 'draft')
    .catch((err) => { console.error('[wire-intent] Medusa draft failed:', err); return false })
  if (!hidden) console.error(`[wire-intent] product ${item.productId} still published in Medusa — checkout is still blocked by reservation`)

  await setStatusByMedusaId(item.productId, 'reserved')
    .catch((err) => console.error('[wire-intent] Sanity status update failed:', err))

  revalidateTag('products')
  revalidateTag(`product-${item.productId}`)

  // ── 4. Return bank transfer instructions ─────────────────────────────────────
  const response: WireIntentResponse = {
    paymentIntentId: paymentIntent.id,
    bankDetails: (paymentIntent.next_action?.display_bank_transfer_instructions ?? null) as WireIntentResponse['bankDetails'],
  }
  return NextResponse.json(response)
}
