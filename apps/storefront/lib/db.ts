import { Pool, type PoolClient } from 'pg'
import type { ProductReservation, ReservationStatus } from '../types'
import { databaseUrl, sslFor } from './db-url'

// Server-only Postgres access (plain `pg`, works against local Docker Postgres
// and Neon alike. Set DATABASE_URL, or let Vercel's Neon integration set it).
// Never import from client components.

const ACTIVE_STATUSES: ReservationStatus[] = ['reserved', 'admin_hold', 'completed']

declare global {
  var __galleryPool: Pool | undefined
}

export function getPool(): Pool {
  if (globalThis.__galleryPool) return globalThis.__galleryPool
  const url = databaseUrl()
  if (!url) throw new Error('DATABASE_URL is not set')
  const pool = new Pool({
    connectionString: url,
    ssl: sslFor(url),
    max: 5,
    connectionTimeoutMillis: 10_000,
    // Close idle connections well before Neon suspends the compute and drops them.
    idleTimeoutMillis: 30_000,
    keepAlive: true,
  })
  // Neon (or a restart) can drop an idle connection. Without this listener that
  // 'error' event is unhandled and takes the whole server process down.
  pool.on('error', (err) => console.error('[db] idle connection dropped:', err.message))
  globalThis.__galleryPool = pool // survive Next dev hot reloads
  return pool
}

const LOST_CONNECTION_CODES = new Set([
  'ECONNRESET', 'EPIPE', 'ETIMEDOUT', 'ECONNREFUSED',
  '57P01', '57P02', '57P03', // server shut down / restarting (Neon waking up)
  '08000', '08001', '08003', '08006',
])

/** The connection died or never came up, as opposed to a problem with the SQL itself. */
export function isConnectionError(err: unknown): boolean {
  const e = err as { code?: string; message?: string } | null
  if (!e) return false
  if (e.code && LOST_CONNECTION_CODES.has(e.code)) return true
  return /connection terminated|timeout exceeded when trying to connect|server closed the connection|Client has encountered a connection error/i
    .test(e.message ?? '')
}

/** Never sent to the server, so trying again cannot apply anything twice. */
function failedBeforeSending(err: unknown): boolean {
  return /timeout exceeded when trying to connect/i.test((err as Error)?.message ?? '') ||
    (err as { code?: string })?.code === 'ECONNREFUSED'
}

export async function query<T extends object = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  try {
    const res = await getPool().query(text, params)
    return res.rows as T[]
  } catch (err) {
    // One retry on a fresh connection: a stale pooled connection after Neon
    // suspended, or a cold start that missed the first connect. Writes are only
    // retried when the statement provably never reached the server.
    const readOnly = /^\s*select\b/i.test(text)
    if (!isConnectionError(err) || !(readOnly || failedBeforeSending(err))) throw err
    console.warn('[db] retrying after connection error:', (err as Error).message)
    const res = await getPool().query(text, params)
    return res.rows as T[]
  }
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const out = await fn(client)
    await client.query('COMMIT')
    return out
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    client.release()
  }
}

export function isUniqueViolation(err: unknown): boolean {
  return (err as { code?: string })?.code === '23505'
}

// ── Reservations ──────────────────────────────────────────────────────────────

export async function insertReservation(data: {
  cart_id:         string
  product_id:      string
  stripe_pi_id:    string | null
  customer_email?: string | null
  client_ip?:      string | null
  status:          ReservationStatus
  reserved_at:     string
  expires_at:      string
}): Promise<ProductReservation> {
  const [row] = await query<ProductReservation>(
    `INSERT INTO product_reservations
       (cart_id, product_id, stripe_pi_id, customer_email, client_ip, status, reserved_at, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING *`,
    [data.cart_id, data.product_id, data.stripe_pi_id, data.customer_email ?? null,
     data.client_ip ?? null, data.status, data.reserved_at, data.expires_at],
  )
  return row
}

export async function getReservationById(id: string): Promise<ProductReservation | null> {
  const [row] = await query<ProductReservation>(
    'SELECT * FROM product_reservations WHERE id = $1', [id],
  )
  return row ?? null
}

export async function getReservationByStripePI(stripePiId: string): Promise<ProductReservation | null> {
  const [row] = await query<ProductReservation>(
    'SELECT * FROM product_reservations WHERE stripe_pi_id = $1', [stripePiId],
  )
  return row ?? null
}

