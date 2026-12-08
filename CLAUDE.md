# Gallery Drop — AI Agent Context Index

Galeria Xolo: luxury 1-of-1 sculpture/antique gallery sold in drops of 5–7 pieces, $500–$25,000 each.
**Stack**: Next.js 14 (shop + `/admin` + API on Vercel) · Postgres (Docker locally / Supabase or Neon) · Stripe · Resend · Vercel Blob · Tailwind · pnpm/Turborepo. No CMS, no separate backend.

---

## How to Use This Context System

Load only the modules relevant to your task. Each file is self-contained — you do not need to read source code if the context file covers the area you're working in.

| # | File | Load when working on… |
|---|------|----------------------|
| 00 | [`docs/context/00-architecture.md`](docs/context/00-architecture.md) | Project structure, stack, monorepo layout, run commands |
| 01 | [`docs/context/01-environment.md`](docs/context/01-environment.md) | Env vars, secrets, what's safe to expose to browser |
| 02 | [`docs/context/02-database.md`](docs/context/02-database.md) | Postgres schema, reservation lifecycle, `lib/db.ts` |
| 03 | [`docs/context/03-catalog-admin.md`](docs/context/03-catalog-admin.md) | Catalogue tables, status model, `/admin`, cart cookie, orders & accounts |
| 05 | [`docs/context/05-payments.md`](docs/context/05-payments.md) | Tier 1 (card) vs Tier 2 (wire), $5k threshold, Stripe setup |
| 06 | [`docs/context/06-api-routes.md`](docs/context/06-api-routes.md) | All API route contracts, request/response shapes, side effects |
| 07 | [`docs/context/07-components.md`](docs/context/07-components.md) | React components — props, state machines, render rules |
| 08 | [`docs/context/08-pages-cache.md`](docs/context/08-pages-cache.md) | Pages, ISR, cache tags, Vercel Cron schedule |
| 09 | [`docs/context/09-business-rules.md`](docs/context/09-business-rules.md) | **Read this for every task** — non-negotiable boundaries |
| 10 | [`docs/context/10-types.md`](docs/context/10-types.md) | All TypeScript types and API contracts |
| 11 | [`docs/context/11-design-system.md`](docs/context/11-design-system.md) | UI design tokens, typography, component patterns, Stripe dark theme |

---

## Quick Reference

**Always read `09-business-rules.md` before any code change.**

### The 3 Hard Boundaries
1. **Idempotency** — every Stripe webhook checks `processed_webhook_events` before acting
2. **Admin hold** — expired wire reservations stay hidden until `POST /api/admin/release-item`; never auto-release
3. **Encrypted backup** — AES-256-GCM, blob layout `[IV 12b][AuthTag 16b][Ciphertext]`, weekly cron

### Payment Tier Split (single source of truth: `types/index.ts`)
- `< $5,000` → card/Apple Pay/Google Pay (`StripeCardPayment`)
- `≥ $5,000` → bank wire only (`WirePaymentModule`) — card fields never rendered

### Product Status Flow
```
products.status:  available → reserved (wire hold) → admin_hold (expired, hidden) → available (human release) | sold
shop_status (view): upcoming → live (drop opened) → reserved/admin_hold (hidden) → sold
```

### Key File Locations
```
apps/storefront/
  types/index.ts          ← WIRE_THRESHOLD_CENTS, all shared types
  lib/db.ts               ← Postgres via `pg` (server-only)
  lib/catalog.ts          ← catalogue reads (cached, tag `products`), setPieceStatus
  lib/pricing.ts          ← describePrice: how a lot's price reads (phase 2 adds current bid here)
  lib/catalog-view.ts     ← visibleLots: hides wire-held pieces, orders lots
  lib/cart.ts             ← gx_cart cookie
  lib/checkout.ts         ← pre-payment checks (price/status/drop time from Postgres)
  lib/holds.ts            ← releaseHold — the ONLY path out of admin_hold
  lib/orders.ts           ← orders written by the Stripe webhook
  lib/customer.ts         ← customer accounts (scrypt, hashed session tokens)
  lib/admin.ts            ← owner logins for /admin (admin_users + ADMIN_PASSWORD break-glass)
  lib/auth.ts             ← constant-time, fail-closed secret checks
  lib/stripe.ts           ← Stripe server SDK (server-only, lazy init)
  app/admin/              ← owner area; every page/action calls requireAdmin()
  app/api/                ← payment-intent, wire-intent, webhooks/stripe, admin/release-item, cron/*
  components/             ← CartSummary, StripeCardPayment, WirePaymentModule, ...
supabase/migrations/                ← SQL migrations (run in order)
```
