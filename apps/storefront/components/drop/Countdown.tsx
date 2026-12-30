'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

function parts(target: number) {
  const d = Math.max(0, target - Date.now())
  return {
    done:    d === 0,
    days:    Math.floor(d / 86_400_000),
    hours:   Math.floor((d / 3_600_000) % 24),
    minutes: Math.floor((d / 60_000) % 60),
    seconds: Math.floor((d / 1000) % 60),
  }
}

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Large serif countdown to a drop opening. At zero it refreshes the route so
 * the server re-renders the page with the drop open. Hidden until mounted to
 * avoid a server/client clock mismatch.
 */
export default function Countdown({
  to,
  size = 'lg',
  tone = 'default',
  caption = 'Opens in',
}: {
  to: string
  size?: 'lg' | 'sm' | 'box'
  tone?: 'default' | 'inverted' | 'current'
  /** Small caption inside the box variant, e.g. "Opens in" */
  caption?: string
}) {
  const target = new Date(to).getTime()
  const router = useRouter()
  const [t, setT] = useState<ReturnType<typeof parts> | null>(null)

  useEffect(() => {
    setT(parts(target))
    const id = setInterval(() => {
      const next = parts(target)
      setT(next)
      if (next.done) { clearInterval(id); router.refresh() }
    }, 1000)
    return () => clearInterval(id)
  }, [target, router])

  const cells: [string, number][] = [
    ['Days', t?.days ?? 0], ['Hours', t?.hours ?? 0], ['Min', t?.minutes ?? 0], ['Sec', t?.seconds ?? 0],
  ]
  if (size === 'box') {
    return (
      <div
        className={`bg-s-fg text-s-bg px-5 py-4 min-w-[260px] ${t ? '' : 'invisible'}`}
        role="timer"
        aria-label={t ? `${t.days} days, ${t.hours} hours and ${t.minutes} minutes until the drop opens` : undefined}
      >
        <p className="text-center text-[10px] font-semibold uppercase tracking-[0.18em] opacity-80 mb-1">{caption}</p>
        <div className="flex items-start justify-center">
          {cells.map(([label, v], i) => (
            <div key={label} className="flex items-start">
              <div className="flex flex-col items-center">
                <span className="font-serif text-4xl sm:text-5xl tabular-nums leading-none">{pad(v)}</span>
                <span className="mt-1 text-[9px] uppercase tracking-[0.18em] opacity-60">{label}</span>
              </div>
              {i < 3 && <span className="font-serif text-4xl sm:text-5xl leading-none mx-1.5 opacity-60" aria-hidden="true">:</span>}
            </div>
          ))}
        </div>
      </div>
    )
  }

  const big = size === 'lg'
  // 'current' inherits the surrounding colour and typeface (the home hero).
  const fg  = tone === 'current' ? '' : tone === 'inverted' ? 'text-s-bg' : 'text-s-fg'
  const sub = tone === 'current' ? 'opacity-70' : tone === 'inverted' ? 'text-s-bg opacity-70' : 'text-s-muted'
  const face = tone === 'current' ? 'font-bold' : 'font-serif'

  return (
    <div
      className={`flex items-start ${t ? '' : 'invisible'}`}
      role="timer"
      aria-label={t ? `${t.days} days, ${t.hours} hours and ${t.minutes} minutes until the drop opens` : undefined}
    >
      {cells.map(([label, v], i) => (
        <div key={label} className="flex items-start">
          <div className="flex flex-col items-center">
            <span className={`${face} tabular-nums leading-none ${fg} ${big ? 'text-[44px] sm:text-[88px]' : 'text-3xl'}`}>
              {pad(v)}
            </span>
            <span className={`mt-2 text-2xs uppercase tracking-[0.25em] ${sub}`}>{label}</span>
          </div>
          {i < 3 && (
            <span
              className={`${face} ${sub} leading-none ${big ? 'text-[44px] sm:text-[88px] mx-2 sm:mx-5' : 'text-3xl mx-2'}`}
              aria-hidden="true"
            >
              :
            </span>
          )}
        </div>
      ))}
    </div>
  )
}