/** The reservation currently blocking a product (reserved / admin_hold / completed), if any. */
export async function getActiveReservationForProduct(productId: string): Promise<ProductReservation | null> {
  const [row] = await query<ProductReservation>(
    'SELECT * FROM product_reservations WHERE product_id = $1 AND status = ANY($2) LIMIT 1',
    [productId, ACTIVE_STATUSES],
  )
  return row ?? null
}

export async function getActiveReservationProductIds(): Promise<Set<string>> {
  const rows = await query<{ product_id: string }>(
    'SELECT product_id FROM product_reservations WHERE status = ANY($1)', [ACTIVE_STATUSES],
  )
  return new Set(rows.map((r) => r.product_id))
}

/**
 * Compare-and-set status transition. Returns the updated row, or null when the
 * row was not in `from` (someone else moved it first).
 */
export async function transitionReservation(
  id: string,
  from: ReservationStatus | ReservationStatus[],
  to: ReservationStatus,
  extra: { admin_notified_at?: string } = {},
): Promise<ProductReservation | null> {
  const fromList = Array.isArray(from) ? from : [from]
  const [row] = await query<ProductReservation>(
    `UPDATE product_reservations
        SET status = $3,
            admin_notified_at = COALESCE($4, admin_notified_at)
      WHERE id = $1 AND status = ANY($2)
      RETURNING *`,
    [id, fromList, to, extra.admin_notified_at ?? null],
  )
  return row ?? null
}

export async function setReservationPaymentIntent(id: string, stripePiId: string) {
  await query('UPDATE product_reservations SET stripe_pi_id = $2 WHERE id = $1', [id, stripePiId])
}

/** Only for undoing a claim whose Stripe object could not be created. */
export async function deleteUnpaidReservation(id: string) {
  await query(
    `DELETE FROM product_reservations WHERE id = $1 AND status = 'reserved' AND stripe_pi_id IS NULL`,
    [id],
  )
}

export async function listReservations(limit = 100): Promise<ProductReservation[]> {
  return query<ProductReservation>(
    'SELECT * FROM product_reservations ORDER BY created_at DESC LIMIT $1', [limit],
  )
}

export async function listExpiredReservations(now: Date): Promise<ProductReservation[]> {
  return query<ProductReservation>(
    `SELECT * FROM product_reservations WHERE status = 'reserved' AND expires_at < $1`,
    [now.toISOString()],
  )
}

/** Wire holds created in the window, by email OR by IP — used for rate limiting. */
export async function countRecentWireHolds(
  email: string,
  ip: string | null,
  sinceHours: number,
): Promise<{ byEmail: number; byIp: number; activeByEmail: number }> {
  const [row] = await query<{ by_email: string; by_ip: string; active_by_email: string }>(
    `SELECT
       COUNT(*) FILTER (WHERE lower(customer_email) = lower($1))                         AS by_email,
       COUNT(*) FILTER (WHERE $2::text IS NOT NULL AND client_ip = $2)                   AS by_ip,
       COUNT(*) FILTER (WHERE lower(customer_email) = lower($1) AND status = 'reserved') AS active_by_email
     FROM product_reservations
     WHERE created_at > now() - make_interval(hours => $3)
       AND stripe_pi_id IS NOT NULL`,
    [email, ip, sinceHours],
  )
  return {
    byEmail:       Number(row?.by_email ?? 0),
    byIp:          Number(row?.by_ip ?? 0),
    activeByEmail: Number(row?.active_by_email ?? 0),
  }
}

// ── Webhook idempotency (Boundary 1) ──────────────────────────────────────────

export async function isWebhookEventProcessed(stripeEventId: string): Promise<boolean> {
  // Throws on DB error → webhook returns 500 → Stripe retries. Never guess "not processed".
  const rows = await query(
    'SELECT 1 FROM processed_webhook_events WHERE stripe_event_id = $1', [stripeEventId],
  )
  return rows.length > 0
}

export async function markWebhookEventProcessed(stripeEventId: string, eventType: string) {
  await query(
    `INSERT INTO processed_webhook_events (stripe_event_id, event_type)
     VALUES ($1, $2) ON CONFLICT (stripe_event_id) DO NOTHING`,
    [stripeEventId, eventType],
  )
}
