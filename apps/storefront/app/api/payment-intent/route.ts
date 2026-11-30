import { NextResponse } from 'next/server'
import { stripe }       from '../../../lib/stripe'
import { loadPurchasableCart, CheckoutError } from '../../../lib/checkout'
import { getCartTier }  from '../../../types'

export const runtime = 'nodejs'

// Creates a card-tier PaymentIntent for a cart.
// SECURITY: amount and product are derived server-side from the Medusa cart —
// client-supplied amounts are never trusted. Availability (published, not held,
// not sold, drop started) is checked before any Stripe object exists; the
// webhook's DB claim is the final guard against two concurrent card payments.
export async function POST(req: Request): Promise<Response> {
  let body: { cartId?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { cartId } = body
  if (!cartId || typeof cartId !== 'string') {
    return NextResponse.json({ error: 'cartId required' }, { status: 400 })
  }

  let item
  try {
    item = await loadPurchasableCart(cartId)
  } catch (err) {
    if (err instanceof CheckoutError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    console.error('[payment-intent] availability check failed:', err)
    return NextResponse.json({ error: 'Could not verify availability' }, { status: 503 })
  }

  // Card tier only — wire-tier carts must use /api/wire-intent
  if (getCartTier(item.amountCents) !== 'card') {
    return NextResponse.json(
      { error: 'Cart total requires bank wire — use /api/wire-intent' },
      { status: 400 },
    )
  }

  try {
    const paymentIntent = await stripe.paymentIntents.create(
      {
        amount:   item.amountCents,
        currency: 'usd',
        automatic_payment_methods: { enabled: true },
        metadata: {
          cart_id:    cartId,
          product_id: item.productId,
          tier:       'card',
        },
      },
      // Same cart + amount → same PI on page reloads instead of a new one each time.
      { idempotencyKey: `card-pi:${cartId}:${item.productId}:${item.amountCents}` },
    )

    return NextResponse.json({ clientSecret: paymentIntent.client_secret })
  } catch (err) {
    console.error('[payment-intent]', err)
    return NextResponse.json(
      { error: 'Failed to create payment intent' },
      { status: 500 },
    )
  }
}
