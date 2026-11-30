import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http'
import { storefrontAdminFetch } from '../../../../lib/storefront'

// GET /admin/gallery/reservations — wire reservation list for the Gallery page
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    const upstream = await storefrontAdminFetch('/api/admin/reservations')
    const text = await upstream.text()
    let body: unknown
    try { body = JSON.parse(text) } catch { body = { error: text || upstream.statusText } }
    res.status(upstream.status).json(body)
  } catch (err) {
    res.status(502).json({ error: (err as Error).message })
  }
}
