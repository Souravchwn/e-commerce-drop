'use client'

import { useRef } from 'react'

/**
 * Horizontal scroll-snap rail with arrow buttons (Rago's "Upcoming auctions" strip).
 * Plain CSS scrolling, no carousel library. Children are the items.
 */
export default function Rail({ children, label }: { children: React.ReactNode; label: string }) {
  const ref = useRef<HTMLUListElement>(null)
  const go = (dir: 1 | -1) => {
    const el = ref.current
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <div className="relative max-w-[1500px] mx-auto">
      <button
        type="button"
        onClick={() => go(-1)}
        aria-label={`Scroll ${label} left`}
        className="hidden sm:flex absolute left-1 top-[calc(50%-40px)] z-10 h-10 w-10 items-center justify-center bg-s-bg/90 text-s-fg hover:bg-s-bg"
      >
        <svg width="10" height="16" viewBox="0 0 10 16" fill="none"><path d="M8 1L2 8l6 7" stroke="currentColor" strokeWidth="1.5" /></svg>
      </button>
      <ul
        ref={ref}
        aria-label={label}
        className="flex [justify-content:safe_center] gap-4 sm:gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory scrollbar-none px-5 sm:px-14 pb-2"
      >
        {children}
      </ul>
      <button
        type="button"
        onClick={() => go(1)}
        aria-label={`Scroll ${label} right`}
        className="hidden sm:flex absolute right-1 top-[calc(50%-40px)] z-10 h-10 w-10 items-center justify-center bg-s-bg/90 text-s-fg hover:bg-s-bg"
      >
        <svg width="10" height="16" viewBox="0 0 10 16" fill="none"><path d="M2 1l6 7-6 7" stroke="currentColor" strokeWidth="1.5" /></svg>
      </button>
    </div>
  )
}

/** One slot in a Rail. */
export function RailItem({ children }: { children: React.ReactNode }) {
  return <li className="snap-start flex-shrink-0 w-[62vw] sm:w-[230px] lg:w-[250px]">{children}</li>
}
