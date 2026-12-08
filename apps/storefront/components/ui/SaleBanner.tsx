import Image from 'next/image'
import TextLink from './TextLink'
import Countdown from '../drop/Countdown'
import { dropDateNumerals, dropHero } from '../../lib/drops'
import type { Drop } from '../../types'

/**
 * A drop as a full-bleed banner: big serif date numerals, the title, and
 * underlined text links. The link set follows the sale format, so phase 2
 * only adds "Register to bid" here.
 */
/** Solid grounds for drops without a picture, so a banner is never plain grey. */
const GROUNDS = ['#1d1d1b', '#23362b', '#4a1d1d', '#1f2b44', '#3b3022']

export default function SaleBanner({
  drop,
  priority = false,
  tall = false,
  countdown = false,
  imageOverride,
}: {
  drop: Drop
  /** A picture set in site settings that replaces the drop's own banner */
  imageOverride?: string | null
  priority?: boolean
  tall?: boolean
  /** Show the boxed countdown to opening (bottom right) */
  countdown?: boolean
}) {
  const img = imageOverride || dropHero(drop)
  const href = `/drops/${drop.slug.current}`
  return (
    <section
      className={`relative isolate flex items-center justify-center overflow-hidden text-white text-center ${
        tall ? 'min-h-[calc(100svh-44px)]' : 'min-h-[80svh]'
      }`}
      style={{ backgroundColor: GROUNDS[drop.number % GROUNDS.length] }}
    >
      {img && (
        <Image
          src={img}
          alt=""
          fill
          priority={priority}
          // A wide picture cropped to a tall phone screen shows only its middle, so ask for more pixels there.
          sizes="(max-width: 768px) 280vw, 100vw"
          className="object-cover -z-10 art-kenburns"
        />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/40 via-black/40 to-black/60" />
      <div className="px-5 py-20 max-w-4xl">
        <p className="font-serif text-5xl sm:text-7xl tabular-nums leading-none">{dropDateNumerals(drop.opensAt)}</p>
        <h2 className="mt-4 font-serif text-3xl sm:text-5xl uppercase tracking-[0.05em] leading-[1.05]">
          {drop.title}
        </h2>
        <div className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-3">
          <TextLink href={href}>Information</TextLink>
          <TextLink href={`${href}#lots`}>View lots</TextLink>
          {drop.format === 'auction' && <TextLink href={href}>Register to bid</TextLink>}
        </div>
      </div>
      {countdown && (
        <div className="absolute bottom-6 right-5 sm:right-10 hidden sm:block">
          <Countdown to={drop.opensAt} size="box" />
        </div>
      )}
    </section>
  )
}
