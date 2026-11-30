import Medusa from '@medusajs/js-sdk'

export const medusa = new Medusa({
  baseUrl:        process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL!,
  debug:          process.env.NODE_ENV === 'development',
  publishableKey: process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY,
})

// ── Typed helpers ─────────────────────────────────────────────────────────────

/** Retrieve the current cart, creating one if it doesn't exist yet or the cart has expired. */
export async function getOrCreateCart(cartId?: string) {
  if (cartId) {
    try {
      const { cart } = await medusa.store.cart.retrieve(cartId)
      // A cart that already became an order can't take new items — start fresh.
      if (!(cart as { completed_at?: string | null }).completed_at) return cart
    } catch {
      // Cart expired or not found in Medusa — fall through to create a fresh one
    }
  }
  const { cart } = await medusa.store.cart.create({})
  return cart
}

/** Add a Medusa variant to the cart (quantity always 1 for 1-of-1 pieces). */
export async function addLineItem(cartId: string, variantId: string) {
  const { cart } = await medusa.store.cart.createLineItem(cartId, {
    variant_id: variantId,
    quantity:   1,
  })
  return cart
}

/** Remove a line item from the cart. */
export async function removeLineItem(cartId: string, lineItemId: string) {
  await medusa.store.cart.deleteLineItem(cartId, lineItemId)
}

/** Retrieve a full cart with totals. */
export async function getCart(cartId: string) {
  const { cart } = await medusa.store.cart.retrieve(cartId)
  return cart
}
