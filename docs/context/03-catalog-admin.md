# Catalogue & Owner Admin

Replaces the old Sanity + Medusa setup. The catalogue is plain Postgres, edited in `/admin`.

## Tables (`supabase/migrations/008_catalog.sql`)
- `categories` — `title`, `slug`, `image_url` (010). A category **with a picture** and at least one visible piece shows as a tile in the home page's "Explore the collection" rail and links to `/collection?category=<slug>`. Without a picture it stays private.
- `site_settings` (010) — key/value rows for the home page bands and a few other pictures. Slots are declared once in `lib/settings-slots.ts` (`SLOTS`); an empty value deletes the row and the page falls back to a piece photo.
- `drops` — `number`, `title`, `slug`, `opens_at` (UTC), `summary`, `cover_url`, `hero_url` (wide banner, falls back to cover), `format` (`fixed_price` | `auction`; auction is reserved for phase 2 and the admin shows it disabled).
- `products` — `title`, `slug`, `description` (paragraphs split by blank lines), `images` JSONB `[{url,alt}]` (first = cover), `price` (whole USD, ≥ 500), `drop_id`, `category_id`, `published`, `status`, shipping fields, `sort_order`.
- `products` catalogue detail (009, all optional): `lot_number` (unique per drop), `maker`, `maker_dates`, `period`, `medium`, `provenance`, `condition_report`, `estimate_low` / `estimate_high` (both or neither, low <= high).
- View `catalog_products` — published products plus `drop_date`, `drop_slug`, `drop_title`, `drop_number`, `drop_format` and the computed shopper-facing **`shop_status`**.

## Status model
Stored `products.status`: `available` | `reserved` | `admin_hold` | `sold`.
Shopper-facing `shop_status` (view): `upcoming` (drop not open yet) → `live` (drop open, available) → `reserved` / `admin_hold` (hidden; Boundary 2) → `sold`.
Only `available` ↔ `sold` can be set by hand in admin, and only with no active reservation. `reserved`/`admin_hold` belong to checkout, the expiry cron and `lib/holds.ts`.

## Code
- `lib/catalog.ts` — cached storefront reads (`unstable_cache`, tag `products`), uncached `getPieceForCheckout`, `setPieceStatus`.
- `lib/pricing.ts` — `describePrice(item, format)`: the one place that decides how a price reads. Phase 2 adds current bid here.
- `lib/catalog-view.ts` — `visibleLots()` drops wire-held pieces (Boundary 2) and orders lots; every grid and rail goes through it.
- `lib/admin-data.ts` — uncached admin reads (incl. dashboard: `dashboardOverview`, `monthlySales`, `dropsAtAGlance`, `pieceThumbs`). `lib/admin.ts` — owner auth.
- Owner auth (`011_admin_users.sql`): `admin_users` (email, name, scrypt hash) + `admin_sessions` (SHA-256 of a random token; cookie `gx_admin` = `u.<token>`, path `/admin`, 12 h). Break-glass: empty email + `ADMIN_PASSWORD` (HMAC cookie). Throttle in `auth_attempts` scope `admin`: 10 fails/IP, 5/email per 15 min. `getAdmin()` is per-request cached; `requireAdmin()` is async — always `await` it. `/admin/team` adds/removes logins (never yourself, never the last one) and changes your password (signs out your other devices). Seed: `db:seed -- --owner-logins` / `--admin "Name <email>"` / `--only-logins`, `--credentials-out <file>`.
- Panel: `app/admin/AdminShell.tsx` (sidebar, badges for orders to ship and wire holds; the site `Header` hides itself under `/admin`). Orders: `/admin/orders` (status tabs + search via `searchOrders`) and `/admin/orders/[id]` (mark shipped with tracking, edit tracking, mark delivered; refunds stay in Stripe).
- `app/admin/actions.ts` — all writes (`requireAdmin()` first). Saving anything calls `revalidateTag('products')` + `revalidateTag('settings')` + `revalidatePath` for `/`, `/drops`, `/collection`.
- `lib/settings-slots.ts` — pure list of slots + `safeHref` (safe to import from client components). `lib/settings.ts` — `readSettings` (uncached, admin), `getSiteSettings` (cached, tag `settings`), `siteSettings()` (never throws; `{}` on a DB error).
- `lib/uploads.ts` — `storeImage(file, folder, name)` → Vercel Blob (8 MB cap, image types only).
- Pictures: every picture field is `app/admin/ImageField.tsx` = upload (shrunk in the browser to 2400 px / JPEG) **or** paste an https link, plus a remove box. Uploads need `BLOB_READ_WRITE_TOKEN`; without it only links work. Server action body limit is 4 MB (`next.config.mjs`); Vercel itself caps requests at about 4.5 MB.
- Development pictures come from Wikimedia Commons (public domain / CC0 only), hotlinked; hosts allowed in `next.config.mjs` `images.remotePatterns`. Replace them with owned photography before launch. Seed: `supabase/seed/demo-pictures.sql`.

## Admin screens
`/admin` (today) · `/orders` (mark shipped + tracking) · `/holds` (Release button → `releaseHold`) · `/pieces` · `/drops` (warns outside 5–7 pieces) · `/categories` (each with a picture field) · `/settings` (home page pictures and lines, login and about pictures) · `/people` (alert list, CSV at `/admin/people/export`, contact messages).

## Cart
`gx_cart` httpOnly cookie = `uuid|productId`. Never trusted: `lib/checkout.ts` re-reads price, status and drop time from Postgres before any Stripe object exists.

## Orders & accounts (`007_orders_and_accounts.sql`)
`orders` (written by the Stripe webhook, idempotent on `stripe_pi_id`), `customers`, `customer_sessions`, `auth_attempts`.
