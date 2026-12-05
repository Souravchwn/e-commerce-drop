# Pages, Cache & Cron

---

## Pages

| Route | Rendering | Notes |
|-------|-----------|-------|
| `/` | Server, ISR 60s | `SaleBanner` for the open (or next) drop, drops rail, lot grid, quote band, past banners, alerts band |
| `/drops` | Server, dynamic (reads `?show=past`) | Current and upcoming, or past, as a list of `SaleBanner`s |
| `/drops/[slug]` | Server, ISR 60s | One sale: hero, stats strip, show/sort/search, lot grid. **Phase 2 auctions live on this page.** |
| `/drop`, `/shop` | Server redirect | Old URLs. Send visitors to the relevant `/drops/[slug]` |
| `/collection` | Server, dynamic (`?category=slug`) | Every visible work across drops, with show/sort/search; filtered to one category from the home page tiles |
| `/products/[slug]` | Server, ISR 30s | Lot page: thumbnails + large image, catalogue block, `PurchasePanel`, accordions, "More from this drop" rail |
| `/cart` | Server shell + Client | Reads the `gx_cart` cookie, loads the piece from Postgres, renders `CartSummary` |
| `/account`, `/account/login`, `/account/signup` | Dynamic | Own email + password auth (`lib/customer.ts`); random session token in httpOnly `gx_token` (only its hash is stored), readable `gx_signed_in` flag for the header only |
| `/order/confirmation` | Server | Reads `payment_intent` query param, shows the order and clears the cart |
| `/admin/*` | Dynamic, owner-only | See `03-catalog-admin.md` |
| `/alerts` | Server, ISR 60s | Drop alert sign-up → `drop_alert_subscribers` |
| `/contact` | Static + server action | Contact form → `contact_messages` + owner email via Resend |
| `/news`, `/about`, `/terms`, `/privacy`, `/faq`, `/stores` | Static | Content pages on `components/PageShell.tsx` |

Old routes `/previews/*` → `/drops` and `/mailing` → `/alerts` redirect (next.config.mjs).

---

## Cache Strategy

Uses Next.js `unstable_cache` with tags.

| Tag | Invalidated by |
|-----|---------------|
| `products` | `/api/webhooks/stripe` (on sold) |
| `products` | every `/admin` save (`revalidateTag` + `revalidatePath`) |
| `products` | `/api/admin/release-item` (on release) |
| `products` | `/api/cron/expire-reservations` (on hold) |
| `settings` | `/admin/settings` and category/drop picture saves (`refreshSite()`) |

All invalidations call `revalidateTag(...)` at the end of their success path.

---

## Vercel Cron Configuration

File: `apps/storefront/vercel.json`

```json
{
  "crons": [
    { "path": "/api/cron/expire-reservations", "schedule": "0 * * * *"  },
    { "path": "/api/cron/backup",              "schedule": "0 3 * * 0"  }
  ]
}
```

| Cron | Schedule | Purpose |
|------|----------|---------|
| `expire-reservations` | Hourly | Transitions expired wires to `admin_hold`, emails admin |
| `backup` | Sundays 03:00 UTC | AES-256-GCM encrypted full DB backup |

Both routes authenticate via `Authorization: Bearer CRON_SECRET`. Vercel injects this automatically. Test locally by passing the header manually.
