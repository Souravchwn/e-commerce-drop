import { unstable_cache } from 'next/cache'
import { sanityClient, ALL_DROPS_QUERY, urlFor } from './sanity'
import type { SanityDrop, SanityProductListItem } from '../types'

/** Cached drop list; revalidated with the `products` tag like the rest of the catalogue. */
export const getDrops = unstable_cache(
  () => sanityClient.fetch<SanityDrop[]>(ALL_DROPS_QUERY),
  ['all-drops'],
  { tags: ['products', 'drops'], revalidate: 60 },
)

export type DropState = {
  /** Most recent drop that has opened (may be sold out) */
  current:  SanityDrop | null
  /** True while the current drop still has a piece for sale */
  shopOpen: boolean
  /** Upcoming drops, soonest first */
  upcoming: SanityDrop[]
}

export function dropState(drops: SanityDrop[], now = Date.now()): DropState {
  const opened   = drops.filter((d) => new Date(d.opensAt).getTime() <= now)
  const upcoming = drops
    .filter((d) => new Date(d.opensAt).getTime() > now)
    .sort((a, b) => new Date(a.opensAt).getTime() - new Date(b.opensAt).getTime())
  const current  = opened[0] ?? null // query is ordered newest first
  const shopOpen = !!current?.pieces.some((p) => p.status === 'live')
  return { current, shopOpen, upcoming }
}

export async function getDropState(): Promise<DropState> {
  const drops = await getDrops().catch(() => [] as SanityDrop[])
  return dropState(drops)
}

export function dropLabel(d: Pick<SanityDrop, 'number'>) {
  return `Drop ${String(d.number).padStart(2, '0')}`
}

export function dropCover(d: SanityDrop, w = 1400, h = 1000): string | null {
  const img = d.cover?.asset ? d.cover : d.pieces[0]?.images?.[0]
  return img ? urlFor(img).width(w).height(h).url() : null
}

export function pieceImage(p: SanityProductListItem, w = 1000, h = 1250): string | null {
  return p.images?.[0] ? urlFor(p.images[0]).width(w).height(h).url() : null
}
