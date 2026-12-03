'use server'

import { redirect } from 'next/navigation'
import { writeCart, clearCart } from '../lib/cart'

/** Puts the piece in the cart (one piece per checkout) and opens the cart page. */
export async function addToCartAction(productId: string): Promise<void> {
  try {
    writeCart(productId)
  } catch (err) {
    console.error('[addToCart]', err)
  }
  redirect('/cart')
}

export async function removeFromCartAction(): Promise<void> {
  clearCart()
  redirect('/cart')
}

/** Empties the cart without redirecting (used after a successful payment). */
export async function clearCartAction(): Promise<void> {
  clearCart()
}
