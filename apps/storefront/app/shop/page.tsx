import Link from 'next/link'
import { getDropState, dropLabel } from '../../lib/drops'
import { toGridProducts, formatOpening } from '../../lib/catalog-view'
import { ArtworkGrid } from '../../components/ShopGrid'
import Countdown from '../../components/drop/Countdown'
import AlertSignup from '../../components/drop/AlertSignup'
import Footer from '../../components/Footer'
import { CutoutStar, CutoutBlob, Brushstroke } from '../../components/art/Art'

export const metadata = { title: 'Shop' }
export const revalidate = 60

/**
 * The shop is the current drop while it has pieces for sale.
 * Between drops it is closed and points to the next opening.
 */
export default async function ShopPage() {
  const { current, shopOpen, upcoming } = await getDropState()
  const next = upcoming[0] ?? null

  if (!shopOpen || !current) {
    return (
      <main>
        <section className="relative overflow-hidden bg-s-paper border-b border-s-border min-h-[70vh] flex items-center">
          <CutoutBlob className="art-drift-2 pointer-events-none absolute -right-20 -top-20 w-72 text-s-cobalt opacity-90" />
          <CutoutStar className="art-drift pointer-events-none absolute left-[8%] bottom-12 w-10 text-s-red" />
          <div className="relative max-w-[1500px] mx-auto w-full px-5 sm:px-10 py-20">
            <p className="text-2xs font-semibold uppercase tracking-[0.25em] text-s-muted mb-5 flex items-center gap-2">
              <span className="w-6 h-px bg-s-red" /> Shop
            </p>
            <h1 className="font-serif text-[52px] sm:text-[104px] leading-[0.92] tracking-[-0.02em] text-s-fg max-w-4xl">
              The gallery is <span className="italic text-s-red">closed</span> between drops.
            </h1>
            {next ? (
              <div className="mt-10">
                <p className="text-sm text-s-fg mb-5">
                  {dropLabel(next)} · <span className="font-serif italic text-xl">{next.title}</span>
                  <span className="text-s-muted"> opens {formatOpening(next.opensAt).date}, {formatOpening(next.opensAt).time}</span>
                </p>
                <Countdown to={next.opensAt} />
                <Link
                  href="/drop"
                  className="mt-10 inline-flex items-center gap-3 border border-s-fg px-6 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-s-fg hover:bg-s-fg hover:text-s-bg transition-colors duration-300"
                >
                  Preview the next drop →
                </Link>
              </div>
            ) : (
              <p className="mt-8 max-w-lg text-md leading-relaxed text-s-muted">
                The next drop is being prepared. Leave your email to hear before it opens.
              </p>
            )}
            <div className="mt-12 max-w-lg">
              <AlertSignup source="drop_page" />
            </div>
          </div>
        </section>
        <Footer />
      </main>
    )
  }

  const pieces    = toGridProducts(current.pieces)
  const available = pieces.filter((p) => p.status === 'live').length

  return (
    <main>
      <section className="relative overflow-hidden border-b border-s-border bg-s-paper">
        <CutoutStar className="art-drift pointer-events-none absolute right-[10%] top-12 w-10 sm:w-14 text-s-red" />
        <div className="relative max-w-[1500px] mx-auto px-5 sm:px-10 pt-14 pb-12 sm:pt-20 sm:pb-16">
          <p className="text-2xs font-semibold uppercase tracking-[0.25em] mb-5 flex flex-wrap items-center gap-2">
            <span className="w-6 h-px bg-s-red" />
            <span className="text-s-muted">{dropLabel(current)}</span>
            <span className="inline-flex items-center gap-1.5 text-s-red ml-2">
              <span className="w-1.5 h-1.5 bg-s-red rounded-full animate-pulse-dot" /> Open now
            </span>
          </p>
          <h1 className="font-serif text-[52px] sm:text-[104px] leading-[0.92] tracking-[-0.02em] text-s-fg">
            {current.title}
          </h1>
          <Brushstroke className="mt-2 h-4 sm:h-5 w-[46%] max-w-[380px]" />
          {current.summary && <p className="mt-6 max-w-xl text-md leading-relaxed text-s-muted">{current.summary}</p>}
          <p className="mt-6 text-sm text-s-fg">
            <span className="font-semibold">{available} of {pieces.length}</span>
            <span className="text-s-muted"> still available · one of each, no restocks</span>
          </p>
        </div>
      </section>

      <ArtworkGrid products={pieces} />

      {next && (
        <section className="border-t border-s-border">
          <div className="max-w-[1500px] mx-auto px-5 sm:px-10 py-12 flex flex-wrap items-center justify-between gap-6">
            <p className="font-serif text-2xl sm:text-3xl text-s-fg">
              Next: {dropLabel(next)} · <span className="italic">{next.title}</span>
              <span className="block text-sm font-sans text-s-muted mt-1">Opens {formatOpening(next.opensAt).date}</span>
            </p>
            <Link href="/drop" className="text-xs font-semibold uppercase tracking-[0.2em] text-s-fg hover:text-s-red">
              Preview it →
            </Link>
          </div>
        </section>
      )}

      <Footer />
    </main>
  )
}
