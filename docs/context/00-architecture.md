# Architecture & Stack

## Identity
"Galeria Xolo": luxury 1-of-1 sculpture and antique gallery sold in small **drops of 5–7 pieces**, $500–$25,000 each. Every piece is a single unit.

## Stack
| Layer | Technology |
|-------|-----------|
| Storefront, owner admin, API routes | Next.js 14 App Router (one app, hosted on Vercel) |
| Database (catalogue, orders, accounts, holds) | PostgreSQL — Docker locally, Supabase or Neon in prod |
| Payments | Stripe (card + bank transfer) |
| Email | Resend |
| Photos | Vercel Blob (owner uploads) |
| Styling | Tailwind CSS |
| Monorepo | pnpm + Turborepo (single app today) |

There is **no** separate CMS or commerce backend. The owner manages everything in `/admin`.

## Monorepo Layout
```
e-commerce-drop/
├── apps/storefront/        # Next.js app: shop, /admin, all API routes
├── supabase/migrations/    # SQL, run in order 001 → 008
├── supabase/seed/          # demo-catalog.sql (9 Met Open Access pieces)
├── docker/ + docker-compose.yml   # local Postgres
└── docs/
```

## Run Commands (repo root)
```bash
docker compose up -d              # Postgres on :55432 (migrations auto-applied on first start)
pnpm install
pnpm --filter storefront dev      # http://localhost:3000   (admin at /admin)
```

## Key Directory Map
```
apps/storefront/
├── app/
│   ├── admin/                    # owner area: pieces, drops, categories, orders, wire holds, alerts
│   ├── account/                  # customer sign-up / log-in / orders
│   ├── api/
│   │   ├── payment-intent/       # POST — card PaymentIntent (< $5,000)
│   │   ├── wire-intent/          # POST — bank-wire PaymentIntent (≥ $5,000)
│   │   ├── webhooks/stripe/      # POST — Stripe events (idempotent)
│   │   ├── admin/release-item/   # POST — scripted wire-hold release (Bearer)
│   │   └── cron/{expire-reservations,backup}/
│   └── drop, shop, collection, products/[slug], cart, order/confirmation, news, about, contact, ...
├── components/
├── lib/        # db, catalog, cart, checkout, orders, holds, customer, password, admin, admin-data, auth, notify, alerts, stripe
└── types/index.ts
```
