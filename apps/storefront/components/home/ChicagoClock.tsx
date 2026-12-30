'use client'

import { useEffect, useState } from 'react'

const FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago',
  month: '2-digit',
  day: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
})

/** "12/30/2026 01:35pm CHI", the gallery's local time. */
export function chicagoTime(d: Date): string {
  const p = Object.fromEntries(FMT.formatToParts(d).map((x) => [x.type, x.value]))
  return `${p.month}/${p.day}/${p.year} ${p.hour}:${p.minute}${String(p.dayPeriod).toLowerCase()} CHI`
}

/**
 * Live Chicago clock. The server renders the time it built the page; the client
 * corrects it on mount and then ticks on each minute boundary.
 */
export default function ChicagoClock({ className = '' }: { className?: string }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    setNow(new Date())
    let id: ReturnType<typeof setTimeout>
    const tick = () => {
      setNow(new Date())
      id = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50)
    }
    id = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50)
    return () => clearTimeout(id)
  }, [])

  return (
    <time dateTime={now.toISOString()} className={className} suppressHydrationWarning aria-label="Time in Chicago">
      {chicagoTime(now)}
    </time>
  )
}
