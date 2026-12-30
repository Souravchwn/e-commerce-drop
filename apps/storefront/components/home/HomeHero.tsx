import Image from 'next/image'
import Link from 'next/link'
import ChicagoClock from './ChicagoClock'
import Countdown from '../drop/Countdown'
import { LogoLockup } from '../brand/Logo'
import { dropCover, dropDateNumerals, dropHero, dropLabel } from '../../lib/drops'
import type { Drop } from '../../types'

/**
 * Home hero: one flat red field, everything stacked in a narrow centre column
 * and set in a typewriter face. Boxed logo, the live Chicago clock, the lead
 * drops' pictures fanned out like a hand of playing cards, the lead drop's
 * title, then a plain list of links.
 */
export default function HomeHero({
  drop,
  drops,
  shopOpen,
  imageOverride,
}: {
  drop: Drop | null
  /** Every drop; each one with a picture becomes a card in the fan */
  drops: Drop[]
  shopOpen: boolean
  /** A picture set in site settings that replaces the lead drop's own picture */
  imageOverride?: string | null
}) {
  const cards = fanCards(drop, drops, imageOverride)
  const href = drop ? `/drops/${drop.slug.current}` : '/drops'
  const upcoming = !!drop && !shopOpen && new Date(drop.opensAt).getTime() > Date.now()

  const links: [string, string][] = drop
    ? [
        ['view lots', `${href}#lots`],
        ['information', href],
        ['all drops', '/drops'],
        ['collection', '/collection'],
        ['mailing list', '/alerts'],
      ]
    : [
        ['all drops', '/drops'],
        ['collection', '/collection'],
        ['mailing list', '/alerts'],
      ]

  return (
    <section className="relative isolate overflow-hidden bg-hero text-hero-ink font-type min-h-[calc(100svh-44px)] flex items-center justify-center px-5 py-10 sm:py-12">
      <div className="w-full max-w-[460px] flex flex-col items-center text-center">
        <Link href="/" aria-label="Galeria Xolo home" className="inline-block bg-hero-ink text-hero px-4 py-2.5">
          <LogoLockup className="h-9 sm:h-10 w-auto" />
        </Link>

        <ChicagoClock className="mt-4 text-[13px] sm:text-sm tracking-[0.04em] tabular-nums" />

        {cards.length > 0 && <CardFan cards={cards} />}

        {drop ? (
          <>
            <h1 className="mt-8 text-[32px] sm:text-[42px] font-bold uppercase leading-[1.05] tracking-[0.01em] text-balance">
              {drop.title}
            </h1>
            <p className="mt-3 text-[13px] sm:text-sm uppercase tracking-[0.06em]">
              {dropLabel(drop)} · {shopOpen ? 'open now' : upcoming ? `opens ${dropDateNumerals(drop.opensAt)}` : dropDateNumerals(drop.opensAt)}
            </p>
            {upcoming && (
              <div className="mt-6">
                <Countdown to={drop.opensAt} size="sm" tone="current" />
              </div>
            )}
          </>
        ) : (
          <h1 className="mt-9 text-[30px] sm:text-[40px] font-bold uppercase leading-[1.05]">Next drop soon</h1>
        )}

        <ul className="mt-7 self-center text-left text-[14px] sm:text-[15px] leading-[1.9]">
          {links.map(([label, to]) => (
            <li key={label}>
              <Link href={to} className="underline-offset-4 decoration-1 hover:underline focus-visible:underline">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

type Card = { id: string; href: string; img: string; label: string }

const MAX_CARDS = 7

/** The lead drop sits in the middle of the fan, on top; the rest spread to either side. */
function fanCards(lead: Drop | null, drops: Drop[], override?: string | null): Card[] {
  const toCard = (d: Drop, img: string | null): Card | null =>
    img ? { id: d._id, href: `/drops/${d.slug.current}`, img, label: `${dropLabel(d)}: ${d.title}` } : null
  const leadCard = lead ? toCard(lead, override || dropHero(lead)) : null
  const others = drops
    .filter((d) => d._id !== lead?._id)
    .map((d) => toCard(d, dropCover(d)))
    .filter((c): c is Card => !!c)
    .slice(0, MAX_CARDS - (leadCard ? 1 : 0))
  if (!leadCard) return others
  const mid = Math.floor(others.length / 2)
  return [...others.slice(0, mid), leadCard, ...others.slice(mid)]
}

function CardFan({ cards }: { cards: Card[] }) {
  const n = cards.length
  const mid = (n - 1) / 2
  const step = n > 1 ? Math.min(12, 56 / (n - 1)) : 0 // degrees between cards
  return (
    <ul
      className="card-fan relative mt-12 mb-10 w-[min(160px,28vw,19svh)] aspect-[5/7]"
      aria-label="Drops"
    >
      {cards.map((c, i) => {
        const off = i - mid
        const top = Math.abs(off) < 0.6
        return (
          <li
            key={c.id}
            className="card-fan__card absolute inset-0"
            style={{
              '--a': `${off * step}deg`,
              '--x': `${off * 6}%`,
              '--i': i,
              zIndex: top ? n + 1 : n - Math.round(Math.abs(off)),
            } as React.CSSProperties}
          >
            <Link
              href={c.href}
              aria-label={c.label}
              className="block h-full w-full border-[5px] border-hero-ink bg-hero-ink shadow-[0_14px_30px_-10px_rgba(40,0,0,0.6)] transition-transform duration-300 ease-out hover:-translate-y-5 focus-visible:-translate-y-5 focus-visible:outline-none"
            >
              <span className="relative block h-full w-full overflow-hidden">
                <Image src={c.img} alt="" fill priority={top} sizes="160px" className="object-cover" />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
