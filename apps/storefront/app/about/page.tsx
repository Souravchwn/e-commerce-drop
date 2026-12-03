import Image from 'next/image'
import PageShell from '../../components/PageShell'
import TextLink from '../../components/ui/TextLink'
import { getAllProducts } from '../../lib/catalog'
import { visibleLots } from '../../lib/catalog-view'
import { siteSettings } from '../../lib/settings'

export const metadata = { title: 'About' }
export const revalidate = 300

const FACTS = [
  ['Per drop',  '5 to 7 pieces'],
  ['Editions',  'One of one'],
  ['Shipping',  'Crated, worldwide'],
  ['Payment',   'Card, or wire from $5k'],
  ['Every work', 'Certificate of authenticity'],
  ['Returns',   'If not as described'],
]

export default async function AboutPage() {
  const cfg = await siteSettings()
  const picture = cfg['about.image'] || null
  const lots = picture ? [] : visibleLots(await getAllProducts().catch(() => []), { byLot: false })
  const piece = lots.find((p) => p.images?.[0]?.url) ?? null

  return (
    <PageShell
      title={<>Every piece, <span className="italic">one</span> of one.</>}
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
          <div className="flex flex-wrap gap-x-8 gap-y-3 pt-4">
            <TextLink href="/drops">See the drops</TextLink>
            <TextLink href="/contact">Consign a piece</TextLink>
          </div>
        </div>

        {picture && (
          <div className="relative aspect-[4/5] bg-s-bg-sub overflow-hidden">
            <Image src={picture} alt="" fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" />
          </div>
        )}
        {piece && (
          <div className="relative aspect-[4/5] bg-s-bg-sub overflow-hidden">
            <Image
              src={piece.images[0].url}
              alt={piece.title}
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-contain object-bottom p-10"
            />
          </div>
        )}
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
