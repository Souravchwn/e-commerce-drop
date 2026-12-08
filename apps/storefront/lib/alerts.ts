import { query } from './db'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function isEmail(v: string) {
  return v.length <= 254 && EMAIL_RE.test(v)
}

/** Adds (or re-activates) a drop-alert subscriber. Idempotent per address. */
export async function subscribeToAlerts(email: string, source: 'alerts_page' | 'signup' | 'drop_page') {
  await query(
    `INSERT INTO drop_alert_subscribers (email, source)
     VALUES ($1, $2)
     ON CONFLICT ((lower(email))) DO UPDATE SET unsubscribed_at = NULL`,
    [email.trim(), source],
  )
}

export async function isSubscribed(email: string): Promise<boolean> {
  const rows = await query<{ n: number }>(
    `SELECT 1 AS n FROM drop_alert_subscribers WHERE lower(email) = lower($1) AND unsubscribed_at IS NULL`,
    [email],
  )
  return rows.length > 0
}

export async function unsubscribeFromAlerts(email: string) {
  await query(
    `UPDATE drop_alert_subscribers SET unsubscribed_at = now() WHERE lower(email) = lower($1)`,
    [email],
  )
}
