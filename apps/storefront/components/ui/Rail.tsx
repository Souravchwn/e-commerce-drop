'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Horizontal scroll-snap rail with arrow buttons (Rago's "Upcoming auctions" strip).
 * Plain CSS scrolling, no carousel library. Children are the items.
 * The arrows only show when the items overflow, and each one is disabled at its end.
 */
export default function Rail({ children, label }: { children: React.ReactNode; label: string }) {
  const ref = useRef<HTMLUListElement>(null)
  const [edge, setEdge] = useState({ start: true, end: true })

  const measure = useCallback(() => {
    const el = ref.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft >= max - 2 })
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    measure()
    el.addEventListener('scroll', measure, { passive: true })
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => { el.removeEventListener('scroll', measure); ro.disconnect() }
  }, [measure])

  const go = (dir: 1 | -1) => {
    const el = ref.current
    if (!el) return
    const item = el.querySelector('li')
    const stepPx = item ? item.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || '0') : el.clientWidth * 0.8
    // Move by whole items so the snap lands cleanly, at least one item, at most what fits.
    const n = Math.max(1, Math.floor((el.clientWidth * 0.8) / stepPx))
    el.scrollBy({ left: dir * n * stepPx, behavior: 'smooth' })
  }

  const scrolls = !(edge.start && edge.end)
  const arrow = 'hidden sm:flex absolute top-[calc(50%-40px)] z-10 h-11 w-11 items-center justify-center border border-[color-mix(in_srgb,var(--fg)_25%,transparent)] bg-[color-mix(in_srgb,var(--bg)_80%,transparent)] text-s-fg backdrop-blur-sm transition-opacity hover:bg-s-bg disabled:opacity-0 disabled:pointer-events-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-s-fg'

  return (
    <div className="relative max-w-[1500px] mx-auto">
      {scrolls && (
        <button type="button" onClick={() => go(-1)} disabled={edge.start} aria-label={`Scroll ${label} left`} className={`${arrow} left-2`}>
          <svg width="10" height="16" viewBox="0 0 10 16" fill="none" aria-hidden="true"><path d="M8 1L2 8l6 7" stroke="currentColor" strokeWidth="1.5" /></svg>
        </button>
      )}
      <ul
        ref={ref}
        aria-label={label}
        className="flex [justify-content:safe_center] gap-4 sm:gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory scrollbar-none px-5 sm:px-16 scroll-px-5 sm:scroll-px-16 pb-2"
      >
        {children}
      </ul>
      {scrolls && (
        <button type="button" onClick={() => go(1)} disabled={edge.end} aria-label={`Scroll ${label} right`} className={`${arrow} right-2`}>
          <svg width="10" height="16" viewBox="0 0 10 16" fill="none" aria-hidden="true"><path d="M2 1l6 7-6 7" stroke="currentColor" strokeWidth="1.5" /></svg>
        </button>
      )}
    </div>
  )
}

/** One slot in a Rail. */
export function RailItem({ children }: { children: React.ReactNode }) {
  return <li className="snap-start flex-shrink-0 w-[62vw] sm:w-[230px] lg:w-[250px]">{children}</li>
}
