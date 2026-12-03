# Catalogue & Owner Admin

Replaces the old Sanity + Medusa setup. The catalogue is plain Postgres, edited in `/admin`.

## Tables (`supabase/migrations/008_catalog.sql`)
- `categories` — back-office only; the storefront never shows them.
- `drops` — `number`, `title`, `slug`, `opens_at` (UTC), `summary`, `cover_url`.
- `products` — `title`, `slug`, `description` (paragraphs split by blank lines), `images` JSONB `[{url,alt}]` (first = cover), `price` (whole USD, ≥ 500), `drop_id`, `category_id`, `published`, `status`, shipping fields, `sort_order`.
- View `catalog_products` — published products plus `drop_date` and the computed shopper-facing **`shop_status`**.

## Status model
Stored `products.status`: `available` | `reserved` | `admin_hold` | `sold`.
Shopper-facing `shop_status` (view): `upcoming` (drop not open yet) → `live` (drop open, available) → `reserved` / `admin_hold` (hidden; Boundary 2) → `sold`.
Only `available` ↔ `sold` can be set by hand in admin, and only with no active reservation. `reserved`/`admin_hold` belong to checkout, the expiry cron and `lib/holds.ts`.

## Code
- `lib/catalog.ts` — cached storefront reads (`unstable_cache`, tag `products`), uncached `getPieceForCheckout`, `setPieceStatus`.
- `lib/admin-data.ts` — uncached admin reads. `lib/admin.ts` — owner auth.
- `app/admin/actions.ts` — all writes (`requireAdmin()` first). Saving anything calls `revalidateTag('products')` + `revalidatePath` for `/`, `/drop`, `/shop`, `/collection`.
- Photos: file upload → Vercel Blob (`BLOB_READ_WRITE_TOKEN`), or paste https links.

## Admin screens
`/admin` (today) · `/orders` (mark shipped + tracking) · `/holds` (Release button → `releaseHold`) · `/pieces` · `/drops` (warns outside 5–7 pieces) · `/categories` · `/people` (alert list, CSV at `/admin/people/export`, contact messages).

## Cart
`gx_cart` httpOnly cookie = `uuid|productId`. Never trusted: `lib/checkout.ts` re-reads price, status and drop time from Postgres before any Stripe object exists.

## Orders & accounts (`007_orders_and_accounts.sql`)
`orders` (written by the Stripe webhook, idempotent on `stripe_pi_id`), `customers`, `customer_sessions`, `auth_attempts`.
