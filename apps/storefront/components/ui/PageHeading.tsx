import ChicagoClock from '../home/ChicagoClock'

/**
 * Page title as a band of the hero's painted red: typewriter caps, the live
 * Chicago clock above, an optional intro below. Used on every inner page.
 */
export default function PageHeading({
  title,
  intro,
  align = 'center',
}: {
  title: React.ReactNode
  intro?: React.ReactNode
  align?: 'center' | 'left'
}) {
  const a = align === 'center' ? 'text-center mx-auto items-center' : 'items-start'
  return (
    <header className="relative isolate overflow-hidden bg-hero text-hero-ink">
      <div className={`max-w-[1500px] mx-auto px-5 sm:px-10 pt-12 pb-12 sm:pt-20 sm:pb-16 flex flex-col ${a}`}>
        <ChicagoClock className="font-type text-[12px] sm:text-[13px] tracking-[0.04em] tabular-nums opacity-90" />
        <h1 className={`mt-4 font-type font-bold uppercase text-[40px] sm:text-[72px] leading-[0.95] tracking-[-0.02em] max-w-4xl text-balance ${a}`}>
          {title}
        </h1>
        {intro && (
          <div className={`mt-5 max-w-xl text-[14px] sm:text-[15px] leading-relaxed opacity-90 ${a}`}>{intro}</div>
        )}
      </div>
      {/* Torn-paper edge into the cream page below */}
      <svg aria-hidden="true" viewBox="0 0 1200 24" preserveAspectRatio="none" className="absolute bottom-0 left-0 w-full h-3 sm:h-4 text-s-bg">
        <path fill="currentColor" d="M0 24V14l40-6 38 8 44-9 36 7 50-10 34 9 46-6 40 8 52-11 30 9 48-7 38 6 44-9 36 8 50-7 40 9 34-8 46 6 42-9 38 8 50-6 36 7 44-10 40 9 48-7 30 6 46-8 38 7 40-5V24Z" />
      </svg>
    </header>
  )
}

/** Section title: typewriter caps lead, lighter tail. */
export function SectionTitle({ lead, tail }: { lead: string; tail?: string }) {
  return (
    <h2 className="font-type text-[28px] sm:text-[44px] text-center text-s-fg leading-tight tracking-[-0.02em]">
      <span className="font-bold uppercase">{lead}</span>
      {tail && <> <span className="font-normal italic lowercase">{tail}</span></>}
    </h2>
  )
}
