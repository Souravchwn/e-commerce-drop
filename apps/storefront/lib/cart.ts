import { randomUUID } from 'crypto'
import { cookies } from 'next/headers'

/**
 * The cart is one piece (every work is 1-of-1, one piece per checkout).
 * It lives in an httpOnly cookie: a checkout id plus the product id.
 * Nothing in it is trusted — price, availability and drop time are always
 * re-read from Postgres on the server before money is taken.
 */

export const CART_COOKIE = 'gx_cart'
const MAX_AGE = 60 * 60 * 24 * 7

export interface Cart {
  /** Stable per-checkout id: Stripe idempotency key + reservation cart_id */
  id:        string
  productId: string
}

const ID_RE      = /^[0-9a-f-]{36}$/i
const PRODUCT_RE = /^[A-Za-z0-9._-]{1,128}$/

export function readCart(): Cart | null {
  const raw = cookies().get(CART_COOKIE)?.value
  if (!raw) return null
  const [id, productId] = raw.split('|')
  if (!ID_RE.test(id ?? '') || !PRODUCT_RE.test(productId ?? '')) return null
  return { id, productId }
}

/** Puts a piece in the cart (replacing any other). Call from a server action. */
export function writeCart(productId: string): Cart {
  if (!PRODUCT_RE.test(productId)) throw new Error('Invalid product id')
  const existing = readCart()
  // Keep the checkout id when the same piece is added again (reuses its PaymentIntent).
  const cart = { id: existing?.productId === productId ? existing.id : randomUUID(), productId }
  cookies().set(CART_COOKIE, `${cart.id}|${cart.productId}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure:   process.env.NODE_ENV === 'production',
    maxAge:   MAX_AGE,
    path:     '/',
  })
  return cart
}

export function clearCart() {
  cookies().delete(CART_COOKIE)
}
