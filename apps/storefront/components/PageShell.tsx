import { CutoutLeaf, CutoutStar, LineBust } from './art/Art'
import Footer from './Footer'

/**
 * Shared frame for content pages (News, About, Contact, Terms…):
 * a paper header band with a serif title and a piece of cut-out art, then the body.
 */
export default function PageShell({
  eyebrow,
  title,
  intro,
  art = 'star',
  children,
  width = 'narrow',
}: {
  eyebrow:  string
  title:    React.ReactNode
  intro?:   React.ReactNode
  art?:     'star' | 'leaf' | 'bust' | 'none'
  children: React.ReactNode
  width?:   'narrow' | 'wide'
}) {
  return (
    <main>
      <header className="relative overflow-hidden border-b border-s-border bg-s-paper">
        {art === 'star' && <CutoutStar className="art-drift pointer-events-none absolute right-[8%] top-10 w-10 sm:w-14 text-s-red" />}
        {art === 'leaf' && <CutoutLeaf className="art-drift pointer-events-none absolute -right-6 -bottom-8 w-28 sm:w-40 text-s-ochre opacity-90" />}
        {art === 'bust' && <LineBust className="pointer-events-none absolute right-[6%] -bottom-4 w-[160px] sm:w-[220px] text-s-fg opacity-[0.14] hidden sm:block" />}
        <div className="relative max-w-[1500px] mx-auto px-5 sm:px-10 pt-14 pb-12 sm:pt-20 sm:pb-16">
          <p className="text-2xs font-semibold uppercase tracking-[0.25em] text-s-muted mb-4 flex items-center gap-2">
            <span className="w-6 h-px bg-s-red" /> {eyebrow}
          </p>
          <h1 className="font-serif text-5xl sm:text-[80px] leading-[0.95] tracking-[-0.02em] text-s-fg max-w-4xl">
            {title}
          </h1>
          {intro && <div className="mt-6 max-w-xl text-md leading-relaxed text-s-muted">{intro}</div>}
        </div>
      </header>

      <div className="max-w-[1500px] mx-auto px-5 sm:px-10 py-14 sm:py-20">
        <div className={width === 'narrow' ? 'max-w-2xl' : ''}>{children}</div>
      </div>

      <Footer />
    </main>
  )
}

/** Numbered sections for policy pages. */
export function Clauses({ items }: { items: { title: string; body: React.ReactNode }[] }) {
  return (
    <ol className="space-y-10">
      {items.map(({ title, body }, i) => (
        <li key={title} className="grid grid-cols-[2.5rem,1fr] gap-x-4">
          <span className="font-mono text-2xs text-s-muted pt-4 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
          <div className="border-t border-s-border pt-3">
            <h2 className="font-serif text-2xl sm:text-3xl text-s-fg mb-3">{title}</h2>
            <div className="text-sm text-s-muted leading-relaxed space-y-3">{body}</div>
          </div>
        </li>
      ))}
    </ol>
  )
}
