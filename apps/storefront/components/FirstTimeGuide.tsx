'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

/**
 * A welcome card shown until dismissed. "Seen" is remembered in this browser
 * (localStorage), so there is nothing to store in the database.
 */
export default function FirstTimeGuide({
  storageKey, title, text, href, cta,
}: {
  storageKey: string
  title: string
  text: string
  href: string
  cta: string
}) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    try { setShow(localStorage.getItem(storageKey) !== '1') } catch { setShow(true) }
  }, [storageKey])

  const dismiss = () => {
    try { localStorage.setItem(storageKey, '1') } catch { /* private mode: it just returns next visit */ }
    setShow(false)
  }
  if (!show) return null

  return (
    <aside role="note" className="mb-8 border border-s-fg p-5 sm:p-6 flex flex-wrap items-center justify-between gap-5">
      <div className="max-w-xl">
        <p className="text-2xs font-semibold uppercase tracking-[0.18em] text-s-muted">First time here?</p>
        <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-s-fg">{title}</h2>
        <p className="mt-1 text-sm text-s-muted">{text}</p>
      </div>
      <div className="flex items-center gap-5">
        <Link href={href} onClick={dismiss}
          className="bg-s-fg text-s-bg px-5 py-3 text-xs font-semibold uppercase tracking-[0.2em] hover:opacity-80 transition-opacity">
          {cta}
        </Link>
        <button onClick={dismiss} className="text-xs font-semibold uppercase tracking-[0.2em] text-s-muted hover:text-s-fg">
          Dismiss
        </button>
      </div>
    </aside>
  )
}
