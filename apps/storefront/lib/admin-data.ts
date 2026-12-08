import { query } from './db'
import type { ImageRef } from '../types'

// Server-only reads for the /admin screens (uncached, includes unpublished work).

export interface AdminPiece {
  id: string; title: string; slug: string; description: string; images: ImageRef[]
  price: number; drop_id: string | null; category_id: string | null; published: boolean
  status: 'available' | 'reserved' | 'admin_hold' | 'sold'
  weight_grams: number | null; length_cm: string | null; width_cm: string | null; height_cm: string | null
  hs_code: string | null; country_of_origin: string | null; sort_order: number
  drop_title: string | null; category_title: string | null
  lot_number: number | null; maker: string | null; maker_dates: string | null
  period: string | null; medium: string | null; provenance: string | null; condition_report: string | null
  estimate_low: number | null; estimate_high: number | null
}

const PIECE_SELECT = `
  SELECT p.*, d.title AS drop_title, c.title AS category_title
    FROM products p
    LEFT JOIN drops d ON d.id = p.drop_id
    LEFT JOIN categories c ON c.id = p.category_id`

export const listAdminPieces = () =>
  query<AdminPiece>(`${PIECE_SELECT} ORDER BY d.opens_at DESC NULLS FIRST, p.sort_order, p.created_at`)

export async function getAdminPiece(id: string): Promise<AdminPiece | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const rows = await query<AdminPiece>(`${PIECE_SELECT} WHERE p.id = $1`, [id])
  return rows[0] ?? null
}

export interface AdminDrop {
  id: string; number: number; title: string; slug: string; opens_at: Date
  summary: string | null; cover_url: string | null; hero_url: string | null; format: 'fixed_price' | 'auction'
  piece_count: number; published_count: number
}

const DROP_SELECT = `
  SELECT d.*,
         (SELECT COUNT(*) FROM products p WHERE p.drop_id = d.id)::int AS piece_count,
         (SELECT COUNT(*) FROM products p WHERE p.drop_id = d.id AND p.published)::int AS published_count
    FROM drops d`

export const listAdminDrops = () => query<AdminDrop>(`${DROP_SELECT} ORDER BY d.opens_at DESC`)

export async function getAdminDrop(id: string): Promise<AdminDrop | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const rows = await query<AdminDrop>(`${DROP_SELECT} WHERE d.id = $1`, [id])
  return rows[0] ?? null
}

export interface AdminCategory { id: string; title: string; slug: string; description: string | null; image_url: string | null; piece_count: number }

export const listAdminCategories = () =>
  query<AdminCategory>(
    `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id)::int AS piece_count
       FROM categories c ORDER BY c.title`,
  )

export interface AdminHold {
  id: string; product_id: string; product_title: string | null; customer_email: string | null
  price: number | null; status: string; expires_at: Date; created_at: Date
}

/** Wire holds that need a person: expired and waiting (admin_hold). */
export const listWireHolds = () =>
  query<AdminHold>(
    `SELECT r.id, r.product_id, p.title AS product_title, r.customer_email, p.price,
            r.status, r.expires_at, r.created_at
       FROM product_reservations r
       LEFT JOIN products p ON p.id::text = r.product_id
      WHERE r.status IN ('admin_hold', 'reserved')
      ORDER BY (r.status = 'admin_hold') DESC, r.expires_at`,
  )

export const listAlertSubscribers = () =>
  query<{ id: string; email: string; source: string; created_at: Date; unsubscribed_at: Date | null }>(
    'SELECT id, email, source, created_at, unsubscribed_at FROM drop_alert_subscribers ORDER BY created_at DESC',
  )

export const listContactMessages = (limit = 200) =>
  query<{ id: string; name: string; email: string; topic: string; message: string; created_at: Date }>(
    'SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT $1', [limit],
  )

