// Server-only Sanity → Medusa catalog sync, shared by the owner's "Sync" button
// (/api/admin/sync-products) and the Sanity publish webhook.

import { medusaAdminFetch } from './medusa-admin'
import { getActiveReservationProductIds } from './db'
import { patchMedusaProductId, sanityFresh } from './sanity'

export interface SanityCatalogRow {
  _id:              string
  title:            string
  price:            number
  status:           string
  medusaProductId?: string | null
}

export interface SyncContext {
  salesChannelId:     string
  reservedProductIds: Set<string>
}

export interface SyncResult {
  created:  string[]
  updated:  string[]
  warnings: string[]
}

const CATALOG_FIELDS = '_id, title, price, status, medusaProductId'
const PUBLISHED = '!(_id in path("drafts.**"))'

/** Sanity status → Medusa visibility. Anything not 'live' stays hidden. */
function toMedusaStatus(sanityStatus: string): 'published' | 'draft' {
  return sanityStatus === 'live' ? 'published' : 'draft'
}

export async function loadSyncContext(): Promise<SyncContext> {
  const channelRes = await medusaAdminFetch('/admin/sales-channels?limit=1')
  if (!channelRes.ok) throw new Error(`Medusa sales channels: ${channelRes.status}`)
  const salesChannelId: string | undefined = (await channelRes.json()).sales_channels?.[0]?.id
  if (!salesChannelId) throw new Error('No Medusa sales channel found')
  return { salesChannelId, reservedProductIds: await getActiveReservationProductIds() }
}

export async function fetchCatalog(): Promise<SanityCatalogRow[]> {
  return sanityFresh.fetch<SanityCatalogRow[]>(
    `*[_type == "product" && ${PUBLISHED} && defined(title) && defined(price)]{ ${CATALOG_FIELDS} }`,
  )
}

export async function fetchCatalogItem(sanityId: string): Promise<SanityCatalogRow | null> {
  const id = sanityId.replace(/^drafts\./, '')
  return sanityFresh.fetch<SanityCatalogRow | null>(
    `*[_type == "product" && _id == $id && ${PUBLISHED}][0]{ ${CATALOG_FIELDS} }`,
    { id },
  )
}

async function createInMedusa(sp: SanityCatalogRow, status: 'published' | 'draft', ctx: SyncContext) {
  const res = await medusaAdminFetch('/admin/products', {
    method: 'POST',
    body: JSON.stringify({
      title:          sp.title,
      status,
      sales_channels: [{ id: ctx.salesChannelId }],
      options:        [{ title: 'Title', values: ['Default'] }],
      metadata:       { sanity_id: sp._id },
      variants: [{
        title:   'Default',
        options: { Title: 'Default' },
        // 1-of-1 enforcement is via product status + reservations, not stock levels
        manage_inventory: false,
        // Medusa v2 amounts are major units (dollars)
        prices: [{ currency_code: 'usd', amount: sp.price }],
      }],
    }),
  })
  if (!res.ok) throw new Error(`create failed (${res.status}): ${(await res.text()).slice(0, 200)}`)
  const { product } = await res.json()
  await patchMedusaProductId(sp._id, product.id)
  return product.id as string
}

/** Creates or updates one Medusa product from its Sanity source. Never throws. */
export async function syncOne(sp: SanityCatalogRow, ctx: SyncContext, out: SyncResult): Promise<void> {
  try {
    let status = toMedusaStatus(sp.status)

    // Items with an active reservation/sale must never be re-published from here —
    // releasing a hold goes through /api/admin/release-item only (Boundary 2).
    if (status === 'published' && sp.medusaProductId && ctx.reservedProductIds.has(sp.medusaProductId)) {
      status = 'draft'
      out.warnings.push(`"${sp.title}" has an active reservation/sale — kept hidden. Use Release instead.`)
    }

    if (!sp.medusaProductId) {
      await createInMedusa(sp, status, ctx)
      out.created.push(sp.title)
      return
    }

    const upRes = await medusaAdminFetch(`/admin/products/${sp.medusaProductId}`, {
      method: 'POST',
      body: JSON.stringify({ title: sp.title, status }),
    })

    if (upRes.status === 404) {
      // Linked product no longer exists (Medusa DB was reset) → recreate + relink.
      await createInMedusa(sp, status, ctx)
      out.created.push(`${sp.title} (relinked)`)
      return
    }
    if (!upRes.ok) {
      out.warnings.push(`Could not update "${sp.title}" (${upRes.status})`)
      return
    }

    const varRes = await medusaAdminFetch(`/admin/products/${sp.medusaProductId}?fields=id,*variants`)
    const variantId = varRes.ok ? (await varRes.json()).product?.variants?.[0]?.id : undefined
    if (variantId) {
      const priceRes = await medusaAdminFetch(
        `/admin/products/${sp.medusaProductId}/variants/${variantId}`,
        { method: 'POST', body: JSON.stringify({ prices: [{ currency_code: 'usd', amount: sp.price }] }) },
      )
      if (!priceRes.ok) out.warnings.push(`Price update failed for "${sp.title}" (${priceRes.status})`)
    } else {
      out.warnings.push(`No variant found for "${sp.title}" — price not updated`)
    }
    out.updated.push(sp.title)
  } catch (err) {
    out.warnings.push(`"${sp.title}": ${(err as Error).message}`)
  }
}
