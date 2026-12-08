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

## 1. Database
1. Create a Supabase (or Neon) project. Copy the **connection string** (use the pooled/transaction URL on Vercel).
2. In its SQL editor run `supabase/migrations/001…008` **in order**. (Supabase has the `anon` / `service_role` roles built in. On Neon, create them first: `CREATE ROLE anon NOLOGIN; CREATE ROLE service_role NOLOGIN;`.)
3. Optional demo pieces: run `supabase/seed/demo-catalog.sql`. **Replace or delete them before launch**; they are Met Open Access (CC0) images, not your stock.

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