export async function dashboardCounts() {
  const [r] = await query<Record<string, string>>(
    `SELECT
       (SELECT COUNT(*) FROM orders WHERE status = 'paid')                       AS to_ship,
       (SELECT COUNT(*) FROM product_reservations WHERE status = 'admin_hold')   AS holds,
       (SELECT COUNT(*) FROM product_reservations WHERE status = 'reserved')     AS open_wires,
       (SELECT COUNT(*) FROM drop_alert_subscribers WHERE unsubscribed_at IS NULL) AS subscribers,
       (SELECT COUNT(*) FROM contact_messages WHERE created_at > now() - interval '7 days') AS messages`,
  )
  return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Number(v)])) as
    Record<'to_ship' | 'holds' | 'open_wires' | 'subscribers' | 'messages', number>
}

// ── Dashboard ───────────────────────────────────────────────────────────────

export interface Overview {
  revenue_all: number; revenue_30: number; orders_all: number; orders_30: number
  pieces_on_sale: number; pieces_sold: number; pieces_hidden: number; pieces_total: number
  customers: number
}

/** Money is in cents; refunded orders are left out. */
export async function dashboardOverview(): Promise<Overview> {
  const [r] = await query<Record<string, string>>(
    `SELECT
       (SELECT COALESCE(SUM(amount_cents), 0) FROM orders WHERE status <> 'refunded') AS revenue_all,
       (SELECT COALESCE(SUM(amount_cents), 0) FROM orders WHERE status <> 'refunded' AND created_at > now() - interval '30 days') AS revenue_30,
       (SELECT COUNT(*) FROM orders WHERE status <> 'refunded') AS orders_all,
       (SELECT COUNT(*) FROM orders WHERE status <> 'refunded' AND created_at > now() - interval '30 days') AS orders_30,
       (SELECT COUNT(*) FROM products WHERE published AND status = 'available') AS pieces_on_sale,
       (SELECT COUNT(*) FROM products WHERE status = 'sold') AS pieces_sold,
       (SELECT COUNT(*) FROM products WHERE NOT published AND status = 'available') AS pieces_hidden,
       (SELECT COUNT(*) FROM products) AS pieces_total,
       (SELECT COUNT(*) FROM customers) AS customers`,
  )
  return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Number(v)])) as unknown as Overview
}

/** Sales per month for the last six months, oldest first, including empty months. */
export const monthlySales = () =>
  query<{ month: Date; cents: string; orders: string }>(
    `SELECT m.month, COALESCE(SUM(o.amount_cents), 0) AS cents, COUNT(o.id) AS orders
       FROM generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') AS m(month)
       LEFT JOIN orders o ON date_trunc('month', o.created_at) = m.month AND o.status <> 'refunded'
      GROUP BY m.month ORDER BY m.month`,
  )

export interface DropGlance { id: string; number: number; title: string; opens_at: Date; pieces: number; available: number; sold: number }

/** The open drop (most recent that has opened) and the next one to open. */
export async function dropsAtAGlance(): Promise<{ current: DropGlance | null; next: DropGlance | null }> {
  const sel = `SELECT d.id, d.number, d.title, d.opens_at,
                      COUNT(p.id)::int AS pieces,
                      COUNT(p.id) FILTER (WHERE p.status = 'available' AND p.published)::int AS available,
                      COUNT(p.id) FILTER (WHERE p.status = 'sold')::int AS sold
                 FROM drops d LEFT JOIN products p ON p.drop_id = d.id`
  const [current] = await query<DropGlance>(`${sel} WHERE d.opens_at <= now() GROUP BY d.id ORDER BY d.opens_at DESC LIMIT 1`)
  const [next] = await query<DropGlance>(`${sel} WHERE d.opens_at > now() GROUP BY d.id ORDER BY d.opens_at LIMIT 1`)
  return { current: current ?? null, next: next ?? null }
}

/** Piece thumbnails for a set of product ids (orders keep only the id and title). */
export async function pieceThumbs(ids: string[]): Promise<Record<string, string>> {
  const uuids = ids.filter((i) => /^[0-9a-f-]{36}$/i.test(i))
  if (uuids.length === 0) return {}
  const rows = await query<{ id: string; url: string | null }>(
    `SELECT id::text, images->0->>'url' AS url FROM products WHERE id = ANY($1::uuid[])`, [uuids],
  )
  return Object.fromEntries(rows.filter((r) => r.url).map((r) => [r.id, r.url as string]))
}
