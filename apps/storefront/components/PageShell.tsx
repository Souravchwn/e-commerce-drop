import Footer from './Footer'
import PageHeading from './ui/PageHeading'

/**
 * Shared frame for content pages (News, About, Contact, Terms and so on):
 * a centred serif title and intro, then the body.
 */
export default function PageShell({
  title,
  intro,
  children,
  width = 'narrow',
}: {
  title:    React.ReactNode
  intro?:   React.ReactNode
  children: React.ReactNode
  width?:   'narrow' | 'wide'
}) {
  return (
    <main>
      <PageHeading title={title} intro={intro} />
      <div className="max-w-[1500px] mx-auto px-5 sm:px-10 pb-20 sm:pb-28 border-t border-s-border pt-14 sm:pt-20">
        <div className={width === 'narrow' ? 'max-w-2xl mx-auto' : ''}>{children}</div>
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
