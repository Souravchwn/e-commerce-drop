// Server-only pre-payment validation shared by /api/payment-intent and /api/wire-intent.
// Every check here runs BEFORE a Stripe object is created. The final double-sell
// guarantee is the unique partial index on product_reservations (see webhook claim).

import { getActiveReservationForProduct } from './db'
import { getPieceForCheckout } from './catalog'
import { readCart } from './cart'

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
  slug:        string | null
}

/**
 * Loads the visitor's cart (cookie) and verifies the piece is purchasable now:
 *  - the piece exists and is published, status `live`
 *  - its drop time has passed (server-side drop gate)
 *  - no active reservation / sale exists for it
 * The amount comes from the database, never from the client.
 */
export async function loadPurchasableCart(): Promise<CheckoutItem> {
  const cart = readCart()
  if (!cart) throw new CheckoutError('Cart is empty', 400)

  const piece = await getPieceForCheckout(cart.productId)
  if (!piece || piece.status !== 'live') {
    throw new CheckoutError('This item is not available for purchase', 409)
  }
  if (piece.dropDate && new Date(piece.dropDate).getTime() > Date.now()) {
    throw new CheckoutError('This drop has not started yet', 409)
  }
  if (await getActiveReservationForProduct(piece._id)) {
    throw new CheckoutError('This item is no longer available', 409)
  }

  const amountCents = Math.round(Number(piece.price) * 100)
  if (!Number.isFinite(amountCents) || amountCents < 50) {
    throw new CheckoutError('Item price is not set', 409)
  }

  return { cartId: cart.id, productId: piece._id, amountCents, title: piece.title, slug: piece.slug }
}
