# React Components

All in `apps/storefront/components/`.

---

## `DropCountdown.tsx`
`'use client'` — real-time countdown, zero page refresh on transition.

**Props**: `{ dropDate: string, productId: string, onAddToCart: (id: string) => void }`

**Behaviour**:
- `setInterval(tick, 1000)` computes `Date.now()` delta
- When delta ≤ 0: `clearInterval` + `setIsLive(true)` — no router push, no fetch
- State A (pre-drop): DD:HH:MM:SS display + disabled "Coming Soon" button
- State B (live): "Add to Cart →" active button

**Critical**: `computeTimeLeft` returns `null` when drop is past (not zero values). The `null` check triggers the state flip — never change this to return `0` values.

---

## `CartSummary.tsx`
`'use client'` — payment tier router.

**Props**: `{ title: string, priceCents: number, customerEmail: string }`

**Logic**:
1. Receives the piece from `/cart` (server-rendered from the cookie + Postgres)
2. Computes `tier = getCartTier(priceCents)` (threshold from `types/index.ts`)
3. For `'card'` tier: fetches `POST /api/payment-intent` with no body (amount derived server-side) → gets `clientSecret`
4. Renders **either** `<StripeCardPayment>` **or** `<WirePaymentModule>` — **never both**

Never render both components simultaneously regardless of tier logic.

---

## `WirePaymentModule.tsx`
`'use client'` — wire transfer request UI.

**Props**: `{ cartId: string, amountCents: number, customerEmail: string }`

`amountCents` is display-only — `/api/wire-intent` derives the real amount and
product from the cart server-side; the request body is `{ cartId, customerEmail }`.

**States**: `idle` → `loading` → `BankDetails` panel (success) / error message (failure)

**After `POST /api/wire-intent` succeeds**, renders `BankDetails` with:
- Swift account details (account number, BIC/SWIFT, bank name, country)
- Or ABA routing + account for USD domestic
- Reference code (must be in wire memo)
- Link to Stripe hosted instructions page

---

## `StripeCardPayment.tsx`
`'use client'` — Stripe Elements wrapper for Tier 1.

**Props**: `{ cartId: string, amountCents: number, clientSecret: string, onSuccess: () => void }`

- Wraps `@stripe/react-stripe-js` `Elements` + `PaymentElement`
- Appearance theme: `stone-900` as primary
- Wallets: `applePay: 'auto'`, `googlePay: 'auto'`
- Calls `stripe.confirmPayment()` with `return_url = /order/confirmation?cart_id=...`

---

## Sale UI (`components/ui/`, `components/sale/`)

Rago-inspired structure in our own type (Inter + Fraunces). No decorative art; the photography carries the page.

| Component | Kind | Purpose |
|-----------|------|---------|
| `ui/SaleBanner` | server | Full-bleed drop banner (`imageOverride` for the home hero setting; solid colour ground when no picture): date numerals (`11.12.26`), title, text links. Links follow `drop.format`; optional boxed countdown |
| `ui/Rail` + `RailItem` | client | Horizontal scroll-snap strip with arrows, no carousel library |
| `ui/TextLink` | server | Small uppercase underlined link (`.text-link`) used instead of most buttons |
| `ui/PageHeading`, `SectionTitle` | server | Centred serif page title; caps-lead + italic-tail section title |
| `ui/QuoteBand` | server | Full-bleed image with a centred serif quote |
| `ui/FeatureBand` | server | Full-width picture with a solid text box on the right (title, line, link). Home page shows it only when `home.feature.title` is set |
| `ui/ConsignBand` | server | "Complimentary evaluations" band: one wide picture, or up to three piece photos on grey, then title, line and Contact link |
| `sale/CategoryRail` | server | Rail of category picture tiles linking to `/collection?category=<slug>` |
| `brand/Logo` | server | `Logo` (X mark + tracked wordmark, header), `LogoMark`, `LogoLockup` (full stacked logo, footer). Black via `currentColor`. Path data in `brand/paths.ts`, traced from the supplied logo; vector masters in `public/brand/` |
| `sale/LotCard`, `LotGrid` | server-safe | Grey cell, image on the bottom edge, caption (number, MAKER, title, price line). `numbers={false}` for multi-drop lists |
| `sale/LotBrowser` | client | Show / sort / search row above a `LotGrid`. Input must already be `visibleLots()` |
| `sale/DropRail` | server | Rail of drops: square cover, title, date, View lots |
| `sale/PurchasePanel` | server | Buy box on a lot page. `fixed_price` renders `AddToCart`; `auction` renders a "Bidding opens soon" note. **Phase 2 replaces that branch with the bid box.** |
| `drop/Countdown` | client | `size="lg" | "sm" | "box"`. Refreshes the route at zero |

Page headings never carry a small label above the title. If a state matters (open now, opens Dec 9), it goes in the date line or status text.
