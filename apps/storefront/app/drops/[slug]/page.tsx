import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getDrops, dropHero, dropLabel, dropDateLong } from '../../../lib/drops'
import { visibleLots, formatOpening } from '../../../lib/catalog-view'
import LotBrowser from '../../../components/sale/LotBrowser'
import Countdown from '../../../components/drop/Countdown'
import AlertSignup from '../../../components/drop/AlertSignup'
import Footer from '../../../components/Footer'
import type { Drop } from '../../../types'

export const revalidate = 60

async function findDrop(slug: string) {
  const drops = await getDrops().catch(() => [] as Drop[])
  return drops.find((d) => d.slug.current === slug) ?? null
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const drop = await findDrop(params.slug)
  return drop ? { title: drop.title, description: drop.summary ?? undefined } : {}
}

/** One sale: hero, stats, then the lots. Phase 2 auctions use this same page. */
export default async function DropPage({ params }: { params: { slug: string } }) {
  const drop = await findDrop(params.slug)
  if (!drop) notFound()

  const lots = visibleLots(drop.pieces)
  const opens = new Date(drop.opensAt).getTime()
  const isUpcoming = opens > Date.now()
  const available = lots.filter((p) => p.status === 'live').length
  const img = dropHero(drop)

  return (
    <main>
      <section className="relative isolate min-h-[60vh] flex items-end bg-neutral-900 text-white overflow-hidden">
        {img && <Image src={img} alt="" fill priority sizes="100vw" className="object-cover -z-10 opacity-70" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/70 via-black/10 to-black/20" />
        <div className="w-full max-w-[1500px] mx-auto px-5 sm:px-10 pb-10 flex flex-wrap items-end justify-between gap-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-80">{dropLabel(drop)}</p>
            <h1 className="mt-2 font-serif text-5xl sm:text-7xl leading-[0.95] max-w-3xl">{drop.title}</h1>
            <p className="mt-3 font-serif text-2xl sm:text-3xl">
              {dropDateLong(drop.opensAt)}, {formatOpening(drop.opensAt).time}
            </p>
          </div>
          {isUpcoming && <Countdown to={drop.opensAt} size="box" />}
        </div>
      </section>

      <div className="border-b border-s-border">
        <div className="max-w-[1500px] mx-auto px-5 sm:px-10 py-4 flex flex-wrap justify-between gap-x-8 gap-y-1 text-[11px] uppercase tracking-[0.1em] text-s-muted">
          <span>{lots.length} {lots.length === 1 ? 'lot' : 'lots'}</span>
          <span>{isUpcoming ? `Opens ${formatOpening(drop.opensAt).short}` : `${available} available`}</span>
        </div>
      </div>

      <div className="max-w-[1500px] mx-auto px-5 sm:px-10">
        {drop.summary && <p className="max-w-2xl mx-auto text-center py-12 font-serif text-2xl text-s-fg">{drop.summary}</p>}
        <LotBrowser items={lots} />
      </div>

      {isUpcoming && (
        <section className="bg-s-fg text-s-bg mt-10">
          <div className="max-w-xl mx-auto px-5 py-20 text-center">
            <p className="font-serif text-3xl mb-5">Be told the moment it opens.</p>
            <AlertSignup source="drop_page" tone="inverted" />
          </div>
        </section>
      )}
      <Footer />
    </main>
  )
}
