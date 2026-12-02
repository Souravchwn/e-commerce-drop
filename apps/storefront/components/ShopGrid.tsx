'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import Reveal from './art/Reveal'
import { CutoutStar } from './art/Art'

export type GridProduct = {
  _id:      string
  title:    string
  slug:     { current: string }
  price:    number
  status:   string
  imageUrl: string | null
  /** Two-digit catalogue number, stable across filters */
  lot:      string
  /** First paragraph of the description, e.g. "Netsuke. Japan, 18th century." */
  caption?: string | null
  dropDate?: string
}

type Filter = 'all' | 'live' | 'upcoming' | 'sold'

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all',      label: 'All works' },
  { key: 'live',     label: 'On view'   },
  { key: 'upcoming', label: 'Coming'    },
  { key: 'sold',     label: 'Sold'      },
]

function filterProducts(products: GridProduct[], filter: Filter) {
  return filter === 'all' ? products : products.filter((p) => p.status === filter)
}

export default function ShopGrid({
  products,
  eyebrow = 'The collection',
  heading = <>All <span className="italic text-s-red">works</span></>,
}: {
  products: GridProduct[]
  eyebrow?: string
  heading?: React.ReactNode
}) {
  const [filter, setFilter] = useState<Filter>('all')
  const filtered = filterProducts(products, filter)

  return (
    <section id="collection" className="scroll-mt-11">
      {/* ── Section title ─────────────────────────────────── */}
      <div className="px-5 sm:px-10 pt-16 pb-8 max-w-[1500px] mx-auto flex flex-wrap items-end justify-between gap-6">
        <Reveal>
          <p className="text-2xs font-semibold uppercase tracking-[0.25em] text-s-muted mb-3 flex items-center gap-2">
            <span className="w-6 h-px bg-s-red" /> {eyebrow}
          </p>
          <h1 className="font-serif text-5xl sm:text-[72px] leading-[0.95] tracking-[-0.02em] text-s-fg">
            {heading}
          </h1>
        </Reveal>
        <p className="text-xs text-s-muted max-w-xs">
          {products.length} pieces · each one of one, with certificate of authenticity and crated shipping.
        </p>
      </div>

      {/* ── Filter bar ────────────────────────────────────── */}
      <div className="sticky top-11 z-40 bg-s-bg border-y border-s-border">
        <div className="max-w-[1500px] mx-auto px-3 sm:px-8 flex overflow-x-auto scrollbar-none">
          {FILTERS.map(({ key, label }) => {
            const count = filterProducts(products, key).length
            const active = filter === key
            return (
              <button
                key={key}
                onClick={() => setFilter(key)}
                aria-pressed={active}
                className={[
                  'relative flex-shrink-0 h-11 px-4 flex items-center gap-2 whitespace-nowrap transition-colors duration-200',
                  active ? 'text-s-fg filter-active' : 'text-s-muted hover:text-s-fg',
                ].join(' ')}
              >
                <span className={`font-serif text-lg ${active ? 'italic' : ''}`}>{label}</span>
                <span className={`text-[10px] tabular-nums ${active ? 'text-s-red' : 'text-s-muted opacity-60'}`}>{count}</span>
              </button>
            )
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 py-28">
          <CutoutStar className="w-10 text-s-red art-drift" />
          <p className="font-serif text-2xl italic text-s-muted">This wall is empty — for now.</p>
          <button onClick={() => setFilter('all')} className="text-xs text-s-fg underline underline-offset-4 hover:text-s-red transition-colors">
            View all works →
          </button>
        </div>
      ) : (
        <ArtworkGrid key={filter /* replay the reveal when the filter changes */} products={filtered} />
      )}
    </section>
  )
}

/** Staggered three-column gallery wall of artwork cards. */
export function ArtworkGrid({ products }: { products: GridProduct[] }) {
  return (
    <div className="max-w-[1500px] mx-auto px-5 sm:px-10 py-12 grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 gap-x-6 sm:gap-x-10 gap-y-14 sm:gap-y-20">
      {products.map((product, i) => (
        <Reveal key={product._id} delay={(i % 3) * 110} className={i % 3 === 1 ? 'lg:mt-16' : ''}>
          <ArtworkCard product={product} />
        </Reveal>
      ))}
    </div>
  )
}

/* ── One artwork: framed image + museum wall label ───────────────── */
export function ArtworkCard({ product }: { product: GridProduct }) {
  const isSold     = product.status === 'sold'
  const isLive     = product.status === 'live'
  const isUpcoming = product.status === 'upcoming'

  return (
    <Link href={`/products/${product.slug.current}`} className="group block">
      {/* Frame */}
      <div className="relative bg-s-bg-sub p-4 sm:p-5 transition-colors duration-500 group-hover:bg-s-paper">
        <div className="relative aspect-[4/5] overflow-hidden">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={product.title}
              fill
              sizes="(max-width: 480px) 90vw, (max-width: 1024px) 45vw, 30vw"
              className={[
                'object-cover transition-[transform,filter] duration-[1200ms] ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-[1.06]',
                isSold ? 'grayscale-[0.7] opacity-80' : '',
              ].join(' ')}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-xs text-s-muted">No image</div>
          )}
          {/* mat tightens on hover */}
          <div className="frame-mat absolute inset-0 pointer-events-none" />

          {/* status chip */}
          {isLive && (
            <span className="absolute top-3 left-3 flex items-center gap-1.5 bg-s-red text-white text-2xs px-2.5 py-1 font-semibold uppercase tracking-[0.18em]">
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse-dot" />
              On view
            </span>
          )}
          {isUpcoming && (
            <span className="absolute top-3 left-3 bg-s-bg text-s-fg text-2xs px-2.5 py-1 font-semibold uppercase tracking-[0.18em] backdrop-blur">
              {product.dropDate
                ? `Opens ${new Date(product.dropDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`
                : 'Coming soon'}
            </span>
          )}
        </div>

        {/* Red dot = sold, as in every gallery */}
        {isSold && (
          <span
            className="absolute top-2 right-2 w-5 h-5 bg-s-red shadow-md"
            style={{ clipPath: 'circle(50%)' }}
            title="Sold"
          />
        )}
      </div>

      {/* Wall label */}
      <div className="pt-4 flex gap-4 items-start">
        <span className="font-mono text-2xs text-s-muted pt-1.5 tabular-nums">{product.lot}</span>
        <div className="flex-1 min-w-0 border-t border-s-border pt-3 -mt-px">
          <h3 className="font-serif text-2xl leading-tight text-s-fg group-hover:italic transition-all">
            {product.title}
          </h3>
          {product.caption && (
            <p className="mt-1 text-xs text-s-muted line-clamp-1">{captionOf(product)}</p>
          )}
          <p className="mt-2 text-sm tabular-nums">
            {isSold ? (
              <span className="text-s-muted"><span className="line-through">${product.price.toLocaleString('en-US')}</span> · Sold</span>
            ) : (
              <span className="text-s-fg font-semibold">${product.price.toLocaleString('en-US')}</span>
            )}
          </p>
        </div>
      </div>
    </Link>
  )
}

function captionOf(p: GridProduct) {
  const c = (p.caption ?? '').trim()
  const rest = c.startsWith(p.title) ? c.slice(p.title.length).replace(/^[.\s]+/, '') : c
  return rest.replace(/\.$/, '')
}
