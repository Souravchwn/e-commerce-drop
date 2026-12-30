import Link from 'next/link'
import Image from 'next/image'
import { describePrice } from '../../lib/pricing'
import type { ProductListItem } from '../../types'

/** One lot in a grid, made like a playing card: cream face, photo, corner index, caption. */
export default function LotCard({ item, number }: { item: ProductListItem; number?: number }) {
  const img = item.images?.[0]?.url
  const sold = item.status === 'sold'
  const price = describePrice(item, item.format)
  const status =
    item.status === 'upcoming' && item.dropDate
      ? `Opens ${new Date(item.dropDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Chicago' })}`
      : null

  const index = number != null ? String(number).padStart(2, '0') : null

  return (
    <Link
      href={`/products/${item.slug.current}`}
      className="lot-card group block bg-s-card border border-s-border p-2 sm:p-2.5 shadow-[0_10px_24px_-16px_rgba(31,11,10,0.55)] transition-[transform,box-shadow] duration-300 ease-out hover:shadow-[0_22px_34px_-18px_rgba(31,11,10,0.6)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-s-red"
    >
      <div className="relative aspect-[4/5] bg-s-bg-sub overflow-hidden">
        {img ? (
          <Image
            src={img}
            alt={item.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className={`object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.06] ${sold ? 'opacity-50 grayscale' : ''}`}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center font-type text-xs text-s-muted">No image</div>
        )}
        {status && (
          <span className="absolute top-0 right-0 bg-s-red text-[#FFF1D6] font-type text-[10px] font-bold uppercase tracking-[0.08em] px-2 py-1">
            {status}
          </span>
        )}
        {sold && (
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <span className="-rotate-12 border-2 border-s-red text-s-red font-type font-bold uppercase text-lg tracking-[0.1em] px-3 py-0.5 bg-s-card">Sold</span>
          </span>
        )}
      </div>
      {/* Card face: corner index like a playing card, then the catalogue caption */}
      <div className="relative px-1 pt-3 pb-2 text-center">
        {index && (
          <span className="absolute left-0.5 top-2 font-type text-[11px] font-bold tabular-nums text-s-red">{index}</span>
        )}
        {item.maker && (
          <p className="px-5 font-type text-[10px] font-bold uppercase tracking-[0.08em] text-s-muted truncate">{item.maker}</p>
        )}
        <h3 className="mt-1 font-serif text-[17px] sm:text-[19px] leading-[1.15] text-s-fg">{item.title}</h3>
        <p className={`mt-2 font-type text-[13px] font-bold tabular-nums ${sold ? 'text-s-red' : 'text-s-fg'}`}>{price.primary}</p>
        {price.secondary && <p className="font-type text-[11px] text-s-muted tabular-nums mt-0.5">{price.secondary}</p>}
      </div>
    </Link>
  )
}

export function LotGrid({ items, numbers = true }: { items: ProductListItem[]; numbers?: boolean }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-x-3 sm:gap-x-5 gap-y-5 sm:gap-y-7">
      {items.map((it, i) => (
        <LotCard key={it._id} item={it} number={numbers ? it.lotNumber ?? i + 1 : undefined} />
      ))}
    </div>
  )
}
