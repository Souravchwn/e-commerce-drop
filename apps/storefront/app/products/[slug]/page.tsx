import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getProductBySlug, getAllProductSlugs } from '../../../lib/catalog'
import { getDrops, dropDateLong } from '../../../lib/drops'
import { visibleLots } from '../../../lib/catalog-view'
import { describePrice } from '../../../lib/pricing'
import PurchasePanel from '../../../components/sale/PurchasePanel'
import LotCard from '../../../components/sale/LotCard'
import ProductImageGallery from '../../../components/ProductImageGallery'
import AlertSignup from '../../../components/drop/AlertSignup'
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
    ['Period', product.period],
    ['Medium', product.medium],
    ['Dimensions', d ? `${cmToIn(d.heightCm)} x ${cmToIn(d.widthCm)} x ${cmToIn(d.lengthCm)} in (${d.heightCm} x ${d.widthCm} x ${d.lengthCm} cm)` : null],
    ['Weight', product.weightGrams ? `${(product.weightGrams / 1000).toFixed(2)} kg` : null],
  ].filter((row): row is [string, string] => !!row[1])

  const lotLine = [
    product.lotNumber != null ? `Lot ${product.lotNumber}` : null,
    drop?.title,
    drop ? dropDateLong(drop.opensAt) : null,
  ].filter(Boolean).join(' · ')

  return (
    <main>
      <nav className="border-b border-s-border px-5 sm:px-10 h-11 flex items-center gap-2 text-[11px] uppercase tracking-[0.08em] text-s-muted" aria-label="Breadcrumb">
        <Link href="/drops" className="hover:text-s-fg">Drops</Link>
        {drop && (
          <>
            <span aria-hidden="true" className="text-s-red">/</span>
            <Link href={`/drops/${drop.slug.current}`} className="hover:text-s-fg truncate">{drop.title}</Link>
          </>
        )}
      </nav>

      <div className="max-w-[1400px] mx-auto px-5 sm:px-10 py-6 sm:py-10 grid lg:grid-cols-[minmax(0,1.3fr),minmax(0,1fr)] gap-8 lg:gap-14 items-start">
        <div className="lg:sticky lg:top-[68px]">
          <ProductImageGallery images={imageData} isSold={isSold} />
        </div>

        <div className="w-full max-w-xl">
          {lotLine && (
            <p className="inline-block -rotate-1 bg-s-red px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.04em] text-[#FFF1D6]">{lotLine}</p>
          )}
          {product.maker && (
            <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.1em] text-s-fg">
              {product.maker}
              {product.makerDates && <span className="font-normal text-s-muted"> {product.makerDates}</span>}
            </p>
          )}
          <h1 className="mt-3 font-serif text-[34px] sm:text-[44px] leading-[1.05] tracking-[-0.02em] text-s-fg text-balance">{product.title}</h1>

          {/* Buy box: price, state and the one thing to do about it */}
          <div className="mt-8 bg-s-card border-2 border-s-fg p-5 sm:p-6 shadow-[7px_7px_0_0_var(--red)]">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <span className="font-serif text-[34px] sm:text-[40px] tabular-nums text-s-fg">{isSold ? 'Sold' : price.primary}</span>
              {!isSold && isLive && (
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-s-fg">Available now</span>
              )}
              {product.status === 'upcoming' && (
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-s-muted">Not yet open</span>
              )}
            </div>
            {price.secondary && <p className="mt-1 text-sm text-s-muted tabular-nums">{price.secondary}</p>}

            <div className="mt-5">
              {isSold ? (
                <p className="text-sm text-s-muted">This piece has found its home.</p>
              ) : isHeld ? (
                <p className="text-sm text-s-muted">Currently unavailable.</p>
              ) : (
                <PurchasePanel format={format} productId={product._id} dropDate={product.dropDate} />
              )}
            </div>

            {product.status === 'upcoming' && (
              <div className="mt-5 border-t border-s-border pt-5">
                <p className="mb-3 text-sm text-s-fg">Get an email before this drop opens.</p>
                <AlertSignup source="drop_page" />
              </div>
            )}

            {!isSold && !isHeld && format === 'fixed_price' && (
              <p className="mt-4 text-xs text-s-muted">
                {product.price >= 5000
                  ? 'Wire transfer required for purchases of $5,000 and over.'
                  : 'Card, Apple Pay and Google Pay accepted.'}
              </p>
            )}
          </div>

          {spec.length > 0 && (
            <dl className="mt-8 border-t border-s-border">
              {spec.map(([term, value]) => (
                <div key={term} className="grid grid-cols-[7rem,1fr] gap-4 border-b border-s-border py-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-s-muted pt-0.5">{term}</dt>
                  <dd className="text-sm text-s-fg">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          {paragraphs.length > 0 && (
            <div className="mt-8 space-y-4">
              {paragraphs.map((para, i) => (
                <p key={i} className={`text-[15px] leading-relaxed ${i === 0 ? 'text-s-fg' : 'text-s-muted'}`}>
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
