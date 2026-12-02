import { unstable_cache } from 'next/cache'
import { sanityClient, ALL_PRODUCTS_QUERY } from '../../lib/sanity'
import type { SanityProductListItem } from '../../types'
import { toGridProducts } from '../../lib/catalog-view'
import ShopGrid from '../../components/ShopGrid'
import Footer from '../../components/Footer'

export const metadata = { title: 'View All' }

const getProducts = unstable_cache(
  () => sanityClient.fetch<SanityProductListItem[]>(ALL_PRODUCTS_QUERY),
  ['all-products'],
  { tags: ['products'], revalidate: 60 },
)

/** Every work across all drops — on view, coming, and the sold archive. */
export default async function CollectionPage() {
  const raw = await getProducts().catch(() => [] as SanityProductListItem[])
  return (
    <main>
      <ShopGrid
        products={toGridProducts(raw)}
        eyebrow="View all"
        heading={<>Every <span className="italic text-s-red">work</span>, every drop</>}
      />
      <Footer />
    </main>
  )
}
