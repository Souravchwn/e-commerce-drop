import { createHash, randomBytes } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { query, isUniqueViolation } from './db'
import { hashPassword, verifyPassword } from './password'
import { listCustomerOrders, type Order } from './orders'

/**
 * Customer accounts: email + password in Postgres, scrypt-hashed.
 *
 * Session = a random 32-byte token in an httpOnly cookie; only its SHA-256 is
 * stored (customer_sessions), so a database leak can't be replayed as logins.
 * A second, readable cookie (`gx_signed_in`) only tells the header to show
 * "Account" instead of "Log in"; it carries no authority.
 */

export const TOKEN_COOKIE   = 'gx_token'
export const SIGNED_IN_FLAG = 'gx_signed_in'
const SESSION_DAYS = 30
const MAX_AGE = 60 * 60 * 24 * SESSION_DAYS

export type Customer = {
  id:         string
  email:      string
  first_name: string | null
  last_name:  string | null
}

export class AuthError extends Error {
  constructor(message: string, public code: 'exists' | 'invalid' | 'throttled' = 'invalid') {
    super(message)
  }
}

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex')

function requestIp(): string | null {
  const h = headers()
  const fwd = h.get('x-forwarded-for')
  return (fwd ? fwd.split(',')[0].trim() : h.get('x-real-ip')) || null
}

async function createSession(customerId: string): Promise<string> {
  const token = randomBytes(32).toString('base64url')
  await query(
    `INSERT INTO customer_sessions (token_hash, customer_id, expires_at)
     VALUES ($1, $2, now() + make_interval(days => $3))`,
    [sha256(token), customerId, SESSION_DAYS],
  )
  return token
}

export async function registerCustomer(input: {
  email: string; password: string; firstName?: string; lastName?: string
}): Promise<string> {
  const hash = await hashPassword(input.password)
  try {
    const [row] = await query<{ id: string }>(
      `INSERT INTO customers (email, password_hash, first_name, last_name)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [input.email, hash, input.firstName || null, input.lastName || null],
    )
    return await createSession(row.id)
  } catch (err) {
    if (isUniqueViolation(err)) throw new AuthError('An account with this email already exists', 'exists')
    throw err
  }
}

const MAX_FAILS_PER_EMAIL = 5   // per 15 minutes
const MAX_FAILS_PER_IP    = 20

// A real-shaped hash so unknown emails cost the same time as wrong passwords.
const DUMMY_HASH =
  'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$' + Buffer.alloc(64).toString('base64')

export async function loginCustomer(email: string, password: string): Promise<string> {
  const ip = requestIp()
  const [recent] = await query<{ by_email: string; by_ip: string }>(
    `SELECT
       COUNT(*) FILTER (WHERE lower(email) = lower($1)) AS by_email,
       COUNT(*) FILTER (WHERE $2::text IS NOT NULL AND ip = $2::text) AS by_ip
     FROM auth_attempts
     WHERE scope = 'customer' AND success = false AND created_at > now() - interval '15 minutes'`,
    [email, ip],
  )
  if (Number(recent?.by_email ?? 0) >= MAX_FAILS_PER_EMAIL || Number(recent?.by_ip ?? 0) >= MAX_FAILS_PER_IP) {
    throw new AuthError('Too many attempts. Try again in a few minutes.', 'throttled')
  }

  const [row] = await query<{ id: string; password_hash: string }>(
    'SELECT id, password_hash FROM customers WHERE lower(email) = lower($1)', [email],
  )
  const ok = await verifyPassword(password, row?.password_hash ?? DUMMY_HASH)
  await query(
    'INSERT INTO auth_attempts (scope, email, ip, success) VALUES ($1, $2, $3, $4)',
    ['customer', email, ip, !!row && ok],
  )
  if (!row || !ok) throw new AuthError('Wrong email or password')
  return createSession(row.id)
}

export function setSession(token: string) {
  const jar    = cookies()
  const secure = process.env.NODE_ENV === 'production'
  jar.set(TOKEN_COOKIE, token, { httpOnly: true, sameSite: 'lax', secure, maxAge: MAX_AGE, path: '/' })
  jar.set(SIGNED_IN_FLAG, '1', { httpOnly: false, sameSite: 'lax', secure, maxAge: MAX_AGE, path: '/' })
}

export async function clearSession() {
  const jar   = cookies()
  const token = jar.get(TOKEN_COOKIE)?.value
  if (token) await query('DELETE FROM customer_sessions WHERE token_hash = $1', [sha256(token)]).catch(() => {})
  jar.delete(TOKEN_COOKIE)
  jar.delete(SIGNED_IN_FLAG)
}

/** The signed-in customer, or null (no cookie, expired or revoked session, DB down). */
export async function getCustomer(): Promise<Customer | null> {
  const token = cookies().get(TOKEN_COOKIE)?.value
  if (!token) return null
  try {
    const [row] = await query<Customer>(
      `SELECT c.id, c.email, c.first_name, c.last_name
         FROM customer_sessions s JOIN customers c ON c.id = s.customer_id
        WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [sha256(token)],
    )
    return row ?? null
  } catch {
    return null
  }
}

export async function getCustomerOrders(customerId: string): Promise<Order[]> {
  return listCustomerOrders(customerId).catch(() => [])
}
