import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { query, isUniqueViolation } from './db'
import { secretMatches } from './auth'
import { hashPassword, verifyPassword } from './password'

/**
 * Owner sign-in for /admin.
 *
 * 1. Owner accounts (admin_users): email + password, scrypt-hashed. The session is
 *    a random token in an httpOnly cookie; only its SHA-256 is stored.
 * 2. Break-glass: leave the email empty and type ADMIN_PASSWORD (12+ characters).
 *    That session is `<expiry>.<HMAC>` signed with a key derived from the password,
 *    so changing ADMIN_PASSWORD signs it out.
 *
 * 3. One-click (temporary, until passkeys): ADMIN_ONE_CLICK=true shows a button per
 *    owner account on /admin/login that signs in with no password. Anyone who opens
 *    /admin can then use it. Off unless the variable is exactly "true".
 *
 * Fails closed: no account and no ADMIN_PASSWORD means nobody gets in.
 */

const COOKIE = 'gx_admin'
const SESSION_HOURS = 12
const MAX_FAILS_PER_IP = 10     // per 15 minutes
const MAX_FAILS_PER_EMAIL = 5
export const MIN_ADMIN_PASSWORD = 12

export type AdminUser = { id: string; email: string; name: string; breakGlass: boolean }

const BREAK_GLASS: AdminUser = { id: 'env', email: '', name: 'Owner (master password)', breakGlass: true }

function envSecret(): string | null {
  const pw = process.env.ADMIN_PASSWORD
  return pw && pw.length >= MIN_ADMIN_PASSWORD ? pw : null
}

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex')
const sign = (exp: string, key: string) => createHmac('sha256', `gx-admin:${key}`).update(exp).digest('base64url')

function envSessionValid(raw: string): boolean {
  const key = envSecret()
  const [exp, sig] = raw.split('.')
  if (!key || !exp || !sig || Number(exp) < Date.now()) return false
  const a = Buffer.from(sig)
  const b = Buffer.from(sign(exp, key))
  return a.length === b.length && timingSafeEqual(a, b)
}

/** The signed-in owner for this request, or null. */
export const getAdmin = cache(async (): Promise<AdminUser | null> => {
  const raw = cookies().get(COOKIE)?.value
  if (!raw) return null
  if (raw.startsWith('u.')) {
    try {
      const [row] = await query<{ id: string; email: string; name: string }>(
        `SELECT a.id, a.email, a.name FROM admin_sessions s JOIN admin_users a ON a.id = s.admin_id
          WHERE s.token_hash = $1 AND s.expires_at > now()`,
        [sha256(raw.slice(2))],
      )
      return row ? { ...row, breakGlass: false } : null
    } catch {
      return null
    }
  }
  return envSessionValid(raw) ? BREAK_GLASS : null
})

export async function isAdmin(): Promise<boolean> {
  return (await getAdmin()) !== null
}

/** Call at the top of every admin page and server action. */
export async function requireAdmin(): Promise<AdminUser> {
  const a = await getAdmin()
  if (!a) redirect('/admin/login')
  return a
}

function requestIp(): string | null {
  const h = headers()
  const fwd = h.get('x-forwarded-for')
  return (fwd ? fwd.split(',')[0].trim() : h.get('x-real-ip')) || null
}

function setCookie(value: string) {
  cookies().set(COOKIE, value, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_HOURS * 3600,
    path: '/admin',
  })
}

/** Temporary password-free sign-in. See the note at the top. */
export const oneClickEnabled = () => process.env.ADMIN_ONE_CLICK === 'true'

async function startSession(adminId: string) {
  const token = randomBytes(32).toString('base64url')
  await query(
    `INSERT INTO admin_sessions (token_hash, admin_id, expires_at)
     VALUES ($1, $2, now() + make_interval(hours => $3))`,
    [sha256(token), adminId, SESSION_HOURS],
  )
  await query('UPDATE admin_users SET last_login_at = now() WHERE id = $1', [adminId])
  await query('DELETE FROM admin_sessions WHERE expires_at < now()').catch(() => {})
  setCookie(`u.${token}`)
}

export async function oneClickLogin(adminId: string): Promise<boolean> {
  if (!oneClickEnabled() || !/^[0-9a-f-]{36}$/i.test(adminId)) return false
  const [row] = await query<{ id: string; email: string }>('SELECT id, email FROM admin_users WHERE id = $1', [adminId])
  if (!row) return false
  await query('INSERT INTO auth_attempts (scope, email, ip, success) VALUES ($1, $2, $3, true)', ['admin-one-click', row.email, requestIp()])
  await startSession(row.id)
  return true
}

export type LoginResult = 'ok' | 'bad' | 'throttled' | 'unconfigured'

