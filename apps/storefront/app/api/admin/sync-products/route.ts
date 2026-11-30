import { NextResponse }  from 'next/server'
import { revalidateTag } from 'next/cache'
import { hasBearer } from '../../../../lib/auth'
import { fetchCatalog, loadSyncContext, syncOne, type SyncResult } from '../../../../lib/catalog-sync'

export const runtime = 'nodejs'
export const maxDuration = 60

// One-button Sanity → Medusa catalog sync for the owner dashboard.
export async function POST(req: Request): Promise<Response> {
  if (!hasBearer(req, 'ADMIN_API_SECRET')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const [products, ctx] = await Promise.all([fetchCatalog(), loadSyncContext()])
    const out: SyncResult = { created: [], updated: [], warnings: [] }
    for (const sp of products) await syncOne(sp, ctx, out)

    revalidateTag('products')
    return NextResponse.json({ ...out, total: products.length })
  } catch (err) {
    console.error('[admin/sync-products]', err)
    return NextResponse.json({ error: 'Sync failed — check server logs' }, { status: 500 })
  }
}
