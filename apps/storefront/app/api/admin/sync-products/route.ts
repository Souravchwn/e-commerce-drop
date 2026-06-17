import { NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { medusaAdminFetch } from '../../../../lib/medusa-admin'
import { supabase } from '../../../../lib/db'

export const runtime = 'nodejs'
export const maxDuration = 60

interface SanityProductRow {
  _id:              string
  title:            string
  price:            number
  status:           string
  medusaProductId?: string
}

// Sanity status → Medusa visibility. Anything not 'live' stays hidden.
function toMedusaStatus(sanityStatus: string): 'published' | 'draft' {
  return sanityStatus === 'live' ? 'published' : 'draft'
}

// One-button Sanity → Medusa catalog sync for the owner dashboard.
// Creates Medusa products for new Sanity pieces (linked back via medusaProductId)
// and pushes title/price/visibility updates for already-linked ones.
export async function POST(req: Request): Promise<Response> {
  const auth = req.headers.get('Authorization')
  if (!auth || auth !== `Bearer ${process.env.ADMIN_API_SECRET}`) {
    return new Response('Forbidden', { status: 403 })
  }

  const created:  string[] = []
  const updated:  string[] = []
  const warnings: string[] = []

  try {
    const { sanityClient, patchMedusaProductId } = await import('../../../../lib/sanity')

    const products = await sanityClient.fetch<SanityProductRow[]>(
      `*[_type == "product" && !(_id in path("drafts.**")) && slug.current != "upcoming"]{
        _id, title, price, status, medusaProductId
      }`,
    )

    const channelRes = await medusaAdminFetch('/admin/sales-channels?limit=1')
    const salesChannelId: string | undefined =
      (await channelRes.json()).sales_channels?.[0]?.id
    if (!salesChannelId) {
      return NextResponse.json({ error: 'No Medusa sales channel found' }, { status: 500 })
    }

    // Items with an active reservation must never be re-published from here —
    // releasing a hold goes through /api/admin/release-item only (Boundary 2).
    const { data: activeRows } = await supabase
      .from('product_reservations')
      .select('product_id')
      .in('status', ['reserved', 'admin_hold', 'completed'])
    const reservedProductIds = new Set((activeRows ?? []).map((r) => r.product_id))

    for (const sp of products) {
      const priceCents = Math.round((sp.price ?? 0) * 100)
      let status = toMedusaStatus(sp.status)

      if (status === 'published' && sp.medusaProductId && reservedProductIds.has(sp.medusaProductId)) {
        status = 'draft'
        warnings.push(
          `"${sp.title}" has an active reservation/sale — kept hidden. Use the Release button instead.`,
        )
      }

      if (!sp.medusaProductId) {
        // New piece → create in Medusa, link back to Sanity
        const res = await medusaAdminFetch('/admin/products', {
          method: 'POST',
          body: JSON.stringify({
            title:          sp.title,
            status,
            sales_channels: [{ id: salesChannelId }],
            options:        [{ title: 'Title', values: ['Default'] }],
            variants: [{
              title:   'Default',
              options: { Title: 'Default' },
              // 1-of-1 enforcement is via product status, not stock levels
              manage_inventory: false,
              prices: [{ currency_code: 'usd', amount: priceCents }],
            }],
          }),
        })
        if (!res.ok) {
          warnings.push(`Could not create "${sp.title}" in Medusa (${res.status})`)
          continue
        }
        const { product } = await res.json()
        await patchMedusaProductId(sp._id, product.id)
        created.push(sp.title)
        continue
      }

      // Already linked → push title/status, then price
      const upRes = await medusaAdminFetch(`/admin/products/${sp.medusaProductId}`, {
        method: 'POST',
        body: JSON.stringify({ title: sp.title, status }),
      })
      if (!upRes.ok) {
        warnings.push(`Could not update "${sp.title}" (${upRes.status})`)
        continue
      }

      const varRes = await medusaAdminFetch(
        `/admin/products/${sp.medusaProductId}?fields=id,*variants`,
      )
      if (varRes.ok) {
        const variantId = (await varRes.json()).product?.variants?.[0]?.id
        if (variantId) {
          await medusaAdminFetch(
            `/admin/products/${sp.medusaProductId}/variants/${variantId}`,
            {
              method: 'POST',
              body: JSON.stringify({ prices: [{ currency_code: 'usd', amount: priceCents }] }),
            },
          ).catch(() => warnings.push(`Price update failed for "${sp.title}"`))
        }
      }
      updated.push(sp.title)
    }

    revalidateTag('products')

    return NextResponse.json({ created, updated, warnings, total: products.length })
  } catch (err) {
    console.error('[admin/sync-products]', err)
    return NextResponse.json({ error: 'Sync failed — check server logs' }, { status: 500 })
  }
}
