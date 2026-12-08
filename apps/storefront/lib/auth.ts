import { createHash, timingSafeEqual } from 'node:crypto'

// Constant-time shared-secret checks that FAIL CLOSED: if the expected secret is
// unset or too short, nothing is authorised (previously `Bearer undefined`
// matched when the env var was missing).

const MIN_SECRET_LENGTH = 16

function safeEqual(a: string, b: string): boolean {
  // Hash both sides so lengths match and timingSafeEqual never throws.
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb)
}

export function secretMatches(
  provided: string | null | undefined,
  expected: string | undefined,
  minLength = MIN_SECRET_LENGTH,
): boolean {
  if (!expected || expected.length < minLength) {
    console.error('[auth] expected secret is unset or too short — refusing request')
    return false
  }
  if (!provided) return false
  return safeEqual(provided, expected)
}

/** Checks `Authorization: Bearer <secret>` against the named env var. */
export function hasBearer(req: Request, envVar: 'ADMIN_API_SECRET' | 'CRON_SECRET'): boolean {
  const header = req.headers.get('authorization') ?? ''
  const token  = header.startsWith('Bearer ') ? header.slice(7) : null
  return secretMatches(token, process.env[envVar])
}

export function clientIp(req: Request): string | null {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0].trim() || null
  return req.headers.get('x-real-ip')
}
