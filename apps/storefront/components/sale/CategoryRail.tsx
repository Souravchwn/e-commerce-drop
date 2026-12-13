import Image from 'next/image'
import Link from 'next/link'
import Rail, { RailItem } from '../ui/Rail'

export type CategoryTile = { slug: string; title: string; imageUrl: string; count: number }

/** Rago's category strip: square picture, small caps name. Only categories with a picture appear. */
export default function CategoryRail({ tiles }: { tiles: CategoryTile[] }) {
  if (tiles.length === 0) return null
  return (
    <Rail label="Categories">
      {tiles.map((t) => (
        <RailItem key={t.slug}>
          <Link href={`/collection?category=${encodeURIComponent(t.slug)}`} className="block group">
            <div className="relative aspect-square bg-s-bg-sub overflow-hidden">
              <Image src={t.imageUrl} alt="" fill sizes="250px" className="object-cover group-hover:scale-[1.03] transition-transform duration-700" />
            </div>
            <p className="mt-4 text-center text-[13px] font-semibold uppercase tracking-[0.12em] text-s-fg">{t.title}</p>
            <p className="mt-1 text-center text-[13px] text-s-fg opacity-80 tabular-nums">{t.count} {t.count === 1 ? 'piece' : 'pieces'}</p>
          </Link>
        </RailItem>
      ))}
    </Rail>
  )
}
