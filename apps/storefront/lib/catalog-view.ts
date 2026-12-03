import { HIDDEN_STATUSES, type ProductListItem } from '../types'

const STATUS_ORDER: Record<string, number> = { live: 0, upcoming: 1, sold: 2 }

/**
 * Pieces a shopper may see. Drops wire-held pieces (Boundary 2) and orders by
 * lot number, then on view, coming, sold. Every grid and rail goes through this.
 */
export function visibleLots(items: ProductListItem[], opts: { byLot?: boolean } = {}): ProductListItem[] {
  const { byLot = true } = opts
  const list = items.filter((p) => !HIDDEN_STATUSES.includes(p.status))
  // Across several drops lot numbers repeat, so keep the catalogue's own order (newest drop first).
  if (!byLot) return list
  return list
    .sort(
      (a, b) =>
        (a.lotNumber ?? 9999) - (b.lotNumber ?? 9999) ||
        (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9),
    )
}

export function formatOpening(iso: string) {
  const d = new Date(iso)
  return {
    date: d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }),
    time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }) + ' UTC',
    short: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
  }
}
