import { NextResponse } from 'next/server'
import { stripe }       from '../../../lib/stripe'
import { loadPurchasableCart, CheckoutError } from '../../../lib/checkout'
import { getCustomer }  from '../../../lib/customer'
import { getCartTier }  from '../../../types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Creates a card-tier PaymentIntent for the visitor's cart (httpOnly cookie).
// SECURITY: amount and product are derived server-side from the database — the client
// sends nothing. Availability (live, not held, not sold, drop started) is
// checked before any Stripe object exists; the webhook's DB claim is the final
// guard against two concurrent card payments.
export async function POST(): Promise<Response> {
  let item
  try {
    item = await loadPurchasableCart()
  } catch (err) {
    if (err instanceof CheckoutError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    console.error('[payment-intent] availability check failed:', err)
    return NextResponse.json({ error: 'Could not verify availability' }, { status: 503 })
  }

  // Card tier only — wire-tier pieces must use /api/wire-intent
  if (getCartTier(item.amountCents) !== 'card') {
    return NextResponse.json(
      { error: 'This piece requires a bank wire — use /api/wire-intent' },
      { status: 400 },
    )
  }

  const customer = await getCustomer()

  try {
    const paymentIntent = await stripe.paymentIntents.create(
      {
        amount:   item.amountCents,
        currency: 'usd',
        automatic_payment_methods: { enabled: true },
        description: item.title,
        metadata: {
          cart_id:     item.cartId,
          product_id:  item.productId,
          tier:        'card',
          ...(customer ? { customer_id: customer.id } : {}),
        },
      },
      // Same checkout + piece + price → same PI on reloads instead of a new one each time.
      { idempotencyKey: `card-pi:${item.cartId}:${item.productId}:${item.amountCents}:${customer?.id ?? 'guest'}` },
    )

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      amountCents:  item.amountCents,
      title:        item.title,
    })
  } catch (err) {
    console.error('[payment-intent]', err)
    return NextResponse.json({ error: 'Failed to create payment intent' }, { status: 500 })
  }
}
