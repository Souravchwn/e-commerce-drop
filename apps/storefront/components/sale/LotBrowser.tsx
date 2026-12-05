'use client'

import { useMemo, useState } from 'react'
import { LotGrid } from './LotCard'
import type { ProductListItem } from '../../types'

type Sort = 'lot' | 'low' | 'high'
type Show = 'all' | 'live' | 'upcoming' | 'sold'

const field =
  'h-11 bg-s-bg border border-s-border px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-s-fg focus:outline-none focus:border-s-fg'

/** Sort / filter / search row above a lot grid. Items must already be visibleLots(). */
export default function LotBrowser({ items, numbers = true, searchLabel = 'Search this drop' }: { items: ProductListItem[]; numbers?: boolean; searchLabel?: string }) {
  const [sort, setSort] = useState<Sort>('lot')
  const [show, setShow] = useState<Show>('all')
  const [q, setQ] = useState('')

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const list = items.filter(
      (p) =>
        (show === 'all' || p.status === show) &&
        (!needle || `${p.title} ${p.maker ?? ''} ${p.medium ?? ''} ${p.period ?? ''}`.toLowerCase().includes(needle)),
    )
    if (sort === 'low') return [...list].sort((a, b) => a.price - b.price)
    if (sort === 'high') return [...list].sort((a, b) => b.price - a.price)
    return list
  }, [items, sort, show, q])

  return (
    <div id="lots" className="scroll-mt-14">
      <div className="grid sm:grid-cols-[auto,auto,1fr] gap-3 py-6">
        <select aria-label="Show" value={show} onChange={(e) => setShow(e.target.value as Show)} className={field}>
          <option value="all">Show: all</option>
          <option value="live">Show: available</option>
          <option value="upcoming">Show: coming</option>
          <option value="sold">Show: sold</option>
        </select>
        <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={field}>
          <option value="lot">Sort: default</option>
          <option value="low">Sort: price, low to high</option>
          <option value="high">Sort: price, high to low</option>
        </select>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={searchLabel}
          aria-label="Search"
          className={`${field} normal-case tracking-normal font-normal text-sm`}
        />
      </div>
      {shown.length === 0 ? (
        <p className="py-24 text-center font-serif text-2xl italic text-s-muted">Nothing matches that.</p>
      ) : (
        <LotGrid items={shown} numbers={numbers} />
      )}
    </div>
  )
}
