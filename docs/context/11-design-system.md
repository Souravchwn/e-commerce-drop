# Design System: Galeria Xolo

**Direction**: a quiet gallery. White and light grey grounds, full-bleed photography, a high-contrast serif for titles, small uppercase sans for labels. Structure borrows from auction-house sites (banners, rails, lot grids); the look is ours. The artwork supplies the colour, so the chrome stays neutral.

Fonts are **Inter** and **Fraunces** only (both via `next/font/google` in `app/layout.tsx`). Do not add a third family.

---

## Colour tokens

CSS variables in `app/globals.css`, exposed as `s-*` in `tailwind.config.ts`. Dark mode is the `.dark` class.

| Token | Light | Use |
|-------|-------|-----|
| `s-bg` | `#FFFFFF` | Page |
| `s-bg-sub` / `s-paper` | `#EEEEEE` | Lot cells, image grounds, bands |
| `s-fg` | `#111111` | Text, primary buttons, dark bands |
| `s-muted` | `#6B6B6B` | Captions, secondary text |
| `s-border` | `#DADADA` | Dividers |
| `s-red` | `#C8102E` | **Sold and errors only.** Never decoration, never a button. The logo is black (`currentColor`) |

`s-ochre`, `s-cobalt` and `gallery-*` remain defined but are not used by the shop UI.

---

## Type roles

| Role | Font | Usage |
|------|------|-------|
| Display | Fraunces (weight 500, optical size auto) | Date numerals on banners, page titles, sale titles |
| Headings | Fraunces (weight 500, optical size auto) | Lot titles, section titles |
| Labels, nav | Inter 11px, uppercase, 0.08 to 0.12em tracking | Nav, filters, status, text links |
| Body | Inter 13 to 15px | Descriptions, forms |

Body size is 13px by default (`text-sm` = 12px, `text-md` = 14px). Titles use `tracking-[-0.02em]` and tight leading.

---

## Rules

- **No label above a heading.** No small-caps kicker, no red dash. State goes in the date line or status text.
- Primary action is a black (`bg-s-fg text-s-bg`) block; secondary actions are `.text-link` (small uppercase, underlined). Hovers reduce opacity; they never turn red.
- Square corners everywhere (`border-radius: 0 !important`).
- Images sit on a grey ground with `object-contain object-bottom`; banners use `object-cover` under a dark gradient.
- Motion: one slow zoom on banners (`.art-kenburns`) and the status dot pulse. Everything is off under `prefers-reduced-motion`.
- No grain overlay, no cut-outs, no drawings.

---

## Patterns (see `07-components.md`)

- **Banner**: full-bleed image, serif date numerals (`dropDateNumerals`), uppercase title, text links.
- **Rail**: horizontal scroll-snap strip, square image, small caps title, date, "View lots".
- **Lot cell**: grey square, image on the bottom edge, then number, MAKER in caps, serif title, price line, optional estimate line.
- **Lot page**: thumbnail column + large image left (sticky on desktop); lot number, drop and date, maker, title, specs, price, buy box, accordions right.
- **Sale page**: hero with title and date bottom left, boxed countdown bottom right, stats strip, show/sort/search row, lot grid.

---

## Payment components

`StripeCardPayment`, `WirePaymentModule` and `CartSummary` use the same tokens. The Stripe Elements appearance is configured in `StripeCardPayment.tsx`. Their logic is unchanged by the redesign.
