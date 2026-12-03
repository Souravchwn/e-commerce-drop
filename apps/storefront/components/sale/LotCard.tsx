import Link from 'next/link'
import Image from 'next/image'
import { describePrice } from '../../lib/pricing'
import type { ProductListItem } from '../../types'

/** One lot in a grid: grey cell, image sitting on the bottom edge, catalogue caption. */
export default function LotCard({ item, number }: { item: ProductListItem; number?: number }) {
  const img = item.images?.[0]?.url
  const sold = item.status === 'sold'
  const price = describePrice(item, item.format)
  const status =
    item.status === 'upcoming' && item.dropDate
      ? `Opens ${new Date(item.dropDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`
      : null

  return (
    <Link href={`/products/${item.slug.current}`} className="group block">
      <div className="relative aspect-square bg-s-bg-sub overflow-hidden">
        {img ? (
          <Image
            src={img}
            alt={item.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className={`object-contain object-bottom p-5 pt-8 transition-transform duration-700 group-hover:scale-[1.04] ${sold ? 'opacity-50 grayscale' : ''}`}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-s-muted">No image</div>
        )}
        {status && (
          <span className="absolute top-0 left-0 bg-s-fg text-s-bg text-[10px] font-semibold uppercase tracking-[0.12em] px-2.5 py-1">
            {status}
          </span>
        )}
      </div>
      <div className="pt-3 pb-6 text-center">
        {number != null && <p className="text-xs tabular-nums text-s-fg/80">{number}</p>}
        {item.maker && (
          <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-s-fg">{item.maker}</p>
        )}
        <h3 className="font-serif text-2xl leading-[1.1] text-s-fg group-hover:italic">{item.title}</h3>
        <p className={`mt-1.5 text-[13px] font-semibold tabular-nums ${sold ? 'text-s-red' : 'text-s-fg'}`}>{price.primary}</p>
        {price.secondary && <p className="text-xs text-s-muted tabular-nums mt-0.5">{price.secondary}</p>}
      </div>
    </Link>
  )
}

export function LotGrid({ items, numbers = true }: { items: ProductListItem[]; numbers?: boolean }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-x-3 sm:gap-x-4 gap-y-2">
      {items.map((it, i) => (
        <LotCard key={it._id} item={it} number={numbers ? it.lotNumber ?? i + 1 : undefined} />
      ))}
    </div>
  )
}
