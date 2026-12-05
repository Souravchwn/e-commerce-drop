import { unstable_cache } from 'next/cache'
import { query } from './db'
import type { Drop, ImageRef, Product, ProductListItem, ProductStatus, SaleFormat } from '../types'

// Server-only. The catalogue lives in Postgres (products / drops / categories).
// Storefront reads go through the `catalog_products` view, which works out the
// shopper-facing status (upcoming → live when the drop opens).
// Cached reads use the 'products' tag; every admin/checkout mutation calls
// revalidateTag('products').

type Row = {
  id: string; title: string; slug: string; description: string; images: ImageRef[]
  price: number; drop_date: string | Date | null; shop_status: ProductStatus
  weight_grams: number | null; length_cm: string | null; width_cm: string | null; height_cm: string | null
  hs_code: string | null; country_of_origin: string | null; drop_id: string | null
  lot_number: number | null; maker: string | null; maker_dates: string | null
  period: string | null; medium: string | null
  provenance: string | null; condition_report: string | null
  estimate_low: number | null; estimate_high: number | null
  drop_slug: string | null; drop_title: string | null; drop_number: number | null
  drop_format: SaleFormat | null
  category_slug: string | null; category_title: string | null
}

const iso = (v: string | Date | null) => (v ? new Date(v).toISOString() : null)
const firstParagraph = (text: string) => text.split(/\n\s*\n/)[0]?.trim() || null

function toListItem(r: Row): ProductListItem {
  return {
    _id:      r.id,
    title:    r.title,
    slug:     { current: r.slug },
    price:    r.price,
    images:   r.images ?? [],
    dropDate: iso(r.drop_date),
    status:   r.shop_status,
    caption:  firstParagraph(r.description ?? ''),
    lotNumber:    r.lot_number,
    maker:        r.maker,
    makerDates:   r.maker_dates,
    period:       r.period,
    medium:       r.medium,
    estimateLow:  r.estimate_low,
    estimateHigh: r.estimate_high,
    categorySlug:  r.category_slug,
    categoryTitle: r.category_title,
    dropSlug:     r.drop_slug,
    dropTitle:    r.drop_title,
    dropNumber:   r.drop_number,
    format:       r.drop_format ?? 'fixed_price',
  }
}

function toProduct(r: Row): Product {
  return {
    ...toListItem(r),
    description:     r.description ?? '',
    weightGrams:     r.weight_grams,
    dimensions:      r.length_cm && r.width_cm && r.height_cm
      ? { lengthCm: Number(r.length_cm), widthCm: Number(r.width_cm), heightCm: Number(r.height_cm) }
      : null,
    hsCode:          r.hs_code,
    countryOfOrigin: r.country_of_origin,
    provenance:      r.provenance,
    conditionReport: r.condition_report,
  }
}

// ── Storefront reads (cached) ─────────────────────────────────────────────────

/** Every published piece, newest drop first. Includes sold; callers hide held pieces. */
export const getAllProducts = unstable_cache(
  async (): Promise<ProductListItem[]> => {
    const rows = await query<Row>(
      'SELECT * FROM catalog_products ORDER BY drop_date DESC NULLS LAST, sort_order, created_at',
    )
    return rows.map(toListItem)
  },
  ['catalog-all-products'],
  { tags: ['products'], revalidate: 60 },
)

export const getProductBySlug = unstable_cache(
  async (slug: string): Promise<Product | null> => {
    const rows = await query<Row>('SELECT * FROM catalog_products WHERE slug = $1', [slug])
    return rows[0] ? toProduct(rows[0]) : null
  },
  ['catalog-product-by-slug'],
  { tags: ['products'], revalidate: 30 },
)

export async function getAllProductSlugs(): Promise<string[]> {
  const rows = await query<{ slug: string }>('SELECT slug FROM catalog_products')
  return rows.map((r) => r.slug)
}

/** Every drop with its visible pieces (wire-held pieces excluded — Boundary 2). */
export const getDropsWithPieces = unstable_cache(
  async (): Promise<Drop[]> => {
    const [drops, pieces] = await Promise.all([
      query<{ id: string; number: number; title: string; slug: string; opens_at: Date; summary: string | null; cover_url: string | null; hero_url: string | null; format: SaleFormat }>(
        'SELECT id, number, title, slug, opens_at, summary, cover_url, hero_url, format FROM drops ORDER BY opens_at DESC',
      ),
      query<Row>(
        `SELECT * FROM catalog_products
         WHERE drop_id IS NOT NULL AND shop_status NOT IN ('reserved', 'admin_hold')
         ORDER BY lot_number NULLS LAST, sort_order, price DESC`,
      ),
    ])
    return drops.map((d) => ({
      _id:      d.id,
      number:   d.number,
      title:    d.title,
      slug:     { current: d.slug },
      opensAt:  new Date(d.opens_at).toISOString(),
      summary:  d.summary,
      coverUrl: d.cover_url,
      heroUrl:  d.hero_url,
      format:   d.format,
      pieces:   pieces.filter((p) => p.drop_id === d.id).map(toListItem),
    }))
  },
  ['catalog-drops'],
  { tags: ['products'], revalidate: 60 },
)

/** Categories that have a picture and at least one visible piece, for the home page rail. */
export const getCategoryTiles = unstable_cache(
  async (): Promise<{ slug: string; title: string; imageUrl: string; count: number }[]> => {
    const rows = await query<{ slug: string; title: string; image_url: string; n: number }>(
      `SELECT c.slug, c.title, c.image_url, COUNT(p.id)::int AS n
         FROM categories c
         JOIN catalog_products p ON p.category_slug = c.slug
        WHERE c.image_url IS NOT NULL AND c.image_url <> ''
          AND p.shop_status NOT IN ('reserved', 'admin_hold')
        GROUP BY c.slug, c.title, c.image_url
        ORDER BY c.title`,
    )
    return rows.map((r) => ({ slug: r.slug, title: r.title, imageUrl: r.image_url, count: r.n }))
  },
  ['catalog-category-tiles'],
  { tags: ['products'], revalidate: 60 },
)

// ── Checkout / fulfilment (uncached) ──────────────────────────────────────────

/** Published piece by id, read fresh — for decisions that take money. */
export async function getPieceForCheckout(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const rows = await query<Row>('SELECT * FROM catalog_products WHERE id = $1', [id])
  const r = rows[0]
  if (!r) return null
  return { _id: r.id, title: r.title, slug: r.slug, price: r.price, status: r.shop_status, dropDate: iso(r.drop_date) }
}

/** Title + slug for any piece (published or not) — for orders, emails, admin. */
export async function getPieceInfo(id: string): Promise<{ title: string; slug: string } | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const rows = await query<{ title: string; slug: string }>('SELECT title, slug FROM products WHERE id = $1', [id])
  return rows[0] ?? null
}

export type StoredStatus = 'available' | 'reserved' | 'admin_hold' | 'sold'

/** Sets the system status of a piece (checkout, webhook, release). */
export async function setPieceStatus(id: string, status: StoredStatus) {
  await query('UPDATE products SET status = $2 WHERE id = $1', [id, status])
}
