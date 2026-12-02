import Link from 'next/link'
import Image from 'next/image'
import { getDropState, getDrops, dropLabel, dropCover } from '../../lib/drops'
import { toGridProducts, formatOpening } from '../../lib/catalog-view'
import { ArtworkGrid } from '../../components/ShopGrid'
import Countdown from '../../components/drop/Countdown'
import AlertSignup from '../../components/drop/AlertSignup'
import Footer from '../../components/Footer'
import Reveal from '../../components/art/Reveal'
import { BauhausComposition, CutoutStar, CutoutLeaf, Brushstroke } from '../../components/art/Art'

export const metadata = { title: 'Drop' }
export const revalidate = 60

export default async function DropPage() {
  const { current, shopOpen, upcoming } = await getDropState()
  const next  = upcoming[0] ?? null
  const later = upcoming.slice(1)
  const past  = (await getDrops().catch(() => [])).filter(
    (d) => new Date(d.opensAt).getTime() <= Date.now() && d._id !== (shopOpen ? current?._id : undefined),
  )

  return (
    <main>
      {/* ── Open-now banner ───────────────────────────────────── */}
      {shopOpen && current && (
        <Link href="/shop" className="group block bg-s-red text-white">
          <div className="max-w-[1500px] mx-auto px-5 sm:px-10 py-3 flex items-center justify-between gap-4 text-xs font-semibold uppercase tracking-[0.2em]">
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse-dot" />
              {dropLabel(current)} · {current.title} is open now
            </span>
            <span className="group-hover:underline underline-offset-4">Shop the drop →</span>
          </div>
        </Link>
      )}

      {/* ── Next drop ─────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-s-border bg-s-paper">
        <CutoutStar className="art-drift-2 pointer-events-none absolute left-[46%] top-10 w-8 text-s-red hidden lg:block" />
        <CutoutLeaf className="art-drift pointer-events-none absolute -left-10 -bottom-10 w-28 text-s-ochre opacity-90 lg:hidden" />

        <div className="relative max-w-[1500px] mx-auto px-5 sm:px-10 py-14 sm:py-20 grid lg:grid-cols-[1.15fr,1fr] gap-12 items-center">
          <div>
            <p className="text-2xs font-semibold uppercase tracking-[0.25em] text-s-muted mb-5 flex items-center gap-2">
              <span className="w-6 h-px bg-s-red" /> {next ? `Next · ${dropLabel(next)}` : 'Next drop'}
            </p>

            {next ? (
              <>
                <h1 className="font-serif text-[52px] sm:text-[96px] leading-[0.92] tracking-[-0.02em] text-s-fg">
                  {next.title}
                </h1>
                <Brushstroke className="mt-2 h-4 sm:h-5 w-[50%] max-w-[360px]" />
                {next.summary && <p className="mt-6 max-w-lg text-md leading-relaxed text-s-muted">{next.summary}</p>}

                <p className="mt-8 text-sm text-s-fg">
                  Opens <span className="font-serif italic text-xl">{formatOpening(next.opensAt).date}</span>
                  <span className="text-s-muted"> · {formatOpening(next.opensAt).time} · {next.pieces.length} pieces</span>
                </p>
                <div className="mt-6">
                  <Countdown to={next.opensAt} />
                </div>
              </>
            ) : (
              <>
                <h1 className="font-serif text-[52px] sm:text-[96px] leading-[0.92] tracking-[-0.02em] text-s-fg">
                  In the <span className="italic text-s-red">studio</span>.
                </h1>
                <p className="mt-6 max-w-lg text-md leading-relaxed text-s-muted">
                  The next drop is being prepared: five to seven pieces, each one of one.
                  Leave your email and you&rsquo;ll hear before it opens.
                </p>
              </>
            )}

            <div className="mt-10 max-w-lg">
              <p className="font-serif text-2xl text-s-fg mb-3">Be first in the room.</p>
              <AlertSignup source="drop_page" />
            </div>
          </div>

          {/* Cover: framed first piece, or a composition when there's nothing yet */}
          <div className="relative flex justify-center lg:justify-end">
            {next && dropCover(next) ? (
              <div className="relative w-full max-w-[460px]">
                <div className="bg-s-fg p-2.5 sm:p-3 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.45)]">
                  <div className="bg-s-bg p-5 sm:p-7">
                    <div className="relative aspect-[4/5] overflow-hidden bg-s-bg-sub">
                      <Image
                        src={dropCover(next, 920, 1150)!}
                        alt={`${dropLabel(next)} preview`}
                        fill
                        priority
                        sizes="(max-width: 1024px) 90vw, 460px"
                        className="object-cover art-kenburns"
                      />
                    </div>
                  </div>
                </div>
                <div className="absolute -bottom-6 -left-3 sm:-left-8 bg-s-bg border border-s-border px-5 py-3 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.4)]">
                  <p className="font-mono text-2xs text-s-muted tracking-wider">PREVIEW · NOT YET FOR SALE</p>
                  <p className="font-serif text-xl text-s-fg mt-0.5">{dropLabel(next)}</p>
                </div>
              </div>
            ) : (
              <BauhausComposition className="w-full max-w-[380px] text-s-fg" />
            )}
          </div>
        </div>
      </section>

      {/* ── Preview of the next drop's pieces ─────────────────── */}
      {next && next.pieces.length > 0 && (
        <section>
          <div className="max-w-[1500px] mx-auto px-5 sm:px-10 pt-16 flex flex-wrap items-end justify-between gap-4">
            <Reveal>
              <p className="text-2xs font-semibold uppercase tracking-[0.25em] text-s-muted mb-3 flex items-center gap-2">
                <span className="w-6 h-px bg-s-red" /> Preview
              </p>
              <h2 className="font-serif text-4xl sm:text-[64px] leading-[0.95] tracking-[-0.02em] text-s-fg">
                What&rsquo;s <span className="italic text-s-red">coming</span>
              </h2>
            </Reveal>
            <p className="text-xs text-s-muted max-w-xs">
              Look now, buy when it opens. Each piece can be bought once, by one person.
            </p>
          </div>
          <ArtworkGrid products={toGridProducts(next.pieces)} />
        </section>
      )}

      {/* ── Later drops ───────────────────────────────────────── */}
      {later.length > 0 && (
        <section className="border-t border-s-border">
          <div className="max-w-[1500px] mx-auto px-5 sm:px-10 py-14">
            <h2 className="font-serif text-3xl text-s-fg mb-6">Also on the calendar</h2>
            <ul className="divide-y divide-s-border border-y border-s-border">
              {later.map((d) => (
                <li key={d._id} className="py-5 flex flex-wrap items-baseline justify-between gap-3">
                  <span className="font-serif text-2xl text-s-fg">
                    <span className="font-mono text-2xs text-s-muted mr-3">{dropLabel(d).toUpperCase()}</span>
                    {d.title}
                  </span>
                  <span className="text-sm text-s-muted">Opens {formatOpening(d.opensAt).short} · {d.pieces.length} pieces</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ── Past drops ────────────────────────────────────────── */}
      {past.length > 0 && (
        <section className="border-t border-s-border bg-s-bg-sub">
          <div className="max-w-[1500px] mx-auto px-5 sm:px-10 py-14">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <h2 className="font-serif text-3xl text-s-fg">Past drops</h2>
              <Link href="/collection" className="text-xs font-semibold uppercase tracking-[0.2em] text-s-fg hover:text-s-red">
                View all works →
              </Link>
            </div>
            <ul className="divide-y divide-s-border border-y border-s-border">
              {past.map((d) => {
                const sold = d.pieces.filter((p) => p.status === 'sold').length
                return (
                  <li key={d._id} className="py-5 flex flex-wrap items-baseline justify-between gap-3">
                    <span className="font-serif text-2xl text-s-fg">
                      <span className="font-mono text-2xs text-s-muted mr-3">{dropLabel(d).toUpperCase()}</span>
                      {d.title}
                    </span>
                    <span className="text-sm text-s-muted">
                      {formatOpening(d.opensAt).short} · {sold} of {d.pieces.length} sold
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
      )}

      <Footer />
    </main>
  )
}
