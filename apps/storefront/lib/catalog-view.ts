import { HIDDEN_STATUSES, type ProductListItem } from '../types'
import type { GridProduct } from '../components/ShopGrid'
import { pieceImage } from './drops'

const STATUS_ORDER: Record<string, number> = { live: 0, upcoming: 1, sold: 2 }

/**
 * Catalogue list items → grid cards. Drops wire-held pieces (Boundary 2), orders
 * on view → coming → sold, and numbers the lots in that order.
 */
export function toGridProducts(items: ProductListItem[]): GridProduct[] {
  return items
    .filter((p) => !HIDDEN_STATUSES.includes(p.status))
    .sort((a, b) => (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9))
    .map((p, i) => ({
      _id:      p._id,
      title:    p.title,
      slug:     p.slug,
      price:    p.price,
      status:   p.status,
      lot:      String(i + 1).padStart(2, '0'),
      caption:  p.caption ?? null,
      dropDate: p.dropDate ?? undefined,
      imageUrl: pieceImage(p),
    }))
}

export function formatOpening(iso: string) {
  const d = new Date(iso)
  return {
    date: d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }),
    time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }) + ' UTC',
    short: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
  }
}
