import { getAllProducts } from '../../lib/catalog'
import type { ProductListItem } from '../../types'
import { toGridProducts } from '../../lib/catalog-view'
import ShopGrid from '../../components/ShopGrid'
import Footer from '../../components/Footer'

export const metadata = { title: 'View All' }

export const revalidate = 60

/** Every work across all drops — on view, coming, and the sold archive. */
export default async function CollectionPage() {
  const raw = await getAllProducts().catch(() => [] as ProductListItem[])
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
