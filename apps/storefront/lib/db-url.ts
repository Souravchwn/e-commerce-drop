// Connection settings shared by lib/db.ts and the backup cron. No `pg` import, so it is cheap to load.
//
// Works with local Docker Postgres and with Neon (including Vercel's Neon integration, which sets
// DATABASE_URL and POSTGRES_URL to the pooled string). Neon strings end in
// `?sslmode=require&channel_binding=require`; both are removed here because `pg` would let the
// string override the `ssl` option below, and `channel_binding` is not needed.

export function databaseUrl(): string | null {
  const raw = process.env.DATABASE_URL || process.env.POSTGRES_URL
  if (!raw) return null
  try {
    const u = new URL(raw)
    u.searchParams.delete('sslmode')
    u.searchParams.delete('channel_binding')
    return u.toString()
  } catch {
    return raw
  }
}

export function isLocalDatabase(url: string): boolean {
  return /localhost|127\.0\.0\.1|\[::1\]/.test(url)
}

/** TLS settings. Neon and other hosted databases use publicly trusted certificates, so they are verified. */
export function sslFor(url: string) {
  if (process.env.DATABASE_SSL === 'false') return false
  if (isLocalDatabase(url)) return false
  const hosted = /\.neon\.tech/.test(url)
  return { rejectUnauthorized: hosted || process.env.DATABASE_SSL_REJECT_UNAUTHORIZED === 'true' }
}
