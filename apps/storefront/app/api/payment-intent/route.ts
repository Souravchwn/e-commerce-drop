import { NextResponse } from 'next/server'
import { stripe }       from '../../../lib/stripe'
import { getCart }      from '../../../lib/medusa'
import { getCartTier }  from '../../../types'

export const runtime = 'nodejs'

// Creates a card-tier PaymentIntent for a cart.
// SECURITY: amount and product are derived server-side from the Medusa cart —
// client-supplied amounts are never trusted.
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

  // ── Derive amount + product from the cart (server-side source of truth) ─────
  let amountCents: number
  let productId: string
  try {
    const cart = await getCart(cartId)
    amountCents = cart.total ?? 0
    productId   = cart.items?.[0]?.product_id ?? ''
    if (!cart.items?.length) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 })
    }
  } catch {
    return NextResponse.json({ error: 'Cart not found' }, { status: 404 })
  }

  if (amountCents < 50) {
    return NextResponse.json({ error: 'Cart total below Stripe minimum' }, { status: 400 })
  }
  // Card tier only — wire-tier carts must use /api/wire-intent
  if (getCartTier(amountCents) !== 'card') {
    return NextResponse.json(
      { error: 'Cart total requires bank wire — use /api/wire-intent' },
      { status: 400 },
    )
  }

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount:   amountCents,
      currency: 'usd',
      automatic_payment_methods: { enabled: true },
      metadata: {
        cart_id:    cartId,
        product_id: productId,
        tier:       'card',
      },
    })

    return NextResponse.json({ clientSecret: paymentIntent.client_secret })
  } catch (err) {
    console.error('[payment-intent]', err)
    return NextResponse.json(
      { error: 'Failed to create payment intent' },
      { status: 500 },
    )
  }
}
