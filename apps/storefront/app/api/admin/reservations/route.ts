import { NextResponse } from 'next/server'
import { listReservations } from '../../../../lib/db'
import { hasBearer } from '../../../../lib/auth'
import type { ProductReservation } from '../../../../types'

export const runtime = 'nodejs'

// Lists wire reservations for the owner dashboard (Medusa Admin "Gallery" page
// proxies here). Read-only; releasing still goes through /api/admin/release-item.
export async function GET(req: Request): Promise<Response> {
  if (!hasBearer(req, 'ADMIN_API_SECRET')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  let reservations: ProductReservation[]
  try {
    reservations = await listReservations(100)
  } catch (err) {
    console.error('[admin/reservations]', err)
    return NextResponse.json({ error: 'Database error' }, { status: 500 })
  }

  // Enrich with piece titles so the owner sees names, not Medusa IDs
  const titleByProductId = new Map<string, string>()
  const productIds = [...new Set(reservations.map((r) => r.product_id))]
  if (productIds.length > 0) {
    try {
      const { sanityClient } = await import('../../../../lib/sanity')
      const rows = await sanityClient.fetch<{ medusaProductId: string; title: string }[]>(
        `*[_type == "product" && medusaProductId in $ids]{ medusaProductId, title }`,
        { ids: productIds },
      )
      for (const row of rows) titleByProductId.set(row.medusaProductId, row.title)
    } catch (err) {
      console.error('[admin/reservations] title lookup failed:', err)
    }
  }

  return NextResponse.json({
    reservations: reservations.map((r) => ({
      ...r,
      product_title: titleByProductId.get(r.product_id) ?? r.product_id,
    })),
  })
}
