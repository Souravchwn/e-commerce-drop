import type Stripe from 'stripe'
import { query } from './db'

// Server-only. Order records, written by the Stripe webhook once a payment has
// settled and the piece has been claimed. Stripe remains the money record.

export type OrderStatus = 'paid' | 'shipped' | 'delivered' | 'refunded'

export interface Order {
  id:               string
  number:           string
  stripe_pi_id:     string
  product_id:       string
  product_title:    string
  product_slug:     string | null
  amount_cents:     number
  currency:         string
  tier:             'card' | 'wire'
  customer_id:      string | null
  customer_email:   string | null
  customer_name:    string | null
  shipping_address: ShippingAddress | null
  status:           OrderStatus
  tracking:         string | null
  shipped_at:       string | null
  created_at:       string
}

export interface ShippingAddress {
  name?:        string | null
  line1?:       string | null
  line2?:       string | null
  city?:        string | null
  state?:       string | null
  postal_code?: string | null
  country?:     string | null
  phone?:       string | null
}

function shippingFromPI(pi: Stripe.PaymentIntent): ShippingAddress | null {
  const s = pi.shipping
  if (!s?.address) return null
  return {
    name:        s.name ?? null,
    line1:       s.address.line1 ?? null,
    line2:       s.address.line2 ?? null,
    city:        s.address.city ?? null,
    state:       s.address.state ?? null,
    postal_code: s.address.postal_code ?? null,
    country:     s.address.country ?? null,
    phone:       s.phone ?? null,
  }
}

const UUID_RE = /^[0-9a-f-]{36}$/i

/**
 * Records the order for a settled payment. Idempotent on the PaymentIntent id:
 * webhook retries return the existing order instead of creating a second one.
 */
export async function recordOrder(
  pi: Stripe.PaymentIntent,
  piece: { id: string; title: string; slug?: string | null },
): Promise<Order> {
  const customerId = UUID_RE.test(pi.metadata.customer_id ?? '') ? pi.metadata.customer_id : null
  const rows = await query<Order>(
    `INSERT INTO orders
       (stripe_pi_id, product_id, product_title, product_slug, amount_cents, currency, tier,
        customer_id, customer_email, customer_name, shipping_address)
     VALUES ($1, $2, $3, $4, $5, $6, $7,
             (SELECT id FROM customers WHERE id = $8::uuid), $9, $10, $11)
     ON CONFLICT (stripe_pi_id) DO UPDATE SET stripe_pi_id = EXCLUDED.stripe_pi_id
     RETURNING *`,
    [
      pi.id,
      piece.id,
      piece.title,
      piece.slug ?? null,
      pi.amount_received || pi.amount,
      pi.currency,
      pi.metadata.tier === 'wire' ? 'wire' : 'card',
      customerId,
      pi.receipt_email ?? pi.metadata.customer_email ?? null,
      pi.shipping?.name ?? null,
      shippingFromPI(pi) ? JSON.stringify(shippingFromPI(pi)) : null,
    ],
  )
  return rows[0]
}

export async function listOrders(limit = 200): Promise<Order[]> {
  return query<Order>('SELECT * FROM orders ORDER BY created_at DESC LIMIT $1', [limit])
}

/** Admin order list: optional status filter and a search over number, piece, email and name. */
export async function searchOrders(opts: { status?: string; q?: string }, limit = 300): Promise<Order[]> {
  const status = ['paid', 'shipped', 'delivered', 'refunded'].includes(opts.status ?? '') ? opts.status! : null
  const q = (opts.q ?? '').trim().replace(/^#/, '').slice(0, 100)
  return query<Order>(
    `SELECT * FROM orders
      WHERE ($1::text IS NULL OR status = $1)
        AND ($2 = '' OR number::text = $2 OR product_title ILIKE '%' || $2 || '%'
             OR customer_email ILIKE '%' || $2 || '%' OR customer_name ILIKE '%' || $2 || '%')
      ORDER BY created_at DESC LIMIT $3`,
    [status, q, limit],
  )
}

export async function orderStatusCounts(): Promise<Record<string, number>> {
  const rows = await query<{ status: string; n: string }>('SELECT status, COUNT(*) AS n FROM orders GROUP BY status')
  return Object.fromEntries(rows.map((r) => [r.status, Number(r.n)]))
}

export async function listCustomerOrders(customerId: string): Promise<Order[]> {
  return query<Order>(
    'SELECT * FROM orders WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 50',
    [customerId],
  )
}

export async function getOrderByPI(piId: string): Promise<Order | null> {
  const rows = await query<Order>('SELECT * FROM orders WHERE stripe_pi_id = $1', [piId])
  return rows[0] ?? null
}

export async function markOrderShipped(orderId: string, tracking: string | null) {
  await query(
    `UPDATE orders SET status = 'shipped', tracking = $2, shipped_at = now()
     WHERE id = $1 AND status = 'paid'`,
    [orderId, tracking],
  )
}

export async function markOrderDelivered(orderId: string) {
  await query(`UPDATE orders SET status = 'delivered' WHERE id = $1 AND status = 'shipped'`, [orderId])
}

export async function setOrderTracking(orderId: string, tracking: string | null) {
  await query(`UPDATE orders SET tracking = $2 WHERE id = $1 AND status IN ('shipped', 'delivered')`, [orderId, tracking])
}

export async function getOrder(id: string): Promise<Order | null> {
  if (!UUID_RE.test(id)) return null
  const rows = await query<Order>('SELECT * FROM orders WHERE id = $1', [id])
  return rows[0] ?? null
}

export async function setOrderStatus(orderId: string, status: OrderStatus) {
  await query('UPDATE orders SET status = $2 WHERE id = $1', [orderId, status])
}
