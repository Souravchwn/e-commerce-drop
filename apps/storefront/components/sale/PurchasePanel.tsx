import AddToCart from '../AddToCart'
import type { SaleFormat } from '../../types'

/**
 * The buy box on a lot page. The sale format picks what renders, so auctions
 * (phase 2) replace the 'auction' branch with a bid box and nothing else moves.
 */
export default function PurchasePanel({
  format,
  productId,
  dropDate,
}: {
  format: SaleFormat
  productId: string
  dropDate: string | null
}) {
  if (format === 'auction') {
    return (
      <div className="border border-s-border py-5 px-4 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-s-fg">Bidding opens soon</p>
        <p className="mt-1 text-xs text-s-muted">Register your interest and we will let you know when this lot opens.</p>
      </div>
    )
  }
  return <AddToCart dropDate={dropDate ?? '2999-01-01T00:00:00.000Z'} productId={productId} />
}
