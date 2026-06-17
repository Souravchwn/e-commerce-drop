import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http'
import { storefrontAdminFetch } from '../../../../../../lib/storefront'

// POST /admin/gallery/reservations/:id/release — returns an admin_hold item to
// the storefront. Proxies to the storefront's release endpoint, which enforces
// the only-admin_hold-can-be-released guard (Boundary 2).
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    const upstream = await storefrontAdminFetch('/api/admin/release-item', {
      method: 'POST',
      body: JSON.stringify({ reservationId: req.params.id }),
    })
    res.status(upstream.status).json(await upstream.json())
  } catch (err) {
    res.status(502).json({ error: (err as Error).message })
  }
}
