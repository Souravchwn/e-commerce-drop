import { NextResponse } from 'next/server'
import { supabase } from '../../../../lib/db'
import type { ProductReservation } from '../../../../types'

export const runtime = 'nodejs'

// Lists wire reservations for the owner dashboard (Medusa Admin "Gallery" page
// proxies here). Read-only; releasing still goes through /api/admin/release-item.
export async function GET(req: Request): Promise<Response> {
  const auth = req.headers.get('Authorization')
  if (!auth || auth !== `Bearer ${process.env.ADMIN_API_SECRET}`) {
    return new Response('Forbidden', { status: 403 })
  }

  const { data, error } = await supabase
    .from('product_reservations')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const reservations = (data ?? []) as ProductReservation[]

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
