import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { query } from './db'
import { secretMatches } from './auth'

/**
 * Owner sign-in for /admin. One password, set in the ADMIN_PASSWORD env var.
 * Session cookie = `<expiry>.<HMAC>` signed with a key derived from that password,
 * so changing the password signs everyone out. Fails closed if the password is
 * unset or shorter than 12 characters.
 */

const COOKIE = 'gx_admin'
const SESSION_HOURS = 12
const MAX_FAILS = 5 // per 15 minutes, per IP

function secret(): string | null {
  const pw = process.env.ADMIN_PASSWORD
  return pw && pw.length >= 12 ? pw : null
}

const sign = (exp: string, key: string) =>
  createHmac('sha256', `gx-admin:${key}`).update(exp).digest('base64url')

export function isAdmin(): boolean {
  const key = secret()
  const raw = cookies().get(COOKIE)?.value
  if (!key || !raw) return false
  const [exp, sig] = raw.split('.')
  if (!exp || !sig || Number(exp) < Date.now()) return false
  const a = Buffer.from(sig)
  const b = Buffer.from(sign(exp, key))
  return a.length === b.length && timingSafeEqual(a, b)
}

/** Call at the top of every admin page and server action. */
export function requireAdmin() {
  if (!isAdmin()) redirect('/admin/login')
}

function requestIp(): string | null {
  const h = headers()
  const fwd = h.get('x-forwarded-for')
  return (fwd ? fwd.split(',')[0].trim() : h.get('x-real-ip')) || null
}

export type LoginResult = 'ok' | 'bad' | 'throttled' | 'unconfigured'

export async function adminLogin(password: string): Promise<LoginResult> {
  const key = secret()
  if (!key) return 'unconfigured'
  const ip = requestIp()

  const [r] = await query<{ n: string }>(
    `SELECT COUNT(*) AS n FROM auth_attempts
      WHERE scope = 'admin' AND success = false AND ip IS NOT DISTINCT FROM $1::text
        AND created_at > now() - interval '15 minutes'`,
    [ip],
  )
  if (Number(r?.n ?? 0) >= MAX_FAILS) return 'throttled'

  const ok = secretMatches(password, key)
  await query('INSERT INTO auth_attempts (scope, email, ip, success) VALUES ($1, NULL, $2, $3)', ['admin', ip, ok])
  if (!ok) return 'bad'

  const exp = String(Date.now() + SESSION_HOURS * 3600_000)
  cookies().set(COOKIE, `${exp}.${sign(exp, key)}`, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_HOURS * 3600,
    path: '/admin',
  })
  return 'ok'
}

export function adminLogout() {
  cookies().delete({ name: COOKIE, path: '/admin' })
}
