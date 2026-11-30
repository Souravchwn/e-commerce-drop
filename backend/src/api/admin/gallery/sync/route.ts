import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http'
import { storefrontAdminFetch } from '../../../../lib/storefront'

// POST /admin/gallery/sync — pushes the Sanity catalog into Medusa
// (creates new pieces, updates title/price/visibility on linked ones)
export async function POST(_req: MedusaRequest, res: MedusaResponse) {
  try {
    const upstream = await storefrontAdminFetch('/api/admin/sync-products', {
      method: 'POST',
    })
    const text = await upstream.text()
    let body: unknown
    try { body = JSON.parse(text) } catch { body = { error: text || upstream.statusText } }
    res.status(upstream.status).json(body)
  } catch (err) {
    res.status(502).json({ error: (err as Error).message })
  }
}
