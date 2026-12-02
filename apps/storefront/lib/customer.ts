import { cookies } from 'next/headers'

/**
 * Customer accounts on Medusa v2's built-in email + password auth.
 *
 * Plain fetch per request, on purpose: the shared Medusa JS SDK instance keeps
 * its auth token in memory, which on a server would leak one shopper's session
 * into another's request.
 *
 * Session = the customer JWT in an httpOnly cookie. A second, readable cookie
 * (`gx_signed_in`) only tells the client header to show "Account" instead of
 * "Log in"; it carries no authority.
 */

const BASE = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL!
const PK   = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? ''

export const TOKEN_COOKIE  = 'gx_token'
export const SIGNED_IN_FLAG = 'gx_signed_in'
const MAX_AGE = 60 * 60 * 24 // Medusa's default JWT lifetime is 24h

export type Customer = {
  id:          string
  email:       string
  first_name:  string | null
  last_name:   string | null
  created_at?: string
}

export class AuthError extends Error {}

async function medusaFetch<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const { token, headers, ...rest } = init
  const res = await fetch(`${BASE}${path}`, {
    ...rest,
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      'x-publishable-api-key': PK,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = (body as { message?: string }).message ?? `Medusa ${res.status}`
    throw Object.assign(new AuthError(msg), { status: res.status })
  }
  return body as T
}

/** Registers an email/password identity and creates the customer. Returns a session token. */
export async function registerCustomer(input: { email: string; password: string; firstName?: string; lastName?: string }) {
  const { token: regToken } = await medusaFetch<{ token: string }>('/auth/customer/emailpass/register', {
    method: 'POST',
    body:   JSON.stringify({ email: input.email, password: input.password }),
  })
  await medusaFetch('/store/customers', {
    method: 'POST',
    token:  regToken,
    body:   JSON.stringify({
      email:      input.email,
      first_name: input.firstName || undefined,
      last_name:  input.lastName || undefined,
    }),
  })
  // The registration token can't act as the customer; log in for a session token.
  return loginCustomer(input.email, input.password)
}

export async function loginCustomer(email: string, password: string): Promise<string> {
  const res = await medusaFetch<{ token?: string; location?: string }>('/auth/customer/emailpass', {
    method: 'POST',
    body:   JSON.stringify({ email, password }),
  })
  if (!res.token) throw new AuthError('Login failed')
  return res.token
}

export function setSession(token: string) {
  const jar    = cookies()
  const secure = process.env.NODE_ENV === 'production'
  jar.set(TOKEN_COOKIE, token, { httpOnly: true, sameSite: 'lax', secure, maxAge: MAX_AGE, path: '/' })
  jar.set(SIGNED_IN_FLAG, '1', { httpOnly: false, sameSite: 'lax', secure, maxAge: MAX_AGE, path: '/' })
}

export function clearSession() {
  const jar = cookies()
  jar.delete(TOKEN_COOKIE)
  jar.delete(SIGNED_IN_FLAG)
}

/** The signed-in customer, or null (no cookie, expired token, Medusa down). */
export async function getCustomer(): Promise<Customer | null> {
  const token = cookies().get(TOKEN_COOKIE)?.value
  if (!token) return null
  try {
    const { customer } = await medusaFetch<{ customer: Customer }>('/store/customers/me', { token })
    return customer
  } catch {
    return null
  }
}

export type CustomerOrder = {
  id:           string
  display_id:   number
  created_at:   string
  total:        number
  currency_code: string
  items?:       { title: string; product_title?: string | null; thumbnail?: string | null }[]
}

export async function getCustomerOrders(): Promise<CustomerOrder[]> {
  const token = cookies().get(TOKEN_COOKIE)?.value
  if (!token) return []
  try {
    const { orders } = await medusaFetch<{ orders: CustomerOrder[] }>(
      '/store/orders?order=-created_at&limit=20&fields=id,display_id,created_at,total,currency_code,*items',
      { token },
    )
    return orders ?? []
  } catch {
    return []
  }
}

/** Attaches the visitor's open cart to the signed-in customer so the order lands in their account. */
export async function transferCartToCustomer(token: string) {
  const cartId = cookies().get('medusa_cart_id')?.value
  if (!cartId) return
  try {
    await medusaFetch(`/store/carts/${cartId}/customer`, { method: 'POST', token })
  } catch (err) {
    console.warn('[auth] cart transfer failed (non-fatal):', (err as Error).message)
  }
}
