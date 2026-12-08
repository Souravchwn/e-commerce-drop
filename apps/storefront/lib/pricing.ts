import type { LotDetails, ProductStatus, SaleFormat } from '../types'

/**
 * The one place that decides how a lot's price reads on the storefront.
 * Cards, rails and the lot page all go through here. Phase 2 (auctions) adds
 * "Current bid $4,200 · 2 bids" in the 'auction' branch and nowhere else.
 */
export type PriceLine = {
  /** The headline figure, e.g. "$4,200" */
  primary:   string
  /** Smaller line under it, e.g. "Estimate $8,000 to $12,000", or null */
  secondary: string | null
}

export const usd = (n: number) => `$${n.toLocaleString('en-US')}`

export function describePrice(
  item: { price: number; status: ProductStatus } & Pick<LotDetails, 'estimateLow' | 'estimateHigh'>,
  format: SaleFormat = 'fixed_price',
): PriceLine {
  const hasEstimate = item.estimateLow != null && item.estimateHigh != null
  const estimate = hasEstimate
    ? `Estimate ${usd(item.estimateLow as number)} to ${usd(item.estimateHigh as number)}`
    : null

  if (format === 'auction') {
    // Phase 2 replaces this with the current bid. Until then an auction lot
    // shows its starting price and estimate only.
    return { primary: `Starting ${usd(item.price)}`, secondary: estimate }
  }

  if (item.status === 'sold') return { primary: 'Sold', secondary: null }
  return { primary: usd(item.price), secondary: estimate }
}
