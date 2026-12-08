# Deploy Guide — Galeria Xolo

One Next.js app on **Vercel** + one **Postgres** + **Stripe** + **Resend**. Nothing else to host.

| Service | Use | Cost |
|---------|-----|------|
| Vercel | Site, `/admin`, API routes, cron | Hobby is free but **non-commercial**; a real shop needs Pro (~$20/mo) |
| Supabase or Neon | Postgres (free tier is plenty) | Free |
| Stripe | Payments | Per transaction |
| Resend | Email (sale, wire-hold, alerts) | Free to 3,000/mo |
| Vercel Blob | Photos uploaded in /admin | Free allowance |

Railway/Render are not needed. They'd only matter if you ran a separate backend, and there isn't one any more.

## 1. Database (Neon)
1. Vercel → Storage → Create Database → **Neon**, connect it to the project. This adds `DATABASE_URL` (pooled), `DATABASE_URL_UNPOOLED` and `POSTGRES_URL`. For running the commands below from your machine, copy the two Neon strings into `apps/storefront/.env.production`.
2. Create the tables (applies `supabase/migrations/001…010` in order, once each):
   `pnpm --filter storefront db:migrate -- --env .env.production`
3. Optional demo gallery (the same pieces and pictures as the local site):
   `pnpm --filter storefront db:seed -- --env .env.production --owner-logins --credentials-out .owner-credentials.txt`
   (`--owner-logins` adds two owner logins for `/admin`; their passwords go to that git-ignored file. Add more people later under Logins in `/admin`.)
   Add `--customer-email you@example.com` for a customer login. **Replace or delete the demo pieces before launch**; the pictures are Met Open Access and Wikimedia Commons links, not your stock.

## 2. Vercel
1. Import the repo. **Root Directory: `apps/storefront`**. (Only `apps/storefront/vercel.json` is used.)
2. Storage → create a **Blob** store and connect it; this adds `BLOB_READ_WRITE_TOKEN`.
3. Set the environment variables from `.env.example` (`DATABASE_URL`, Stripe keys, `ADMIN_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_API_SECRET`, `CRON_SECRET`, Resend, backup).
   Generate secrets with `openssl rand -hex 32`. `ADMIN_PASSWORD` must be 12+ characters.
4. Deploy, then open `https://<your-site>/admin`.

## 3. Stripe
- Webhook endpoint `https://<your-site>/api/webhooks/stripe`, event `payment_intent.succeeded` (add `payment_intent.canceled` / `payment_intent.payment_failed` if you use them). Put its `whsec_…` in `STRIPE_WEBHOOK_SECRET`.
- Settings → Payment methods → enable **bank transfer** (customer balance) for the wire tier.
- Test with `sk_test_` keys first; swap to live keys last.

## 4. Email
Verify your domain in Resend and set `RESEND_FROM_EMAIL` on it, otherwise sale and hold emails won't arrive.

## 5. Cron
`apps/storefront/vercel.json` schedules a daily wire-hold expiry (hourly needs Pro) and a weekly backup.
- **Vercel Hobby only allows daily crons**, so run it hourly on Pro by setting `"0 * * * *"`, or an external scheduler such as cron-job.org calling `GET /api/cron/expire-reservations` with header `Authorization: Bearer <CRON_SECRET>`.
- Set `BACKUP_ENCRYPTION_KEY` (64 hex chars) and `BACKUP_DESTINATION_WEBHOOK` so the weekly encrypted backup has somewhere to go.

## 6. Before launch
- [ ] Demo pieces replaced; real drop planned in /admin
- [ ] `sk_live_`/`pk_live_` keys and the live webhook secret set
- [ ] One real card order and one wire request tested with a cheap piece
- [ ] Terms, privacy, FAQ and About copy reviewed
- [ ] `ADMIN_PASSWORD` stored in your password manager
