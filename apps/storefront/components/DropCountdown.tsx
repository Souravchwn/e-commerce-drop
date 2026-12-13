'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

interface TimeLeft {
  days:    number
  hours:   number
  minutes: number
  seconds: number
}

interface DropCountdownProps {
  dropDate:    string
  productId:   string
  onAddToCart: (productId: string) => void
  isPending?:  boolean
}

function computeTimeLeft(dropDate: string): TimeLeft | null {
  const delta = new Date(dropDate).getTime() - Date.now()
  if (delta <= 0) return null
  return {
    days:    Math.floor(delta / (1000 * 60 * 60 * 24)),
    hours:   Math.floor((delta / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((delta / 1000 / 60) % 60),
    seconds: Math.floor((delta / 1000) % 60),
  }
}

function pad(n: number) { return String(n).padStart(2, '0') }

export default function DropCountdown({
  dropDate,
  productId,
  onAddToCart,
  isPending = false,
}: DropCountdownProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(() => computeTimeLeft(dropDate))
  const [isLive,   setIsLive]   = useState<boolean>(() => computeTimeLeft(dropDate) === null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const tick = useCallback(() => {
    const remaining = computeTimeLeft(dropDate)
    if (remaining === null) {
      if (intervalRef.current) clearInterval(intervalRef.current)
      setTimeLeft(null)
      setIsLive(true)
    } else {
      setTimeLeft(remaining)
    }
  }, [dropDate])

  useEffect(() => {
    if (computeTimeLeft(dropDate) === null) { setIsLive(true); return }
    intervalRef.current = setInterval(tick, 1000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [dropDate, tick])

  if (isLive) {
    return (
      <button
        onClick={() => onAddToCart(productId)}
        disabled={isPending}
        className="w-full bg-s-fg text-s-bg text-xs font-bold uppercase tracking-widest py-4 px-4 hover:opacity-80 transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isPending ? (
          <>
            <span className="w-4 h-4 border-2 border-current border-t-transparent animate-spin" />
            Adding…
          </>
        ) : 'Add to Cart'}
      </button>
    )
  }

  if (!timeLeft) return null

  return (
    <div>
      <p className="text-sm text-s-muted mb-2">Opens in</p>
      <div className="grid grid-cols-4 border border-s-border divide-x divide-s-border" role="timer"
        aria-label={`${timeLeft.days} days, ${timeLeft.hours} hours and ${timeLeft.minutes} minutes until the drop opens`}>
        {[
          { value: timeLeft.days,    label: 'Days' },
          { value: timeLeft.hours,   label: 'Hours' },
          { value: timeLeft.minutes, label: 'Min'  },
          { value: timeLeft.seconds, label: 'Sec'  },
        ].map(({ value, label }) => (
          <div key={label} className="flex flex-col items-center py-3">
            {/* The server and browser clocks differ by a moment; that is expected. */}
            <span suppressHydrationWarning className="font-serif text-3xl tabular-nums text-s-fg leading-none">{pad(value)}</span>
            <span className="mt-1.5 text-2xs text-s-muted uppercase tracking-widest">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
