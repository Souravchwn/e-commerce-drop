import Link from 'next/link'
import PageShell from '../../components/PageShell'
import Reveal from '../../components/art/Reveal'
import { BauhausComposition } from '../../components/art/Art'

export const metadata = { title: 'About' }

const FACTS = [
  ['Per drop',  '5–7 pieces'],
  ['Editions',  'One of one'],
  ['Shipping',  'Crated, worldwide'],
  ['Payment',   'Card, or wire from $5k'],
  ['Every work', 'Certificate of authenticity'],
  ['Returns',   'If not as described'],
]

export default function AboutPage() {
  return (
    <PageShell
      eyebrow="About"
      title={<>Every piece, <span className="italic text-s-red">one</span> of one.</>}
      art="bust"
      width="wide"
    >
      <div className="grid lg:grid-cols-[1.3fr,1fr] gap-14 items-start">
        <div className="max-w-2xl space-y-6">
          <p className="font-serif text-3xl sm:text-4xl leading-snug text-s-fg">
            Galeria Xolo is a small gallery for rare sculpture and antiquities, released the way
            a label releases a collection: in drops.
          </p>
          <div className="space-y-5 text-md text-s-muted leading-relaxed">
            <p>
              Each drop is five to seven works, chosen from private collections and estates across
              Europe, Asia and the Americas. They are previewed ahead of time, open at a set hour, and
              are gone once bought. No editions, no restocks.
            </p>
            <p>
              Before anything goes on view it is checked by independent specialists for provenance
              and condition, and it ships with a certificate of authenticity.
            </p>
            <p>
              Works are crated, insured and delivered by fine-art shippers to almost anywhere in the world.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 pt-4">
            <Link href="/drop" className="bg-s-red text-white text-xs font-semibold uppercase tracking-[0.2em] px-6 py-4 hover:bg-s-fg hover:text-s-bg transition-colors duration-300">
              See the next drop
            </Link>
            <Link href="/contact" className="text-xs font-semibold uppercase tracking-[0.2em] px-2 py-4 text-s-fg hover:text-s-red">
              Consign a piece →
            </Link>
          </div>
        </div>

        <Reveal>
          <BauhausComposition className="w-full max-w-[380px] text-s-fg mx-auto" />
        </Reveal>
      </div>

      <dl className="mt-20 grid grid-cols-2 sm:grid-cols-3 border-t border-l border-s-border">
        {FACTS.map(([label, value]) => (
          <div key={label} className="border-r border-b border-s-border p-5 sm:p-7">
            <dt className="text-2xs uppercase tracking-[0.2em] text-s-muted mb-2">{label}</dt>
            <dd className="font-serif text-2xl sm:text-3xl text-s-fg">{value}</dd>
          </div>
        ))}
      </dl>
    </PageShell>
  )
}
