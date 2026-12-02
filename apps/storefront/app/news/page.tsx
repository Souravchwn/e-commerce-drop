import Link from 'next/link'
import PageShell from '../../components/PageShell'

export const metadata = { title: 'News' }

// Static for now; move to a Sanity "post" type when there is regular news.
const NEWS = [
  {
    date:    '2026-11-28',
    label:   'Next drop',
    title:   'Drop 02 · Clay & Stone, opening December 19',
    excerpt: 'A marble head of a youth, a terracotta woman and a carved netsuke. Previews are up now.',
    href:    '/drop',
  },
  {
    date:    '2026-11-12',
    label:   'Drop',
    title:   'Drop 01 · Marble & Bronze is open',
    excerpt: 'Six works in marble and bronze, from a head of Herakles to a seated Buddha.',
    href:    '/shop',
  },
  {
    date:    '2026-10-20',
    label:   'Shipping',
    title:   'Crated, insured delivery to over 60 countries',
    excerpt: 'Every work now travels with fine-art shippers, fully insured and tracked door to door.',
    href:    '/terms',
  },
]

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

export default function NewsPage() {
  return (
    <PageShell
      eyebrow="News"
      title={<>From the <span className="italic text-s-red">gallery</span>.</>}
      intro="Drop announcements and gallery notes."
      art="star"
      width="wide"
    >
      <ul className="border-t border-s-border">
        {NEWS.map((item) => (
          <li key={item.title} className="border-b border-s-border">
            <Link href={item.href} className="group grid sm:grid-cols-[12rem,1fr,auto] gap-3 sm:gap-10 py-8 items-baseline">
              <div>
                <p className="text-xs text-s-muted tabular-nums">{formatDate(item.date)}</p>
                <p className="text-2xs uppercase tracking-[0.2em] text-s-red font-semibold mt-1">{item.label}</p>
              </div>
              <div>
                <h2 className="font-serif text-3xl sm:text-4xl leading-tight text-s-fg group-hover:italic transition-all">{item.title}</h2>
                <p className="mt-2 text-sm text-s-muted leading-relaxed max-w-2xl">{item.excerpt}</p>
              </div>
              <span className="hidden sm:block text-s-muted group-hover:text-s-red transition-colors" aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </PageShell>
  )
}
