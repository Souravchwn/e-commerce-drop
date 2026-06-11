# Store Owner Runbook — Galeriaxolo

How to run the store day-to-day and handle each order. Written for the owner, not for code agents.

---

## Daily Operations

### Run locally (dev)
```bash
# Terminal 1 — Medusa backend (port 9000)
cd backend && pnpm run dev

# Terminal 2 — Storefront (port 3000)
cd apps/storefront && pnpm run dev

# Terminal 3 — Stripe webhooks (REQUIRED for orders to be fulfilled locally)
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Without `stripe listen` (or a configured production webhook endpoint), payments
still succeed but the item will **not** be marked sold — this is the single most
important piece of wiring.

### Add a new piece for sale
1. Create the product in **Sanity Studio** (`apps/studio`) — title, price (whole USD),
   images, drop date, status `upcoming` or `live`.
2. Run `node scripts/seed-medusa.mjs` — creates the Medusa product and links it
   back to Sanity (`medusaProductId`). Idempotent; skips already-linked products.
3. The piece appears on the storefront at the drop date (status `live`).

---

## What happens when something sells

### Card order (< $5,000)
1. Buyer pays with card / Apple Pay / Google Pay.
2. Stripe sends `payment_intent.succeeded` to `/api/webhooks/stripe`.
3. Automatically: Medusa product → `draft` (hidden), Sanity status → `sold`,
   storefront shows "Sold Out".
4. **You do**: check the Stripe Dashboard → Payments for the buyer's email and
   shipping details, then arrange shipment. There is no Medusa order — **Stripe is
   your order book**.

### Wire order (≥ $5,000)
1. Buyer requests wire details → item is instantly **reserved for 48h** and hidden
   from the storefront. You can see reservations in Supabase → `product_reservations`.
2. Buyer sends the wire from their bank (2–3 business days) quoting the reference code.
3. **If the wire arrives**: Stripe fires the same webhook → reservation `completed`,
   Sanity `sold`. Ship the piece.
4. **If 48h passes without payment**: the hourly cron moves the reservation to
   `admin_hold` and emails you (`ADMIN_EMAIL`). The item **stays hidden** — this is
   deliberate (the wire may still be in transit).

### Releasing an expired hold (the only manual admin action)
Only after you've checked your bank/Stripe dashboard and confirmed the wire is NOT coming:
```bash
curl -X POST https://yourdomain.com/api/admin/release-item \
  -H "Authorization: Bearer $ADMIN_API_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"reservationId": "<id from the notification email>"}'
```
Returns the item to the storefront. Refuses (`409`) if the reservation is still
`reserved` (wire window open) or `completed` (already paid).

**Never release if there's any chance the wire still clears — that's a double-sale.**

---

## Going to production — checklist

| Step | Where |
|------|-------|
| Swap `sk_test_`/`pk_test_` Stripe keys for live keys | Vercel env vars |
| Create production webhook endpoint → `https://yourdomain.com/api/webhooks/stripe`, event `payment_intent.succeeded`; put its `whsec_...` in `STRIPE_WEBHOOK_SECRET` | Stripe Dashboard → Webhooks |
| Activate **bank transfer payments** (customer_balance) on the Stripe account for the wire tier | Stripe Dashboard → Settings → Payment methods |
| Run all SQL files in `supabase/migrations/` **in order** against the prod DB | Supabase SQL editor |
| Create the Medusa service user: `cd backend && npx medusa user -e <email> -p <strong-password>`; set `MEDUSA_SERVICE_EMAIL`/`MEDUSA_SERVICE_PASSWORD` | Backend host + Vercel |
| Verify the publishable key is linked to a sales channel: `npx medusa exec ./src/scripts/fix-publishable-key.ts` | Backend host |
| Set `STORE_CORS`/`AUTH_CORS` in `backend/.env` to your real domain | Backend host |
| Replace default `JWT_SECRET`/`COOKIE_SECRET` in `backend/.env` | Backend host |
| Set `BACKUP_DESTINATION_WEBHOOK` so the weekly encrypted backup has somewhere to go | Vercel env vars |
| Configure Vercel Cron: hourly `/api/cron/expire-reservations`, weekly Sun 03:00 UTC `/api/cron/backup`, both with `CRON_SECRET` | vercel.json / dashboard |
| Verify Resend domain so admin-hold emails deliver (`RESEND_FROM_EMAIL` on a verified domain) | resend.com |
| Test one card order + one wire request end-to-end in live mode with a cheap test product | — |

### Known limitations (accepted)
- A new PaymentIntent is created on every cart-page load (orphan PIs auto-expire in
  Stripe; harmless clutter).
- Card-tier sales have a small race window between payment success and webhook
  processing (no reservation step below $5k by design). For 1-of-1 items at this
  traffic level the risk is negligible; wire tier is fully race-protected.
- Sanity dataset is private; the storefront reads it server-side with `SANITY_API_TOKEN`.
