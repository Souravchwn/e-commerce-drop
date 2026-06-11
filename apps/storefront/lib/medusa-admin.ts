// Server-only Medusa Admin API client.
// Authenticates as a dedicated service user via JWT (the supported server-to-server
// auth for Medusa v2 admin routes) and caches the token until shortly before expiry.
// Never import this from client components.

const TOKEN_TTL_MS = 50 * 60 * 1000 // JWT default expiry is 1h; refresh at 50min

let cachedToken: string | null = null
let tokenFetchedAt = 0

function baseUrl(): string {
  const url = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
  if (!url) throw new Error('NEXT_PUBLIC_MEDUSA_BACKEND_URL is not set')
  return url
}

async function login(): Promise<string> {
  const email = process.env.MEDUSA_SERVICE_EMAIL
  const password = process.env.MEDUSA_SERVICE_PASSWORD
  if (!email || !password) {
    throw new Error('MEDUSA_SERVICE_EMAIL / MEDUSA_SERVICE_PASSWORD not set')
  }
  const res = await fetch(`${baseUrl()}/auth/user/emailpass`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!res.ok) {
    throw new Error(`Medusa service login failed (${res.status})`)
  }
  const { token } = await res.json()
  cachedToken = token
  tokenFetchedAt = Date.now()
  return token
}

async function getToken(): Promise<string> {
  if (cachedToken && Date.now() - tokenFetchedAt < TOKEN_TTL_MS) return cachedToken
  return login()
}

/**
 * Authenticated fetch against the Medusa Admin API.
 * Retries once with a fresh token on 401 (handles token revocation/restart).
 */
export async function medusaAdminFetch(
  path: string,
  init: Omit<RequestInit, 'headers'> & { headers?: Record<string, string> } = {},
): Promise<Response> {
  const doFetch = async (token: string) =>
    fetch(`${baseUrl()}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init.headers,
        Authorization: `Bearer ${token}`,
      },
    })

  let res = await doFetch(await getToken())
  if (res.status === 401) {
    cachedToken = null
    res = await doFetch(await login())
  }
  return res
}

/** Sets a Medusa product's status. 'draft' hides it from the storefront. */
export async function setProductStatus(
  productId: string,
  status: 'draft' | 'published',
): Promise<boolean> {
  const res = await medusaAdminFetch(`/admin/products/${productId}`, {
    method: 'POST',
    body: JSON.stringify({ status }),
  })
  if (!res.ok) {
    console.error(`[medusa-admin] set status=${status} on ${productId} failed (${res.status})`)
  }
  return res.ok
}

/** Zeros all inventory levels for every variant of a product (1-of-1 sold out). */
export async function zeroProductInventory(productId: string): Promise<void> {
  const res = await medusaAdminFetch(
    `/admin/products/${productId}?fields=id,*variants.inventory_items`,
  )
  if (!res.ok) {
    console.error(`[medusa-admin] fetch variants for ${productId} failed (${res.status})`)
    return
  }
  const { product } = await res.json()
  const inventoryItemIds: string[] = (product?.variants ?? [])
    .flatMap((v: { inventory_items?: { inventory_item_id: string }[] }) =>
      (v.inventory_items ?? []).map((ii) => ii.inventory_item_id))

  for (const itemId of inventoryItemIds) {
    const levelsRes = await medusaAdminFetch(`/admin/inventory-items/${itemId}/location-levels`)
    if (!levelsRes.ok) continue
    const { inventory_levels } = await levelsRes.json()
    for (const level of inventory_levels ?? []) {
      await medusaAdminFetch(
        `/admin/inventory-items/${itemId}/location-levels/${level.location_id}`,
        { method: 'POST', body: JSON.stringify({ stocked_quantity: 0 }) },
      ).catch((err) => console.error('[medusa-admin] zero inventory failed:', err))
    }
  }
}
