# Store Owner Runbook — Galeria Xolo

How to run the store day to day. Written for the owner, not for code agents. Everything happens in **`/admin`** on your own site (sign in with your own email and password; add or remove people under **Logins**. The master password `ADMIN_PASSWORD` works with the email left empty).

---

## Run locally (dev)

```bash
docker compose up -d                          # Postgres on :55432, migrations applied on first start
pnpm install
pnpm --filter storefront dev                  # http://localhost:3000   (owner area: /admin)
stripe listen --forward-to localhost:3000/api/webhooks/stripe     # REQUIRED for orders to be fulfilled locally
```

Without `stripe listen` (locally) or a production webhook endpoint, payments succeed but the piece is **not** marked sold. That is the single most important piece of wiring.

Optional demo data: `docker exec -i gallery-drop-postgres-1 psql -U gallery -d gallery < supabase/seed/demo-catalog.sql`

---

## Putting a drop together (all in /admin)

1. **Drops → Plan a drop**: name, opening time (UTC), short summary. Aim for 5–7 pieces.
2. **Pieces → Add a piece**: title, price (whole dollars, min $500), description, photos (upload, or paste links), pick the drop, tick **Show on the website**.
3. Done. Until the opening time the piece shows as a preview on **Drop**. At the opening time the **Shop** link appears and the pieces can be bought. No deploy, no sync.

Categories are for your own filing only; the website doesn't show them.

---

## What happens when something sells

### Card order (under $5,000)
1. Buyer pays with card / Apple Pay / Google Pay.
2. Stripe calls `/api/webhooks/stripe`. Automatically: the piece becomes **sold**, an order is recorded, you get an email "New sale · Order #…".
3. **Orders** in /admin shows the buyer's email and shipping address. Ship it, then type the tracking number and press **Mark shipped**.
4. If two buyers pay for the same piece at the same moment, only the first is fulfilled; the second is **refunded automatically** and you get an email.

### Wire order ($5,000 and over)
1. Buyer requests wire details → the piece is instantly **reserved for 48 h** and hidden. (Limits: one open hold per email, 2 per email and 3 per IP per 24 h.)
2. Buyer sends the wire from their bank, quoting the reference code.
3. **Wire arrives** → same webhook → sold, order recorded. Ship it.
4. **48 h pass with no payment** → the expiry job (daily on Hobby) moves it to **admin hold** and emails you. The piece **stays hidden**; this is deliberate, the wire may still be in transit.

### Releasing an expired hold (the one thing you must do by hand)
**Wire holds** in /admin lists them. Check your bank / Stripe first. Only if the wire is **not** coming, press **Release**. It cancels the buyer's payment details first, then puts the piece back on sale. It refuses if the payment already arrived. **Never release if there's any chance the wire still clears: that is a double-sale.**

(Scripted alternative: `POST /api/admin/release-item` with `Authorization: Bearer $ADMIN_API_SECRET` and `{"reservationId": "…"}`.)

---

## Alerts and messages
**Alerts & messages** shows the drop-alert list (download as a spreadsheet) and contact-form messages. Sending a drop-alert email is not built yet; export the list into your email tool.

---

## Known limitations (accepted)
- A new PaymentIntent is created on every cart-page load (unused ones expire in Stripe; harmless).
- Card sales have a small race window between payment and webhook; the loser is refunded automatically. The wire tier is fully race-protected.
- Vercel Hobby only runs crons daily, so wire-hold expiry needs Vercel Pro or an external scheduler (see `docs/DEPLOY.md`).

Going live: see `docs/DEPLOY.md`.
