import { unstable_cache } from 'next/cache'
import { sanityClient, ALL_PRODUCTS_QUERY, urlFor } from '../lib/sanity'
import { HIDDEN_STATUSES, type SanityProductListItem } from '../types'
import ShopGrid from '../components/ShopGrid'
import Footer from '../components/Footer'
import ExhibitionHero from '../components/home/ExhibitionHero'
import { ArtTicker, Manifesto } from '../components/home/Manifesto'
import type { GridProduct } from '../components/ShopGrid'

const getProducts = unstable_cache(
  () => sanityClient.fetch<SanityProductListItem[]>(ALL_PRODUCTS_QUERY),
  ['all-products'],
  { tags: ['products'], revalidate: 60 },
)

const STATUS_ORDER: Record<string, number> = { live: 0, upcoming: 1, sold: 2 }

export default async function HomePage() {
  const raw = await getProducts().catch(() => [] as SanityProductListItem[])

  // Wire-held pieces (reserved / admin_hold) are hidden from the storefront (Boundary 2).
  // Gallery order: on view first, then coming, then sold — lot numbers follow that order.
  const products: GridProduct[] = raw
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
      dropDate: p.dropDate,
      imageUrl: p.images?.[0] ? urlFor(p.images[0]).width(1000).height(1250).url() : null,
    }))

  const liveCount = products.filter((p) => p.status === 'live').length
  const featured  = products.find((p) => p.status === 'live') ?? products[0] ?? null

  return (
    <main>
      <ExhibitionHero featured={featured} liveCount={liveCount} total={products.length} />
      <ArtTicker />
      <ShopGrid products={products} />
      <Manifesto />
      <Footer />
    </main>
  )
}
