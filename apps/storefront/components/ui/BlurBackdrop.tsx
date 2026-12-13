'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'

/**
 * A living, blurred backdrop for a section: the section's own photos, zoomed in and
 * softened, slowly drifting and cross-fading from one to the next. A wash in the page
 * colour keeps the text on top readable. It pauses while off screen or in a hidden tab,
 * and holds still under prefers-reduced-motion.
 *
 * Place it as the first child of a `relative isolate overflow-hidden` section.
 */
export default function BlurBackdrop({ images, interval = 8000 }: { images: string[]; interval?: number }) {
  const list = Array.from(new Set(images.filter(Boolean))).slice(0, 6)
  const [i, setI] = useState(0)
  const [live, setLive] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  // Only animate while the section is on screen.
  useEffect(() => {
    const el = box.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { rootMargin: '100px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!live || list.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => { if (!document.hidden) setI((n) => (n + 1) % list.length) }, interval)
    return () => clearInterval(id)
  }, [live, list.length, interval])

  if (list.length === 0) return null

  return (
    <div ref={box} aria-hidden="true" data-live={live || undefined} className="blur-backdrop pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {list.map((src, n) => (
        <div
          key={src}
          className={`absolute inset-[-12%] transition-opacity duration-[2500ms] ease-in-out ${n === i ? 'opacity-100' : 'opacity-0'}`}
        >
          {/* Each layer drifts on its own path so the motion never looks like a loop. */}
          <div className="blur-backdrop__drift absolute inset-0" style={{ animationDelay: `${-n * 7}s`, animationDirection: n % 2 ? 'alternate-reverse' : 'alternate' }}>
            <Image src={src} alt="" fill sizes="60vw" className="object-cover blur-[40px] saturate-[1.5] brightness-110" />
          </div>
        </div>
      ))}
      {/* Slow moving light, so the ground breathes even with a single photo. */}
      <div className="blur-backdrop__glow absolute inset-0" />
      {/* Readability: an even wash, darker at the edges where the arrows and text sit. */}
      <div className="absolute inset-0 bg-s-bg opacity-[0.38]" />
      <div className="absolute inset-0 [background:radial-gradient(ellipse_at_center,transparent_45%,var(--bg)_100%)] opacity-70" />
    </div>
  )
}
