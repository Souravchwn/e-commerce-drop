import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getProductBySlug, getAllProductSlugs } from '../../../lib/catalog'
import { getDrops, dropDateLong } from '../../../lib/drops'
import { visibleLots } from '../../../lib/catalog-view'
import { describePrice } from '../../../lib/pricing'
import PurchasePanel from '../../../components/sale/PurchasePanel'
import LotCard from '../../../components/sale/LotCard'
import ProductImageGallery from '../../../components/ProductImageGallery'
import Rail, { RailItem } from '../../../components/ui/Rail'
import { SectionTitle } from '../../../components/ui/PageHeading'
import Footer from '../../../components/Footer'
import { HIDDEN_STATUSES, type Drop } from '../../../types'

const getProduct = getProductBySlug
export const revalidate = 30

export async function generateStaticParams() {
  const slugs = await getAllProductSlugs().catch(() => [] as string[])
  return slugs.map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const product = await getProduct(params.slug)
  if (!product) return {}
  return {
    title:       product.maker ? `${product.title}, ${product.maker}` : product.title,
    description: `${product.title}, $${product.price.toLocaleString('en-US')}`,
  }
}

const cmToIn = (cm: number) => (cm / 2.54).toFixed(1).replace(/\.0$/, '')

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await getProduct(params.slug)
  if (!product) notFound()

  const format = product.format ?? 'fixed_price'
  const images = product.images ?? []
  const isSold = product.status === 'sold'
  const isLive = product.status === 'live'
  // Wire-held pieces: never purchasable, never advertised as available (Boundary 2)
  const isHeld = HIDDEN_STATUSES.includes(product.status)
  const price = describePrice(product, format)

  const imageData = images.map((img, i) => ({
    url: img.url,
    alt: img.alt || (i === 0 ? product.title : `${product.title}, view ${i + 1}`),
  }))

  // More from the same drop (visible pieces only)
  const drops = await getDrops().catch(() => [] as Drop[])
  const drop = drops.find((d) => d.slug.current === product.dropSlug) ?? null
  const more = drop ? visibleLots(drop.pieces).filter((p) => p._id !== product._id) : []

  const paragraphs = product.description.split(/\n\s*\n/).filter(Boolean)
  const d = product.dimensions
  const spec = [
    product.period,
    product.medium,
    d ? `${cmToIn(d.heightCm)} x ${cmToIn(d.widthCm)} x ${cmToIn(d.lengthCm)} in (${d.heightCm} x ${d.widthCm} x ${d.lengthCm} cm)` : null,
    product.weightGrams ? `${(product.weightGrams / 1000).toFixed(2)} kg` : null,
  ].filter(Boolean) as string[]

  return (
    <main>
      <nav className="border-b border-s-border px-5 sm:px-10 h-11 flex items-center gap-2 text-[11px] uppercase tracking-[0.08em] text-s-muted" aria-label="Breadcrumb">
        <Link href="/drops" className="hover:text-s-fg">Drops</Link>
        {drop && (
          <>
            <span aria-hidden="true">/</span>
            <Link href={`/drops/${drop.slug.current}`} className="hover:text-s-fg truncate">{drop.title}</Link>
          </>
        )}
      </nav>

      <div className="max-w-[1500px] mx-auto px-5 sm:px-10 py-8 sm:py-12 grid lg:grid-cols-[1.15fr,1fr] gap-10 lg:gap-16 items-start">
        <div className="lg:sticky lg:top-[68px]">
          <ProductImageGallery images={imageData} isSold={isSold} />
        </div>

        <div>
          <p className="font-serif text-4xl tabular-nums text-s-fg leading-none">
            {product.lotNumber ?? '1'}
          </p>
          {drop && (
            <p className="mt-2 text-[11px] uppercase tracking-[0.1em] text-s-muted">
              {drop.title}, {dropDateLong(drop.opensAt)}
            </p>
          )}

          {product.maker && (
            <p className="mt-8 text-[12px] font-semibold uppercase tracking-[0.1em] text-s-fg">
              {product.maker}
              {product.makerDates && <span className="font-normal text-s-muted"> {product.makerDates}</span>}
            </p>
          )}
          <h1 className="mt-1 font-serif text-4xl sm:text-5xl leading-[1] tracking-[-0.01em] text-s-fg">{product.title}</h1>

          {spec.length > 0 && (
            <ul className="mt-5 space-y-0.5 text-sm text-s-muted">
              {spec.map((line) => <li key={line}>{line}</li>)}
            </ul>
          )}

          <div className="mt-8 border-t border-s-border pt-6">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="font-serif text-4xl tabular-nums text-s-fg">{isSold ? 'Sold' : price.primary}</span>
              {!isSold && isLive && (
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-s-fg">Available now</span>
              )}
              {product.status === 'upcoming' && (
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-s-muted">Not yet open</span>
              )}
            </div>
            {price.secondary && <p className="mt-1 text-sm text-s-muted tabular-nums">{price.secondary}</p>}
          </div>

          <div className="mt-6">
            {isSold ? (
              <p className="border border-s-border py-4 text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-s-muted">
                This piece has found its home
              </p>
            ) : isHeld ? (
              <p className="border border-s-border py-4 text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-s-muted">
                Currently unavailable
              </p>
            ) : (
              <PurchasePanel format={format} productId={product._id} dropDate={product.dropDate} />
            )}
            {!isSold && !isHeld && format === 'fixed_price' && (
              <p className="mt-3 text-xs text-s-muted">
                {product.price >= 5000
                  ? 'Wire transfer required for purchases of $5,000 and over.'
                  : 'Card, Apple Pay and Google Pay accepted.'}
              </p>
            )}
          </div>

          {paragraphs.length > 0 && (
            <div className="mt-10 border-t border-s-border pt-8 space-y-4">
              {paragraphs.map((para, i) => (
                <p key={i} className={i === 0 ? 'font-serif text-2xl leading-snug text-s-fg' : 'text-sm leading-relaxed text-s-muted'}>
                  {para}
                </p>
              ))}
            </div>
          )}

          <div className="mt-8 border-t border-s-border">
            {product.conditionReport && (
              <Accordion title="Condition report">{product.conditionReport}</Accordion>
            )}
            {product.provenance && <Accordion title="Provenance">{product.provenance}</Accordion>}
            <Accordion title="Shipping and authenticity">
              <>
                {product.countryOfOrigin && <>Ships from origin country code {product.countryOfOrigin}. </>}
                {product.hsCode && <>HS code {product.hsCode}. </>}
                A certificate of authenticity is included with every piece. Custom crating and international white-glove shipping on request.
              </>
            </Accordion>
          </div>
        </div>
      </div>

      {more.length > 0 && (
        <section className="py-16 sm:py-24 border-t border-s-border">
          <div className="px-5 mb-10">
            <SectionTitle lead="More from this drop" />
          </div>
          <Rail label="More from this drop">
            {more.map((p) => (
              <RailItem key={p._id}>
                <LotCard item={p} number={p.lotNumber ?? undefined} />
              </RailItem>
            ))}
          </Rail>
        </section>
      )}
      <Footer />
    </main>
  )
}

function Accordion({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group border-b border-s-border">
      <summary className="flex items-center justify-between py-4 cursor-pointer list-none select-none">
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-s-fg">{title}</span>
        <span className="text-s-muted text-xl leading-none transition-transform duration-200 group-open:rotate-45">+</span>
      </summary>
      <p className="pb-5 text-sm leading-relaxed text-s-muted whitespace-pre-line">{children}</p>
    </details>
  )
}
