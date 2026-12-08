# API Routes

All routes live in `apps/storefront/app/api/`.

---

## POST `/api/wire-intent`
Creates a Stripe wire PaymentIntent and atomically reserves inventory.

**Auth**: none (public — the `gx_cart` cookie must hold a valid piece)

**Request**:
```typescript
{ customerEmail: string }
```
**SECURITY**: amount and product are derived server-side from the cart cookie + Postgres.
Client-supplied amounts/ids are ignored — never reintroduce them.
Both payment routes call `loadPurchasableCart()` (`lib/checkout.ts`) first: cart has one piece,
it is published and `live`, its drop has opened, no active reservation → else 4xx.

**Response**:
```typescript
{
  paymentIntentId: string
  bankDetails: {
    amount_remaining:     number
    currency:             string
    financial_addresses:  FinancialAddress[]
    hosted_instructions_url?: string
    reference:            string
    type:                 string
  } | null
}
```

**Side effects** (all atomic):
1. Creates/retrieves Stripe Customer by email
2. Creates `customer_balance` PaymentIntent with `us_bank_transfer`
3. Inserts row in `product_reservations` (`expires_at = now + 48h`, `status = 'reserved'`)
4. Sets the piece `products.status = 'reserved'` (hidden from storefront)

**Error codes**:
- `400` — missing fields, invalid email, empty cart, or cart total `< 500_000`
- `409` — product already reserved or sold
- `500` — Stripe or DB failure

---

## POST `/api/payment-intent`
Creates a Stripe PaymentIntent for Tier 1 (card) carts.

**Auth**: none

**Request**: none (cart cookie)

**Response**: `{ clientSecret, amountCents, title }`

**SECURITY**: amount and product are derived server-side from Postgres —
client-supplied amounts are never trusted. Rejects wire-tier carts with `400`
(they must use `/api/wire-intent`). The idempotency key includes cart id, product, amount and customer.

Only called when the price is `< WIRE_THRESHOLD_CENTS`. Used by `StripeCardPayment` to initialize Stripe Elements.

---

## POST `/api/webhooks/stripe`
Secure Stripe event receiver with full idempotency.

**Auth**: `stripe-signature` header (Stripe signs automatically)

**Verification**: `stripe.webhooks.constructEvent(rawBody, sig, STRIPE_WEBHOOK_SECRET)`

**Idempotency flow**:
1. Check `processed_webhook_events` for `event.id`
2. Found → return `200 { received: true, duplicate: true }` immediately (no-op)
3. Not found → process → insert `event.id` (insert happens AFTER success so retries work)

**Handled events**:
| Event | Actions |
|-------|---------|
| `payment_intent.succeeded` | Claim the piece (`product_reservations` → `completed`; a loser is auto-refunded) · `products.status = 'sold'` · `recordOrder` (idempotent on PI id) · owner email "New sale · Order #…" · `revalidateTag('products')` |

**Note**: Stripe is the money record; the `orders` table is the fulfilment record (shipping address, tracking).

**Important**: return `500` on processing errors (not `200`) so Stripe retries. Idempotency table prevents double-execution once error is fixed.

---

## POST `/api/admin/release-item`
Manually releases a product from `admin_hold` back to the storefront.

**Auth**: `Authorization: Bearer ADMIN_API_SECRET` (required)

**Request**: `{ reservationId: string }` — thin wrapper over `releaseHold()` in `lib/holds.ts`, which the **/admin → Wire holds → Release** button also uses.

**Guards**:
- `403` — wrong bearer token
- `409` — `reservation.status !== 'admin_hold'` (cannot release `reserved` or `completed`)

**Actions on success**:
1. Cancels the Stripe PaymentIntent first (refuses if it succeeded or is processing)
2. `product_reservations.status = 'released'`
3. `products.status = 'available'`
4. `revalidateTag('products')`

**Rule**: Only callable after owner has manually verified their banking dashboard. Never call programmatically from any automated flow.

---

## GET `/api/cron/expire-reservations`
Vercel Cron — runs daily at 06:00 UTC (`0 6 * * *`; Vercel Hobby allows once a day. Use `0 * * * *` on Pro).

**Auth**: `Authorization: Bearer CRON_SECRET` (Vercel injects automatically)

**Query**: `product_reservations WHERE status = 'reserved' AND expires_at < now()`

**For each expired reservation**:
1. `status = 'admin_hold'`
2. `admin_notified_at = now()`
3. Sets the piece `products.status = 'admin_hold'` (still hidden)
4. Sends email to `ADMIN_EMAIL` via Resend

**Does NOT**: release the item. Product stays hidden until the owner presses Release in /admin.

---

## GET `/api/cron/backup`
Vercel Cron — runs weekly (`0 3 * * 0`, Sundays 03:00 UTC).

**Auth**: `Authorization: Bearer CRON_SECRET`

**Process**:
1. Queries `information_schema.tables` for all public tables
2. Dumps all rows to JSON object
3. Serializes with metadata header (`created_at`, `table_count`, `tables[]`)
4. Encrypts with AES-256-GCM: layout `[IV (12 bytes)][AuthTag (16 bytes)][Ciphertext]`
5. POSTs encrypted `Buffer` to `BACKUP_DESTINATION_WEBHOOK` as `application/octet-stream`

**Decrypt a backup**:
```typescript
const key      = Buffer.from(process.env.BACKUP_ENCRYPTION_KEY, 'hex')  // 32 bytes
const iv       = payload.slice(0, 12)
const authTag  = payload.slice(12, 28)
const ct       = payload.slice(28)
const decipher = createDecipheriv('aes-256-gcm', key, iv)
decipher.setAuthTag(authTag)
const plaintext = Buffer.concat([decipher.update(ct), decipher.final()])
```
