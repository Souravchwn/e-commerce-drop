import { createClient } from '@sanity/client'
import imageUrlBuilder from '@sanity/image-url'
import type { SanityImageAsset } from '../types'

export const sanityClient = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset:   process.env.NEXT_PUBLIC_SANITY_DATASET ?? 'production',
  apiVersion: '2024-01-01',
  useCdn:    true,
  // Write token used server-side only for Mutations API callbacks
  token: typeof window === 'undefined' ? process.env.SANITY_API_TOKEN : undefined,
})

// Uncached, published-only reads for decisions that must not be stale
// (availability checks before taking money, webhook fulfilment).
export const sanityFresh = sanityClient.withConfig({ useCdn: false, perspective: 'published' })

const builder = imageUrlBuilder(sanityClient)

export function urlFor(source: SanityImageAsset) {
  return builder.image(source)
}

// ── GROQ Queries ──────────────────────────────────────────────────────────────

export const ALL_PRODUCTS_QUERY = `
  *[_type == "product" && !(_id in path("drafts.**"))] | order(dropDate desc) {
    _id,
    title,
    "slug": { "current": slug.current },
    price,
    "images": images[0..0],
    dropDate,
    status,
    "caption": pt::text(description[0])
  }
`

export const PRODUCT_BY_SLUG_QUERY = `
  *[_type == "product" && slug.current == $slug && !(_id in path("drafts.**"))][0] {
    _id,
    title,
    "slug": { "current": slug.current },
    price,
    description,
    images,
    dropDate,
    medusaProductId,
    status,
    weightGrams,
    dimensions,
    hsCode,
    countryOfOrigin
  }
`

// Every drop with its visible pieces. Wire-held pieces (reserved / admin_hold)
// are excluded here, the same way the product grid hides them (Boundary 2).
export const ALL_DROPS_QUERY = `
  *[_type == "drop" && !(_id in path("drafts.**"))] | order(opensAt desc) {
    _id,
    number,
    title,
    "slug": { "current": slug.current },
    opensAt,
    summary,
    cover,
    "pieces": *[_type == "product" && !(_id in path("drafts.**")) && drop._ref == ^._id
                && !(status in ["reserved", "admin_hold"])] | order(price desc) {
      _id,
      title,
      "slug": { "current": slug.current },
      price,
      "images": images[0..0],
      dropDate,
      status,
      "caption": pt::text(description[0])
    }
  }
`

export const ALL_PRODUCT_SLUGS_QUERY = `
  *[_type == "product" && !(_id in path("drafts.**"))] { "slug": slug.current }
`

// Excludes wire-held pieces (reserved / admin_hold) — hidden from the storefront.
export const ALL_PRODUCTS_FOR_PREVIEWS_QUERY = `
  *[_type == "product" && !(_id in path("drafts.**")) && !(status in ["reserved", "admin_hold"])] | order(dropDate desc) {
    _id,
    title,
    "slug": { "current": slug.current },
    price,
    "images": images[0..0],
    dropDate,
    status
  }
`

/** Published Sanity product linked to a Medusa product, read without CDN. */
export async function getSanityProductByMedusaId(medusaProductId: string) {
  return sanityFresh.fetch<{ _id: string; title: string; status: string; dropDate: string | null } | null>(
    `*[_type == "product" && medusaProductId == $id && !(_id in path("drafts.**"))][0]{ _id, title, status, dropDate }`,
    { id: medusaProductId },
  )
}

/** Sets the Sanity status of the product linked to a Medusa product. Returns false if none is linked. */
export async function setStatusByMedusaId(medusaProductId: string, status: string): Promise<boolean> {
  const sp = await getSanityProductByMedusaId(medusaProductId)
  if (!sp) return false
  await updateProductStatus(sp._id, status)
  return true
}

// ── Mutations (server-side only) ──────────────────────────────────────────────

/** Writes the Medusa product ID back to Sanity after sync. */
export async function patchMedusaProductId(
  sanityId: string,
  medusaProductId: string,
): Promise<void> {
  await sanityClient
    .patch(sanityId)
    .set({ medusaProductId })
    .commit()
}

/** Updates product status in Sanity (called from webhook handler). */
export async function updateProductStatus(
  sanityId: string,
  status: string,
): Promise<void> {
  await sanityClient
    .patch(sanityId)
    .set({ status })
    .commit()
}
