# Environment Variables

Config lives in `apps/storefront/.env.local` (local) and Vercel Project Settings (prod). `.env.example` at the repo root is the full reference (no real values).

| Variable | Used by | Purpose | Exposure |
|----------|---------|---------|---------|
| `DATABASE_URL` (or `POSTGRES_URL`) | `lib/db.ts`, `lib/db-url.ts`, backup cron | Postgres connection string. Local: `postgresql://gallery:gallery@localhost:55432/gallery`. Production: Neon pooled string (Vercel's Neon integration sets it). `sslmode` and `channel_binding` are stripped in code; Neon certificates are always verified | Server only |
| `DATABASE_URL_UNPOOLED` | `scripts/migrate.mjs` | Neon direct connection used for migrations | Server only |
| `DATABASE_SSL` / `DATABASE_SSL_REJECT_UNAUTHORIZED` | `lib/db.ts` | TLS control; auto-off for localhost | Server only |
| `STRIPE_SECRET_KEY` | server routes | Stripe Node SDK | **Never expose to browser** |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | browser | Stripe.js | Public |
| `STRIPE_WEBHOOK_SECRET` | `/api/webhooks/stripe` | Signature verification (`whsec_...`) | Server only |
| `ADMIN_PASSWORD` | `/admin` login (`lib/admin.ts`) | Master (break-glass) owner password, 12+ chars: sign in with the email left empty. Everyday logins are `admin_users` accounts (see 03). Unset = only accounts can sign in | Server only |
| `ADMIN_ONE_CLICK` | `/admin/login` (`lib/admin.ts`) | Temporary: `true` shows a password-free "Sign in as …" button per owner login. Anyone who opens /admin can use it; a red banner shows in the panel while it is on. Remove it once passkeys land | Server only |
| `ADMIN_EMAIL` | `lib/notify.ts` | Receives sale and wire-expiry emails | Server only |
| `ADMIN_API_SECRET` | `/api/admin/release-item` | Bearer token for scripted calls | Server only |
| `CRON_SECRET` | cron routes | Bearer token Vercel sends to cron routes | Server only |
| `BLOB_READ_WRITE_TOKEN` | admin photo upload | Vercel Blob store token | Server only |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | `lib/notify.ts` | Email sending | Server only |
| `BACKUP_ENCRYPTION_KEY` | backup cron | 64-char hex AES-256 key | Server only |
| `BACKUP_DESTINATION_WEBHOOK` | backup cron | POST endpoint receiving the encrypted blob | Server only |

## Security Rules
- `NEXT_PUBLIC_` variables are embedded in the browser bundle — never put secrets there.
- `lib/db.ts` is a direct Postgres pool — server-only imports.
- Shared-secret checks go through `lib/auth.ts` (constant-time, fail closed when unset or < 16 chars).
- Owner sign-in: `lib/admin.ts` (HMAC-signed httpOnly cookie scoped to `/admin`, 12 h, throttled to 5 failures / 15 min / IP). Every admin page and server action calls `requireAdmin()`.
- Customer sign-in: `lib/customer.ts` (scrypt hashes; only the SHA-256 of the session token is stored).

## Production database: Neon
1. Vercel → Storage → Create Database → Neon, connect it to the project (adds the variables above).
2. Run the migrations once from your machine, with the Neon strings in `apps/storefront/.env.production`:
   `pnpm --filter storefront db:migrate -- --env .env.production`. It applies `supabase/migrations/*.sql` in order and records each in `schema_migrations`. Add `--baseline` for a database that was set up by hand.
3. Migrations 001 and 002 create Supabase-only policies only when those roles exist, so they run cleanly on Neon. The app connects as the table owner, which RLS does not restrict.

### Demo gallery on Neon
`pnpm --filter storefront db:seed -- --env .env.production` loads the same demo gallery as the local site (2 drops, 9 pieces, 3 categories, pictures, home page settings) from `supabase/seed/`. It refuses to run on a catalogue that already has pieces unless you add `--force`, which replaces all pieces, drops and categories. Add `--customer-email you@example.com` (and optionally `--customer-password`, or the `SEED_CUSTOMER_PASSWORD` variable) to create a customer login, and `--only-customer` to create just that login without touching the catalogue; with no password a random one is printed once. The owner login for `/admin` is not a database account, it is `ADMIN_PASSWORD`. Remove the demo content and put in your own pieces before launch.
