# Staging: a safe test copy of the shop

Staging is a second copy of the site on Vercel that uses **its own database branch** and **Stripe test keys**. Test accounts, test orders and uploads there never touch the real shop. It deploys from the git branch `staging`.

| | Production | Staging |
|---|---|---|
| Git branch | `main` | `staging` |
| Address | `galeria-xolo.vercel.app` | a name with "staging" in it (step 3) |
| Database | Neon `main` branch | Neon `staging` branch |
| Stripe | live keys | **test** keys |
| Emails | Resend | none (leave Resend empty) |
| Vercel environment | Production | Preview, branch `staging` only |

Everything for staging lives in the git-ignored file `apps/storefront/.env.staging`. Its generated passwords are also in `apps/storefront/.owner-credentials.txt`.

## 1. Database branch (Neon console)
1. Neon → your project → **Branches → Create branch**, name it `staging`, parent `main`.
2. Open that branch → **Connect**. Copy the pooled string into `DATABASE_URL` and the direct string into `DATABASE_URL_UNPOOLED` in `.env.staging`.
3. Create the tables and the demo gallery in that branch (run from the project folder):
   ```powershell
   pnpm --filter storefront db:migrate -- --env .env.staging
   pnpm --filter storefront db:seed -- --env .env.staging --customer-email staging.customer@example.test
   ```
   The seed prints the customer's random password once. To choose your own, add `--customer-password` or set `SEED_CUSTOMER_PASSWORD`.

## 2. Stripe test mode
Switch the Stripe dashboard to **Test mode**. Copy the `sk_test_…` and `pk_test_…` keys into `.env.staging`. The webhook secret comes in step 5.

## 3. Vercel
1. **Settings → Environment Variables.** Add every line of `.env.staging`. For each one choose **only Preview**, and set the Git branch to `staging`. (Skip empty values.)
2. **Fix production at the same time:** open each existing production variable and untick **Preview** so it is **Production only**. Otherwise every preview deployment, including pull requests, would use the live database and live Stripe keys.
3. **Settings → Domains → Add.** Add a name that contains "staging", for example `galeria-xolo-staging.vercel.app` (or `staging.yourdomain.com` if you own a domain). In the branch field choose `staging`.
4. **Settings → Deployment Protection:** turn **Vercel Authentication** off for Preview deployments, so the test site opens without a Vercel login. Staging holds test data only.
5. **Storage:** connect a Blob store to the project and include the **Preview** environment, so uploads work on staging.
6. Push to `staging` (or **Deployments → Redeploy**) and wait for **Ready**.

## 4. Check it
- Open the staging address. You should see the demo gallery.
- Owner: `<staging address>/admin/login` with a login seeded by `--owner-logins`, or the staging `ADMIN_PASSWORD` with the email left empty.
- Customer: `<staging address>/account/login` with the seeded customer.

## 5. Stripe webhook (test mode)
Stripe → Developers → Webhooks (Test mode) → add `https://<staging address>/api/webhooks/stripe`, event `payment_intent.succeeded`. Copy its `whsec_…` into `STRIPE_WEBHOOK_SECRET` for Preview/`staging`, then redeploy. Buy a piece under $5,000 with card `4242 4242 4242 4242` (any future date, any CVC). A piece of $5,000 or more shows the wire panel.

## Day to day
Merge work into `staging` first, try it there, then open a pull request from `staging` to `main`. Cron jobs run only on production.

## How pushes deploy
`apps/storefront/vercel.json` declares `git.deploymentEnabled` for both branches:
- push to **`main`** deploys **production**;
- push to **`staging`** deploys **staging** (a Preview deployment on the staging address);
- other branches and pull requests still get their own preview links.

GitHub Actions (`.github/workflows/ci.yml`) runs on every pull request and on pushes to `main` and `staging`: typecheck, lint, migrations on a clean Postgres, the demo seed, and a real build. To make a failing CI block merging, set **GitHub → Settings → Branches → Add rule** for `main`: require a pull request and require the status check **Typecheck, lint, build**.
