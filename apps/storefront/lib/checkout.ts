// Server-only pre-payment validation shared by /api/payment-intent and /api/wire-intent.
// Every check here runs BEFORE a Stripe object is created. The final double-sell
// guarantee is the unique partial index on product_reservations (see webhook claim).

import { getCart, medusa } from './medusa'
import { getActiveReservationForProduct } from './db'
import { getSanityProductByMedusaId } from './sanity'
import { medusaAmountToCents } from '../types'

export class CheckoutError extends Error {
  constructor(message: string, public status: number) {
    super(message)
  }
}

export interface CheckoutItem {
  cartId:      string
  productId:   string
  amountCents: number
  title:       string
}

/**
 * Loads the cart and verifies it is purchasable right now:
 *  - exactly one line item, quantity 1 (1-of-1 pieces; one piece per checkout)
 *  - the Medusa product is still published (store API hides drafts)
 *  - no active reservation / sale exists for it
 *  - Sanity says it is `live` and the drop time has passed (server-side drop gate)
 */
export async function loadPurchasableCart(cartId: string): Promise<CheckoutItem> {
  let cart: Awaited<ReturnType<typeof getCart>>
  try {
    cart = await getCart(cartId)
  } catch {
    throw new CheckoutError('Cart not found', 404)
  }

  if ((cart as { completed_at?: string | null }).completed_at) {
    throw new CheckoutError('This cart has already been checked out', 409)
  }

  const items = cart.items ?? []
  if (items.length === 0) throw new CheckoutError('Cart is empty', 400)
  if (items.length > 1)   throw new CheckoutError('Only one piece can be purchased per checkout', 400)

  const item = items[0]
  if (item.quantity !== 1) throw new CheckoutError('Quantity must be 1', 400)

  const productId = item.product_id ?? ''
  if (!productId.startsWith('prod_')) throw new CheckoutError('Item is not purchasable', 400)

  // Published check — the store API returns 404 for draft (hidden/sold/held) products.
  try {
    await medusa.store.product.retrieve(productId, { fields: 'id,status' })
  } catch {
    throw new CheckoutError('This item is no longer available', 409)
  }

  if (await getActiveReservationForProduct(productId)) {
    throw new CheckoutError('This item is no longer available', 409)
  }

  const sanity = await getSanityProductByMedusaId(productId)
  if (!sanity || sanity.status !== 'live') {
    throw new CheckoutError('This item is not available for purchase', 409)
  }
  if (sanity.dropDate && new Date(sanity.dropDate).getTime() > Date.now()) {
    throw new CheckoutError('This drop has not started yet', 409)
  }

  const amountCents = medusaAmountToCents(cart.total)
  if (amountCents < 50) throw new CheckoutError('Cart total below Stripe minimum', 400)

  return { cartId, productId, amountCents, title: sanity.title }
}
