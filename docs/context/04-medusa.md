# Medusa Backend

**Version**: Medusa v2 (`@medusajs/medusa ^2.7.0`)
**Config file**: `backend/medusa-config.ts`
**Admin dashboard**: `http://localhost:7001` (dev) or deployed URL

---

## Configuration
- **Database**: Postgres via `DATABASE_URL` (local: Docker `medusa` DB on :55432). TLS on for non-localhost hosts
- **Payment provider**: `medusa-payment-stripe` (official plugin)
- **Stripe `capture: true`** — auto-captures Tier 1 card payments

---

## Key Concepts

| Concept | Usage in this project |
|---------|----------------------|
| Products | 1 per artwork, 1 variant, `manage_inventory: false` (1-of-1 enforced by status, not stock) |
| `draft` status | Hidden from storefront — used during wire hold AND after any sale |
| `published` status | Visible in storefront |
| Publishable key | **Must be linked to a sales channel** or every store API call fails. Fix: `npx medusa exec ./src/scripts/fix-publishable-key.ts` |

## Admin API auth (server-to-server)

Admin calls go through `apps/storefront/lib/medusa-admin.ts`:
- Logs in as a service user (`MEDUSA_SERVICE_EMAIL` / `MEDUSA_SERVICE_PASSWORD`) via
  `POST /auth/user/emailpass` → JWT Bearer, cached ~50 min, auto-retry on 401.
- Create the user: `cd backend && npx medusa user -e <email> -p <password>`
- **Why not secret API keys (`sk_...`)?** In Medusa 2.15.3 they authenticate at the
  module level but the admin HTTP routes return 401 with Basic auth — verified broken.
  Do not switch back without re-testing.

Helpers: `medusaAdminFetch(path, init)`, `setProductStatus(id, 'draft'|'published')`,
`zeroProductInventory(id)`.

---

## Lib Functions (`lib/medusa.ts`)

Uses `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` (public — safe in browser).

| Export | Purpose |
|--------|---------|
| `medusa` | Medusa JS SDK instance |
| `getOrCreateCart()` | Gets or creates a Medusa cart |
| `addLineItem(cartId, variantId, qty)` | Adds item to cart |
| `getCart(cartId)` | Fetches cart with totals |

---

## Product Status Flow
```
published  →  draft        (wire intent created — /api/wire-intent)
draft      →  published    (admin releases — /api/admin/release-item)
published  →  draft        (any payment succeeds — Stripe webhook)
```

When `payment_intent.succeeded` fires:
- Medusa product → `draft` (hidden; webhook throws → Stripe retries if this fails)
- Inventory levels zeroed (no-op for `manage_inventory: false` variants)
- Sanity `status` → `sold` (storefront shows the "Sold Out" state via Sanity)
- `revalidateTag('products')`

There is **no Medusa order**: carts are never completed in Medusa. Stripe is the
payment/order record; Medusa is catalog + cart pricing only.


## Money units
Medusa v2 stores amounts in **major units** (`4200` = $4,200.00). Sanity `price` is
whole dollars and is written to Medusa as-is. Stripe and `WIRE_THRESHOLD_CENTS` use
cents — convert only with `medusaAmountToCents()` from `types/index.ts`.
