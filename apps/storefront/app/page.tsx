import Link from 'next/link'
import { getDropState, dropLabel } from '../lib/drops'
import { toGridProducts, formatOpening } from '../lib/catalog-view'
import { ArtworkGrid } from '../components/ShopGrid'
import Footer from '../components/Footer'
import ExhibitionHero from '../components/home/ExhibitionHero'
import { ArtTicker, Manifesto } from '../components/home/Manifesto'
import Countdown from '../components/drop/Countdown'
import AlertSignup from '../components/drop/AlertSignup'
import Reveal from '../components/art/Reveal'
import { CutoutLeaf } from '../components/art/Art'

export const revalidate = 60

export default async function HomePage() {
  const { current, shopOpen, upcoming } = await getDropState()
  const next = upcoming[0] ?? null

  // The wall shows the open drop; between drops, a preview of the next one.
  const wallDrop = shopOpen ? current : next ?? current
  const pieces   = wallDrop ? toGridProducts(wallDrop.pieces) : []
  const featured = pieces.find((p) => p.status === 'live') ?? pieces[0] ?? null

  return (
    <main>
      <ExhibitionHero
        featured={featured}
        liveCount={pieces.filter((p) => p.status === 'live').length}
        total={pieces.length}
        shopOpen={shopOpen}
      />
      <ArtTicker />

      {/* ── The drop on the wall ─────────────────────────────── */}
      {wallDrop && pieces.length > 0 && (
        <section id="collection" className="scroll-mt-11">
          <div className="max-w-[1500px] mx-auto px-5 sm:px-10 pt-16 flex flex-wrap items-end justify-between gap-6">
            <Reveal>
              <p className="text-2xs font-semibold uppercase tracking-[0.25em] text-s-muted mb-3 flex items-center gap-2">
                <span className="w-6 h-px bg-s-red" />
                {dropLabel(wallDrop)} · {shopOpen ? 'Open now' : `Opens ${formatOpening(wallDrop.opensAt).short}`}
              </p>
              <h2 className="font-serif text-5xl sm:text-[72px] leading-[0.95] tracking-[-0.02em] text-s-fg">
                {wallDrop.title}
              </h2>
            </Reveal>
            <Link
              href={shopOpen ? '/shop' : '/drop'}
              className="text-xs font-semibold uppercase tracking-[0.2em] text-s-fg hover:text-s-red transition-colors"
            >
              {shopOpen ? 'Shop the drop →' : 'Preview the drop →'}
            </Link>
          </div>
          <ArtworkGrid products={pieces} />
        </section>
      )}

      {/* ── Next drop teaser + alerts ────────────────────────── */}
      <section className="relative overflow-hidden border-t border-s-border bg-s-fg text-s-bg">
        <CutoutLeaf className="art-drift pointer-events-none absolute -right-8 -top-10 w-32 sm:w-44 text-s-red" />
        <div className="relative max-w-[1500px] mx-auto px-5 sm:px-10 py-16 sm:py-24 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-2xs font-semibold uppercase tracking-[0.25em] opacity-70 mb-4">
              {next && shopOpen ? `Next · ${dropLabel(next)}` : 'Drop alerts'}
            </p>
            <h2 className="font-serif text-4xl sm:text-[64px] leading-[0.98] tracking-[-0.02em]">
              {next && shopOpen ? (
                <>{next.title} opens <span className="italic text-s-red">{formatOpening(next.opensAt).short}</span>.</>
              ) : (
                <>Hear about the next drop <span className="italic text-s-red">first</span>.</>
              )}
            </h2>
            {next && shopOpen && (
              <div className="mt-8">
                <Countdown to={next.opensAt} size="sm" tone="inverted" />
              </div>
            )}
          </div>
          <div>
            <p className="font-serif text-2xl mb-4">One email before each drop opens.</p>
            <AlertSignup source="alerts_page" tone="inverted" />
          </div>
        </div>
      </section>

      <Manifesto />
      <Footer />
    </main>
  )
}
