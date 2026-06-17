// Server-only. Creates a real Medusa order after Stripe has settled a payment,
// so the store owner can manage every sale from the Medusa Admin dashboard.
//
// Stripe remains the financial source of truth — the money never flows through
// Medusa. The cart is completed with Medusa's built-in `pp_system_default`
// payment provider (an "already paid elsewhere" marker), then the resulting
// payment is captured so the order shows as Paid in the dashboard.
//
// Requires `pp_system_default` to be enabled on the region — run
// `npx medusa exec ./src/scripts/setup-order-flow.ts` in backend/ once per env.

import type Stripe from 'stripe'
import { medusaAdminFetch } from './medusa-admin'

function baseUrl(): string {
  const url = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
  if (!url) throw new Error('NEXT_PUBLIC_MEDUSA_BACKEND_URL is not set')
  return url
}

async function storeFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-publishable-api-key': process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY!,
      ...(init.headers as Record<string, string>),
    },
  })
}

function shippingAddressFromPI(pi: Stripe.PaymentIntent) {
  const addr = pi.shipping?.address
  if (!addr) return null
  const [first_name, ...rest] = (pi.shipping?.name ?? '').split(' ')
  return {
    first_name:   first_name || undefined,
    last_name:    rest.join(' ') || undefined,
    address_1:    addr.line1 ?? undefined,
    address_2:    addr.line2 ?? undefined,
    city:         addr.city ?? undefined,
    province:     addr.state ?? undefined,
    postal_code:  addr.postal_code ?? undefined,
    country_code: addr.country?.toLowerCase() ?? undefined,
    phone:        pi.shipping?.phone ?? undefined,
  }
}

/**
 * Completes the Medusa cart that backed a Stripe payment, creating an order.
 * Returns the order id, or null when no order could/should be created
 * (cart already completed on a previous webhook attempt, cart missing, …).
 * Never throws — order creation is a bookkeeping convenience; the critical
 * fulfillment steps (hiding the 1-of-1) happen before this is called.
 */
export async function createOrderFromStripePayment(
  cartId: string,
  pi: Stripe.PaymentIntent,
): Promise<string | null> {
  try {
    // ── 1. Retrieve the cart; skip if it was already completed (webhook retry) ──
    const cartRes = await storeFetch(
      `/store/carts/${cartId}?fields=id,email,completed_at,*payment_collection`,
    )
    if (!cartRes.ok) {
      console.error(`[medusa-order] cart ${cartId} not retrievable (${cartRes.status})`)
      return null
    }
    const { cart } = await cartRes.json()
    if (cart.completed_at) {
      console.log(`[medusa-order] cart ${cartId} already completed — order exists`)
      return null
    }

    // ── 2. Attach buyer email + shipping address from the Stripe payment ────────
    const email =
      pi.receipt_email ?? pi.metadata.customer_email ?? cart.email ?? null
    const shippingAddress = shippingAddressFromPI(pi)
    const update: Record<string, unknown> = {}
    if (email && email !== cart.email) update.email = email
    if (shippingAddress) update.shipping_address = shippingAddress
    if (Object.keys(update).length > 0) {
      const upRes = await storeFetch(`/store/carts/${cartId}`, {
        method: 'POST',
        body: JSON.stringify(update),
      })
      if (!upRes.ok) {
        console.error(`[medusa-order] cart update failed (${upRes.status}):`, await upRes.text())
      }
    }

    // ── 3. Payment collection + system payment session ──────────────────────────
    let collectionId: string | undefined = cart.payment_collection?.id
    if (!collectionId) {
      const pcRes = await storeFetch('/store/payment-collections', {
        method: 'POST',
        body: JSON.stringify({ cart_id: cartId }),
      })
      if (!pcRes.ok) {
        console.error(`[medusa-order] payment collection failed (${pcRes.status}):`, await pcRes.text())
        return null
      }
      collectionId = (await pcRes.json()).payment_collection.id
    }

    const sessRes = await storeFetch(`/store/payment-collections/${collectionId}/payment-sessions`, {
      method: 'POST',
      body: JSON.stringify({ provider_id: 'pp_system_default' }),
    })
    if (!sessRes.ok) {
      console.error(`[medusa-order] payment session failed (${sessRes.status}):`, await sessRes.text())
      return null
    }

    // ── 4. Complete the cart → order ─────────────────────────────────────────────
    const completeRes = await storeFetch(`/store/carts/${cartId}/complete`, { method: 'POST' })
    const completed = await completeRes.json()
    if (completed.type !== 'order') {
      console.error('[medusa-order] cart completion did not return an order:', JSON.stringify(completed).slice(0, 400))
      return null
    }
    const orderId: string = completed.order.id

    // ── 5. Annotate + mark the payment captured (it already settled on Stripe) ──
    await medusaAdminFetch(`/admin/orders/${orderId}`, {
      method: 'POST',
      body: JSON.stringify({
        metadata: {
          stripe_payment_intent_id: pi.id,
          payment_tier:             pi.metadata.tier ?? 'card',
        },
      }),
    }).catch((err) => console.error('[medusa-order] order metadata update failed:', err))

    const orderRes = await medusaAdminFetch(
      `/admin/orders/${orderId}?fields=id,*payment_collections.payments`,
    )
    if (orderRes.ok) {
      const { order } = await orderRes.json()
      const payments = (order.payment_collections ?? []).flatMap(
        (pc: { payments?: { id: string; captured_at: string | null }[] }) => pc.payments ?? [],
      )
      for (const payment of payments) {
        if (payment.captured_at) continue
        await medusaAdminFetch(`/admin/payments/${payment.id}/capture`, {
          method: 'POST',
          body: JSON.stringify({}),
        }).catch((err) => console.error('[medusa-order] payment capture failed:', err))
      }
    }

    console.log(`[medusa-order] order ${orderId} created for cart ${cartId} (pi=${pi.id})`)
    return orderId
  } catch (err) {
    console.error('[medusa-order] order creation failed (non-fatal — Stripe has the payment):', err)
    return null
  }
}
