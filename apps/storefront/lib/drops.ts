import { getDropsWithPieces } from './catalog'
import type { Drop, ProductListItem } from '../types'

/** Cached drop list; revalidated with the `products` tag like the rest of the catalogue. */
export const getDrops = getDropsWithPieces

export type DropState = {
  /** Most recent drop that has opened (may be sold out) */
  current:  Drop | null
  /** True while the current drop still has a piece for sale */
  shopOpen: boolean
  /** Upcoming drops, soonest first */
  upcoming: Drop[]
}

export function dropState(drops: Drop[], now = Date.now()): DropState {
  const opened   = drops.filter((d) => new Date(d.opensAt).getTime() <= now)
  const upcoming = drops
    .filter((d) => new Date(d.opensAt).getTime() > now)
    .sort((a, b) => new Date(a.opensAt).getTime() - new Date(b.opensAt).getTime())
  const current  = opened[0] ?? null // query is ordered newest first
  const shopOpen = !!current?.pieces.some((p) => p.status === 'live')
  return { current, shopOpen, upcoming }
}

export async function getDropState(): Promise<DropState> {
  const drops = await getDrops().catch(() => [] as Drop[])
  return dropState(drops)
}

export function dropLabel(d: Pick<Drop, 'number'>) {
  return `Drop ${String(d.number).padStart(2, '0')}`
}

export function dropCover(d: Drop): string | null {
  return d.coverUrl || d.pieces[0]?.images?.[0]?.url || null
}

/** Wide banner image for a sale: hero, then cover, then the first piece. */
export function dropHero(d: Drop): string | null {
  return d.heroUrl || dropCover(d)
}

/** Date as Rago writes sale dates: 12.9.26 (month.day.year, no padding), in Chicago time. */
export function dropDateNumerals(iso: string): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'numeric', day: 'numeric', year: '2-digit' })
      .formatToParts(new Date(iso)).map((x) => [x.type, x.value]),
  )
  return `${p.month}.${p.day}.${p.year}`
}

export function dropDateLong(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Chicago' })
}

export function pieceImage(p: ProductListItem): string | null {
  return p.images?.[0]?.url ?? null
}
