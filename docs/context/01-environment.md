# Environment Variables

Config lives in:
- `apps/storefront/.env.local` — storefront & API routes
- `backend/.env` — Medusa
- `.env.example` at repo root — full reference (no real values)

## Full Variable Reference

| Variable | Used by | Purpose | Exposure |
|----------|---------|---------|---------|
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | storefront | Sanity GROQ queries | Public (browser) |
| `NEXT_PUBLIC_SANITY_DATASET` | storefront | `production` | Public (browser) |
| `SANITY_API_TOKEN` | server API routes | Sanity Mutations API write access | Server only |
| `SANITY_WEBHOOK_SECRET` | `/api/webhooks/sanity` | Validates Sanity webhook calls | Server only |
| `NEXT_PUBLIC_MEDUSA_BACKEND_URL` | storefront + API routes | Medusa REST base URL | Public (browser) |
| `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` | storefront | Medusa store SDK auth | Public (browser) |
| `MEDUSA_SERVICE_EMAIL` | server API routes only | Admin service-user login (JWT auth via `lib/medusa-admin.ts`) | Server only |
| `MEDUSA_SERVICE_PASSWORD` | server API routes only | Admin service-user password | **NEVER expose to browser** |
| `STRIPE_SECRET_KEY` | server API routes only | Stripe Node SDK | **NEVER expose to browser** |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | browser | Stripe.js initialization | Public (browser) |
| `STRIPE_WEBHOOK_SECRET` | `/api/webhooks/stripe` | Signature verification (`whsec_...`) | Server only |
| `ADMIN_API_SECRET` | `/api/admin/*` | Bearer token for admin endpoints | Server only |
| `ADMIN_EMAIL` | cron job | Receives wire-expiry notification emails | Server only |
| `CRON_SECRET` | cron routes | Vercel injects automatically for scheduled invocations | Server only |
| `RESEND_API_KEY` | cron job | Sends admin notification emails (Resend free tier) | Server only |
| `RESEND_FROM_EMAIL` | cron job | From address for admin emails | Server only |
| `BACKUP_ENCRYPTION_KEY` | backup cron | 64-char hex AES-256 key | Server only |
| `BACKUP_DESTINATION_WEBHOOK` | backup cron | POST endpoint receiving encrypted backup blob | Server only |
| `DATABASE_URL` | storefront `lib/db.ts` + backup cron (app DB); `backend/.env` (Medusa DB — a separate database) | Postgres connection string. Local: Docker (`docker compose up -d`) | Server only |
| `DATABASE_SSL` / `DATABASE_SSL_REJECT_UNAUTHORIZED` | `lib/db.ts`, Medusa config | TLS control; auto-off for localhost | Server only |

## Security Rules
- Variables prefixed `NEXT_PUBLIC_` are embedded in the browser bundle — **never put secrets there**
- `lib/db.ts` holds a direct Postgres pool — server-only imports only
- Shared-secret checks go through `lib/auth.ts` (constant-time, fail closed when the env var is unset or < 16 chars)
- `MEDUSA_SERVICE_PASSWORD` and `STRIPE_SECRET_KEY` must never appear in client components
- Medusa admin calls go through `lib/medusa-admin.ts` (JWT service-user login, cached ~50min). Secret API keys (`sk_...`) returned 401 against admin HTTP routes in Medusa 2.15.3, so JWT is the working auth. Create the service user with: `npx medusa user -e <email> -p <password>` in `backend/`
