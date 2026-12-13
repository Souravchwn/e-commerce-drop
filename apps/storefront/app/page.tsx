import Link from 'next/link'
import BlurBackdrop from '../components/ui/BlurBackdrop'
import { dropState, getDrops, dropLabel, dropCover } from '../lib/drops'
import { getCategoryTiles } from '../lib/catalog'
import { visibleLots, formatOpening } from '../lib/catalog-view'
import { siteSettings, safeHref } from '../lib/settings'
import { LotGrid } from '../components/sale/LotCard'
import DropRail from '../components/sale/DropRail'
import CategoryRail from '../components/sale/CategoryRail'
import SaleBanner from '../components/ui/SaleBanner'
import QuoteBand from '../components/ui/QuoteBand'
import FeatureBand from '../components/ui/FeatureBand'
import ConsignBand from '../components/ui/ConsignBand'
import TextLink from '../components/ui/TextLink'
import { SectionTitle } from '../components/ui/PageHeading'
import { LogoLockup } from '../components/brand/Logo'
import AlertSignup from '../components/drop/AlertSignup'
import Footer from '../components/Footer'
import type { Drop } from '../types'

export const revalidate = 60

// A failed read must not become an empty page: ISR would cache that "logo only"
// render for everyone until the next revalidation. Throwing instead makes Next keep
// serving the last good version. Only `next build` falls back, so a deploy never
// fails because the database blinked; the first revalidation replaces that page.
const building = process.env.NEXT_PHASE === 'phase-production-build'
function load<T>(p: Promise<T>, fallback: T): Promise<T> {
  return building ? p.catch(() => fallback) : p
}

export default async function HomePage() {
  const [all, tiles, cfg] = await Promise.all([
    load(getDrops(), [] as Drop[]),
    load(getCategoryTiles(), []),
    siteSettings({ strict: !building }),
  ])
  const { current, shopOpen, upcoming } = dropState(all)
  const next = upcoming[0] ?? null

  // Lead with the open drop; between drops, the next one; failing that, the last.
  const lead = shopOpen ? current : next ?? current
  const lots = lead ? visibleLots(lead.pieces) : []
  const featured = lots.find((p) => p.status === 'live') ?? lots[0] ?? null
  const rail = (upcoming.length ? upcoming : all).filter((d) => d._id !== lead?._id)
  const railBackdrops = rail.map((d) => dropCover(d)).filter(Boolean) as string[]
  const past = all.filter((d) => new Date(d.opensAt).getTime() <= Date.now() && d._id !== lead?._id).slice(0, 2)

  const pieceShots = all.flatMap((d) => d.pieces).map((p) => p.images?.[0]?.url).filter(Boolean) as string[]
  const quoteText = cfg['home.quote.text'] || featured?.caption || ''
  const quoteBy =
    cfg['home.quote.by'] || [featured?.maker, featured?.title].filter(Boolean).join(', ')
  const featureHref = safeHref(cfg['home.feature.linkHref'])

  return (
    <main>
      {lead ? (
        <SaleBanner
          drop={lead}
          priority
          tall
          imageOverride={cfg['home.hero.image'] || null}
          countdown={!shopOpen && new Date(lead.opensAt).getTime() > Date.now()}
        />
      ) : (
        <section className="min-h-[56vh] flex items-center justify-center bg-s-bg-sub px-5">
          <LogoLockup className="w-[min(420px,80%)] h-auto text-s-fg" />
        </section>
      )}

      {rail.length > 0 && (
        <section className="relative isolate overflow-hidden py-16 sm:py-24">
          <BlurBackdrop images={railBackdrops} />
          <div className="px-5 mb-10">
            <SectionTitle lead={upcoming.length ? 'Upcoming drops' : 'Recent drops'} tail="at the gallery" />
          </div>
          <DropRail drops={rail} label="Drops" />
          <p className="mt-10 text-center"><TextLink href="/drops">All drops</TextLink></p>
        </section>
      )}

      {lead && lots.length > 0 && (
        <section className="max-w-[1500px] mx-auto px-5 sm:px-10 pb-20">
          <div className="text-center mb-10">
            <h2 className="font-serif text-4xl sm:text-6xl text-s-fg">{lead.title}</h2>
            <p className="mt-3 text-sm text-s-muted">
              {dropLabel(lead)} · {shopOpen ? 'open now' : `opens ${formatOpening(lead.opensAt).short}`}
            </p>
          </div>
          <LotGrid items={lots.slice(0, 10)} />
          <p className="mt-6 text-center"><TextLink href={`/drops/${lead.slug.current}#lots`}>View all lots</TextLink></p>
        </section>
      )}

      {tiles.length > 0 && (
        <section className="relative isolate overflow-hidden py-16 sm:py-24">
          <BlurBackdrop images={tiles.map((t) => t.imageUrl)} />
          <div className="px-5 mb-10">
            <SectionTitle lead="Explore" tail="the collection" />
          </div>
          <CategoryRail tiles={tiles} />
        </section>
      )}

      {cfg['home.feature.title'] && (
        <FeatureBand
          image={cfg['home.feature.image'] || null}
          title={cfg['home.feature.title']}
          text={cfg['home.feature.text']}
          linkLabel={cfg['home.feature.linkLabel']}
          href={featureHref}
        />
      )}

      <ConsignBand
        image={cfg['home.consign.image'] || null}
        fallback={pieceShots.slice(0, 3)}
        title={cfg['home.consign.title'] || 'Complimentary evaluations of property'}
        text={cfg['home.consign.text'] || 'Contact our specialists today.'}
      />

      {quoteText && (
        <QuoteBand
          image={cfg['home.quote.image'] || featured?.images?.[0]?.url}
          quote={quoteText}
          attribution={quoteBy}
        />
      )}

      {past.map((d) => (
        <SaleBanner key={d._id} drop={d} />
      ))}

      <section className="bg-s-fg text-s-bg">
        <div className="max-w-[1500px] mx-auto px-5 sm:px-10 py-20 sm:py-28 grid lg:grid-cols-2 gap-12 items-center">
          <h2 className="font-serif text-4xl sm:text-6xl leading-[1] tracking-[-0.02em]">
            Hear about the next drop <span className="italic">first</span>.
          </h2>
          <div>
            <p className="font-serif text-2xl mb-4">One email before each drop opens.</p>
            <AlertSignup source="alerts_page" tone="inverted" />
            <p className="mt-6 text-xs opacity-70">
              Or <Link href="/collection" className="underline underline-offset-4">browse every work</Link>.
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  )
}