// A real-shaped hash so unknown emails cost the same time as wrong passwords.
const DUMMY_HASH = 'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$' + Buffer.alloc(64).toString('base64')

export async function adminLogin(emailRaw: string, password: string): Promise<LoginResult> {
  const email = emailRaw.trim().toLowerCase()
  const ip = requestIp()

  const [r] = await query<{ by_ip: string; by_email: string }>(
    `SELECT COUNT(*) FILTER (WHERE ip IS NOT DISTINCT FROM $1::text) AS by_ip,
            COUNT(*) FILTER (WHERE $2 <> '' AND lower(email) = $2) AS by_email
       FROM auth_attempts
      WHERE scope = 'admin' AND success = false AND created_at > now() - interval '15 minutes'`,
    [ip, email],
  )
  if (Number(r?.by_ip ?? 0) >= MAX_FAILS_PER_IP || Number(r?.by_email ?? 0) >= MAX_FAILS_PER_EMAIL) return 'throttled'

  const record = (ok: boolean) =>
    query('INSERT INTO auth_attempts (scope, email, ip, success) VALUES ($1, $2, $3, $4)', ['admin', email || null, ip, ok])

  if (!email) {
    const key = envSecret()
    if (!key) return 'unconfigured'
    const ok = secretMatches(password, key, MIN_ADMIN_PASSWORD)
    await record(ok)
    if (!ok) return 'bad'
    const exp = String(Date.now() + SESSION_HOURS * 3600_000)
    setCookie(`${exp}.${sign(exp, key)}`)
    return 'ok'
  }

  const [row] = await query<{ id: string; password_hash: string }>(
    'SELECT id, password_hash FROM admin_users WHERE lower(email) = $1', [email],
  )
  const ok = await verifyPassword(password, row?.password_hash ?? DUMMY_HASH)
  await record(!!row && ok)
  if (!row || !ok) return 'bad'

  await startSession(row.id)
  return 'ok'
}

export async function adminLogout() {
  const raw = cookies().get(COOKIE)?.value
  if (raw?.startsWith('u.')) {
    await query('DELETE FROM admin_sessions WHERE token_hash = $1', [sha256(raw.slice(2))]).catch(() => {})
  }
  cookies().delete({ name: COOKIE, path: '/admin' })
}

// ── Owner accounts ──────────────────────────────────────────────────────────

export interface AdminAccount { id: string; email: string; name: string; last_login_at: Date | null; created_at: Date }

export const listAdminAccounts = () =>
  query<AdminAccount>('SELECT id, email, name, last_login_at, created_at FROM admin_users ORDER BY created_at')

export async function createAdminAccount(input: { email: string; name: string; password: string }): Promise<string | null> {
  const email = input.email.trim().toLowerCase()
  const name = input.name.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.'
  if (!name || name.length > 80) return 'Enter a name (up to 80 characters).'
  if (input.password.length < MIN_ADMIN_PASSWORD) return `The password needs at least ${MIN_ADMIN_PASSWORD} characters.`
  try {
    await query('INSERT INTO admin_users (email, name, password_hash) VALUES ($1, $2, $3)',
      [email, name, await hashPassword(input.password)])
    return null
  } catch (err) {
    if (isUniqueViolation(err)) return 'Someone already has a login with that email.'
    throw err
  }
}

/** Removes a login and signs it out everywhere. Never the last one, never yourself. */
export async function removeAdminAccount(id: string, by: AdminUser): Promise<string | null> {
  if (id === by.id) return 'You can’t remove your own login.'
  const [{ n }] = await query<{ n: string }>('SELECT COUNT(*) AS n FROM admin_users')
  if (Number(n) <= 1 && !envSecret()) return 'This is the only login. Add another one first.'
  await query('DELETE FROM admin_users WHERE id = $1', [id])
  return null
}

export async function changeAdminPassword(by: AdminUser, current: string, next: string): Promise<string | null> {
  if (by.breakGlass) return 'The master password is changed in Vercel (ADMIN_PASSWORD), not here.'
  if (next.length < MIN_ADMIN_PASSWORD) return `The new password needs at least ${MIN_ADMIN_PASSWORD} characters.`
  const [row] = await query<{ password_hash: string }>('SELECT password_hash FROM admin_users WHERE id = $1', [by.id])
  if (!row || !(await verifyPassword(current, row.password_hash))) return 'Your current password is not right.'
  await query('UPDATE admin_users SET password_hash = $2 WHERE id = $1', [by.id, await hashPassword(next)])
  // Sign out other devices; keep this one.
  const raw = cookies().get(COOKIE)?.value ?? ''
  await query('DELETE FROM admin_sessions WHERE admin_id = $1 AND token_hash <> $2', [by.id, sha256(raw.slice(2))])
  return null
}
