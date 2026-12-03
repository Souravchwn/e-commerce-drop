import Link from 'next/link'
import { getAllProducts } from '../../lib/catalog'
import { visibleLots } from '../../lib/catalog-view'
import LotBrowser from '../../components/sale/LotBrowser'
import PageHeading from '../../components/ui/PageHeading'
import Footer from '../../components/Footer'
import type { ProductListItem } from '../../types'

export const metadata = { title: 'Collection' }
export const revalidate = 60

/** Every work across all drops, optionally narrowed to one category (?category=slug). */
export default async function CollectionPage({ searchParams }: { searchParams: { category?: string } }) {
  const raw = await getAllProducts().catch(() => [] as ProductListItem[])
  const slug = searchParams.category
  const scoped = slug ? raw.filter((p) => p.categorySlug === slug) : raw
  const title = slug ? scoped[0]?.categoryTitle ?? 'Nothing here' : 'The collection'

  return (
    <main>
      <PageHeading
        title={title}
        intro={
          slug ? (
            <Link href="/collection" className="text-link">All of the collection</Link>
          ) : (
            'Every work across every drop. Each one of one, with a certificate of authenticity and crated shipping.'
          )
        }
      />
      <div className="max-w-[1500px] mx-auto px-5 sm:px-10 pb-20">
        <LotBrowser items={visibleLots(scoped, { byLot: false })} numbers={false} searchLabel="Search the collection" />
      </div>
      <Footer />
    </main>
  )
}
