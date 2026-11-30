import { NextResponse }  from 'next/server'
import { revalidateTag } from 'next/cache'
import { secretMatches } from '../../../../lib/auth'
import { fetchCatalogItem, loadSyncContext, syncOne, type SyncResult } from '../../../../lib/catalog-sync'

export const runtime = 'nodejs'

// Sanity fires this webhook when a product is published or updated.
// The body is used only to learn WHICH document changed — the product itself is
// re-read from Sanity (published perspective) and synced with the same logic as
// the admin "Sync" button, so title, price and visibility all stay in step.
export async function POST(req: Request): Promise<Response> {
  if (!secretMatches(req.headers.get('x-sanity-webhook-secret'), process.env.SANITY_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: { _id?: string; _type?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  if (body._type !== 'product' || typeof body._id !== 'string') {
    return NextResponse.json({ skipped: true })
  }

  try {
    const sp = await fetchCatalogItem(body._id)
    if (!sp || !sp.title || sp.price == null) {
      revalidateTag('products')
      return NextResponse.json({ skipped: true, reason: 'not published or incomplete' })
    }
    const out: SyncResult = { created: [], updated: [], warnings: [] }
    await syncOne(sp, await loadSyncContext(), out)
    revalidateTag('products')
    return NextResponse.json({ synced: true, ...out })
  } catch (err) {
    console.error('[sanity-webhook] sync failed:', err)
    // 500 → Sanity retries the delivery
    return NextResponse.json({ error: 'Sync failed' }, { status: 500 })
  }
}
