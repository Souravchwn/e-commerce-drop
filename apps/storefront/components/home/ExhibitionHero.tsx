import Link from 'next/link'
import Image from 'next/image'
import type { GridProduct } from '../ShopGrid'
import {
  LineBust, CutoutLeaf, CutoutBlob, CutoutStar, Brushstroke, OriginalSeal,
} from '../art/Art'

/** Opening wall of the gallery: headline + the featured piece, framed and labelled. */
export default function ExhibitionHero({
  featured,
  liveCount,
  total,
  shopOpen,
}: {
  featured: GridProduct | null
  liveCount: number
  total: number
  /** A drop is open: the main button goes to the shop, otherwise to the next drop */
  shopOpen: boolean
}) {
  return (
    <section className="relative overflow-hidden border-b border-s-border bg-s-paper">
      {/* Background art — drifting cut-outs and a self-drawing bust */}
      <LineBust className="pointer-events-none absolute right-[44%] -bottom-6 w-[260px] sm:w-[320px] text-s-fg opacity-[0.12] hidden lg:block" />
      <CutoutLeaf className="art-drift pointer-events-none absolute left-[38%] top-10 w-24 hidden lg:block text-s-ochre opacity-90" />
      <CutoutBlob className="art-drift-2 pointer-events-none absolute -right-16 -top-16 w-56 text-s-cobalt opacity-90 lg:hidden" />
      <CutoutStar className="art-drift-2 pointer-events-none absolute left-6 top-8 w-8 text-s-red hidden sm:block" />

      <div className="relative grid lg:grid-cols-[1.05fr,1fr] gap-10 lg:gap-6 px-5 sm:px-10 pt-12 pb-14 lg:py-20 max-w-[1500px] mx-auto">

        {/* ── Left: statement ─────────────────────────────── */}
        <div className="flex flex-col justify-center">
          <p className="flex items-center gap-2 text-2xs font-semibold uppercase tracking-[0.25em] text-s-muted mb-6">
            <span className="w-6 h-px bg-s-red" />
            Now showing · {total} works
            {liveCount > 0 && (
              <span className="ml-2 inline-flex items-center gap-1.5 text-s-red">
                <span className="w-1.5 h-1.5 bg-s-red rounded-full animate-pulse-dot" />
                {liveCount} on view
              </span>
            )}
          </p>

          <h1 className="font-serif text-[52px] leading-[0.95] sm:text-[84px] xl:text-[112px] tracking-[-0.02em] text-s-fg">
            <span className="rise block">
              <span><span style={{ animationDelay: '0ms' }}>Objects</span></span>{' '}
              <span><span style={{ animationDelay: '90ms' }}>that</span></span>
            </span>
            <span className="rise block">
              <span className="relative">
                <span className="italic" style={{ animationDelay: '180ms' }}>outlive</span>
              </span>{' '}
              <span><span style={{ animationDelay: '270ms' }}>us.</span></span>
            </span>
          </h1>
          <Brushstroke className="mt-1 h-4 sm:h-5 w-[58%] max-w-[420px]" />

          <p className="mt-7 max-w-md text-md leading-relaxed text-s-muted">
            Ancient marble, bronze and terracotta, released in limited drops.
            Every piece is one of one. When it&rsquo;s gone, it&rsquo;s gone.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href={shopOpen ? '/shop' : '/drop'}
              className="group inline-flex items-center gap-3 bg-s-red text-white text-xs font-semibold uppercase tracking-[0.2em] px-6 py-4 hover:bg-s-fg hover:text-s-bg transition-colors duration-300"
            >
              {shopOpen ? 'Shop the drop' : 'See the next drop'}
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="transition-transform duration-300 group-hover:translate-x-0.5">
                <path d="M2 7h10M8 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
            <Link
              href="/collection"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] px-2 py-4 text-s-fg hover:text-s-red transition-colors"
            >
              View all works →
            </Link>
          </div>
        </div>

        {/* ── Right: featured work on the wall ────────────── */}
        {featured && (
          <div className="relative flex items-center justify-center lg:justify-end">
            {/* Bauhaus disc behind the frame */}
            <svg viewBox="0 0 100 100" className="absolute -left-[6%] -top-[8%] w-[46%] hidden lg:block" aria-hidden="true">
              <circle cx="50" cy="50" r="50" fill="var(--cobalt)" className="art-breathe" />
              <path d="M0 100 A50 50 0 0 1 50 50 L50 100 Z" fill="var(--ochre)" opacity=".95" />
            </svg>

            <Link
              href={`/products/${featured.slug.current}`}
              className="group relative block w-full max-w-[520px]"
              aria-label={`View ${featured.title}`}
            >
              {/* Frame: outer moulding + mat */}
              <div className="relative bg-s-fg p-2.5 sm:p-3 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.45)] transition-transform duration-700 ease-out group-hover:-translate-y-1">
                <div className="bg-s-bg p-5 sm:p-8">
                  <div className="relative aspect-[4/5] overflow-hidden bg-s-bg-sub">
                    {featured.imageUrl && (
                      <Image
                        src={featured.imageUrl}
                        alt={featured.title}
                        fill
                        priority
                        sizes="(max-width: 1024px) 90vw, 520px"
                        className="object-cover art-kenburns"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Seal */}
              <OriginalSeal id="hero-seal" className="absolute -top-8 -right-4 sm:-right-8 w-24 sm:w-28 drop-shadow-xl" />

              {/* Museum wall label */}
              <div className="absolute -bottom-8 -left-3 sm:-left-10 w-[78%] sm:w-[68%] bg-s-bg border border-s-border px-5 py-4 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.4)]">
                <p className="font-mono text-2xs text-s-muted tracking-wider">LOT {featured.lot} · FEATURED</p>
                <p className="font-serif text-2xl leading-tight text-s-fg mt-1">{featured.title}</p>
                {featured.caption && (
                  <p className="text-xs text-s-muted mt-1 line-clamp-1">{captionLine(featured)}</p>
                )}
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-md font-semibold tabular-nums text-s-fg">${featured.price.toLocaleString('en-US')}</span>
                  <span className="text-2xs font-semibold uppercase tracking-[0.2em] text-s-red group-hover:underline underline-offset-4">
                    View piece →
                  </span>
                </div>
              </div>
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}

/** "Marble head of Herakles. Lysippos, 1st century CE." → "Lysippos, 1st century CE" */
export function captionLine(p: Pick<GridProduct, 'title' | 'caption'>) {
  const c = (p.caption ?? '').trim()
  const rest = c.startsWith(p.title) ? c.slice(p.title.length).replace(/^[.\s]+/, '') : c
  return rest.replace(/\.$/, '')
}
