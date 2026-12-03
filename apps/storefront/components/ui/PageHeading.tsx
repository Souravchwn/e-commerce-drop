/** Centred serif page title with an optional intro. Used on content pages. */
export default function PageHeading({
  title,
  intro,
  align = 'center',
}: {
  title: React.ReactNode
  intro?: React.ReactNode
  align?: 'center' | 'left'
}) {
  const a = align === 'center' ? 'text-center mx-auto' : ''
  return (
    <header className="max-w-[1500px] mx-auto px-5 sm:px-10 pt-14 pb-10 sm:pt-24 sm:pb-16">
      <h1 className={`font-serif text-5xl sm:text-[88px] leading-[0.95] tracking-[-0.02em] text-s-fg max-w-4xl ${a}`}>
        {title}
      </h1>
      {intro && (
        <div className={`mt-6 max-w-xl text-md leading-relaxed text-s-muted ${a}`}>{intro}</div>
      )}
    </header>
  )
}

/** Section title: a bold-caps lead followed by an italic tail, centred. */
export function SectionTitle({ lead, tail }: { lead: string; tail?: string }) {
  return (
    <h2 className="font-serif text-3xl sm:text-5xl text-center text-s-fg leading-tight">
      <span className="uppercase tracking-[0.04em]">{lead}</span>
      {tail && <> <span className="italic">{tail}</span></>}
    </h2>
  )
}
