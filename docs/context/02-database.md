# Database — PostgreSQL

Migrations live in `supabase/migrations/` — run in order against the app database.
Locally `docker compose up -d` creates the `gallery` database on `localhost:55432` and applies every migration on first start
(`docker compose down -v` to reset). In production any Postgres works,
e.g. Supabase via its SQL editor.

**Double-sell guarantee:** the unique partial index
`idx_reservations_product_active` (product_id WHERE status IN reserved,
admin_hold, completed) means only ONE row can own a piece. Wire holds claim it in
`/api/wire-intent` before the Stripe PI exists; card sales claim it in the
Stripe webhook (insert a `completed` row). A payment that loses the claim is
auto-refunded and the owner is emailed.

---

## Table: `product_reservations`
Tracks 48-hour wire-transfer holds on 1-of-1 items.

```sql
id                UUID        PK
cart_id           TEXT        checkout id from the gx_cart cookie
product_id        TEXT        products.id (uuid as text)
stripe_pi_id      TEXT        Stripe PaymentIntent ID
status            TEXT        'reserved' | 'admin_hold' | 'released' | 'completed'
reserved_at       TIMESTAMPTZ when hold was created
expires_at        TIMESTAMPTZ reserved_at + 48 hours (NEVER auto-releases)
admin_notified_at TIMESTAMPTZ when notification email was sent
created_at        TIMESTAMPTZ
updated_at        TIMESTAMPTZ (auto-updated by trigger)
```

### Status Lifecycle (critical — see Business Rules)
```
reserved  →  admin_hold  →  released    (admin manually confirmed no wire)
                        ↘  (stays hidden forever until admin acts)
reserved  →  completed               (Stripe webhook confirmed payment)
```

| Status | Meaning | Who sets it |
|--------|---------|-------------|
| `reserved` | Wire created, 48h window active | `POST /api/wire-intent` |
| `admin_hold` | 48h expired, admin notified, item stays hidden | `GET /api/cron/expire-reservations` |
| `released` | Admin verified no wire arrived, item back live | `POST /api/admin/release-item` ONLY |
| `completed` | Stripe confirmed payment, order fulfilled | `POST /api/webhooks/stripe` |

**NEVER** auto-transition `admin_hold` → `released` in any code path.

---

## Table: `processed_webhook_events`
Idempotency log for Stripe webhook events (prevents ghost orders).

```sql
stripe_event_id  TEXT  PK  (Stripe's event.id, e.g. "evt_...")
event_type       TEXT      e.g. "payment_intent.succeeded"
processed_at     TIMESTAMPTZ
```

---

## Table: `drop_alert_subscribers` (migration 005)
Drop alert sign-ups (alerts page, drop page, account sign-up). Unique on `lower(email)`;
re-subscribing clears `unsubscribed_at`. Helpers in `lib/alerts.ts`. Sending the alerts is not built yet.

## Table: `contact_messages` (migration 006)
Contact form submissions, kept even when Resend isn't configured. Written by `app/contact/actions.ts`.

---

## Lib Functions (`lib/db.ts`)
Server-side only — direct `pg` pool on `DATABASE_URL`. No Supabase client / anon key.

| Export | Notes |
|--------|-------|
| `query()`, `withTransaction()` | raw access |
| `insertReservation()` | returns the row; throws `23505` on claim conflict (`isUniqueViolation`) |
| `getReservationById()` / `getReservationByStripePI()` | lookups |
| `getActiveReservationForProduct()` / `getActiveReservationProductIds()` | availability |
| `transitionReservation(id, from, to)` | compare-and-set status change; `null` if the row moved first |
| `setReservationPaymentIntent()` / `deleteUnpaidReservation()` | wire-intent claim bookkeeping |
| `countRecentWireHolds()` | wire-intent rate limiting (per email / per IP, 24h) |
| `listReservations()` / `listExpiredReservations()` | admin list, expiry cron |
| `isWebhookEventProcessed()` / `markWebhookEventProcessed()` | Boundary 1 idempotency (DB errors throw → Stripe retries) |


---

## Other tables
- `008_catalog.sql`: `categories`, `drops`, `products`, view `catalog_products` (see `03-catalog-admin.md`).
- `011_admin_users.sql`: `admin_users`, `admin_sessions` (owner logins, see `03-catalog-admin.md`).
- `009_sale_model.sql`: lot detail on `products` (lot number, maker, period, medium, estimate, provenance, condition) and `drops.format` / `drops.hero_url`. Rebuilds `catalog_products` (it was `p.*`, so it must be dropped and recreated to pick up new columns).
- `010_site_settings.sql`: `site_settings(key, value, updated_at)` key/value store for admin-edited pictures and short texts (keys listed in `lib/settings-slots.ts`); `categories.image_url`; rebuilds `catalog_products` again to add `category_slug` / `category_title` (LEFT JOIN `categories`).
- `007_orders_and_accounts.sql`: `customers`, `customer_sessions`, `auth_attempts`, `orders`.
- `005`/`006`: `drop_alert_subscribers`, `contact_messages`.
- All tables have RLS enabled; the app connects with a privileged server connection.
