# TypeScript Types

All shared types in `apps/storefront/types/index.ts`.

---

## Core Types

```typescript
// Payment tier threshold — single source of truth
const WIRE_THRESHOLD_CENTS = 500_000  // $5,000.00

// Tier router
function getCartTier(totalCents: number): 'card' | 'wire'

// Shopper-facing status — `catalog_products.shop_status`
type ProductStatus = 'upcoming' | 'live' | 'reserved' | 'admin_hold' | 'sold'

// Payment tier
type CartTier = 'card' | 'wire'

// DB row status
type ReservationStatus = 'reserved' | 'admin_hold' | 'released' | 'completed'
```

---

## Catalogue Types

```typescript
type ImageRef = { url: string; alt: string }

// How a drop sells. Only 'fixed_price' is live; 'auction' is reserved for phase 2.
type SaleFormat = 'fixed_price' | 'auction'

// Catalogue detail (all optional) and the sale a lot belongs to
type LotDetails = { lotNumber?; maker?; makerDates?; period?; medium?; estimateLow?; estimateHigh?; categorySlug?; categoryTitle? }
type LotSale    = { dropSlug?; dropTitle?; dropNumber?; format?: SaleFormat }

type ProductListItem = LotDetails & LotSale & {
  _id: string; title: string; slug: { current: string }; price: number
  images: ImageRef[]; dropDate: string | null; status: ProductStatus; caption: string | null
}

type Product = ProductListItem & {
  description: string            // paragraphs split by blank lines
  weightGrams: number | null
  dimensions: { lengthCm: number; widthCm: number; heightCm: number } | null
  hsCode: string | null
  countryOfOrigin: string | null
  provenance?: string | null; conditionReport?: string | null
}

type Drop = {
  _id: string; number: number; title: string; slug: { current: string }
  opensAt: string; summary: string | null; coverUrl: string | null; heroUrl?: string | null
  format: SaleFormat; pieces: ProductListItem[]
}
```

---

## API Contract Types

```typescript
// POST /api/wire-intent
type WireIntentRequest = {
  customerEmail: string   // everything else comes from the cart cookie + Postgres
}

type WireIntentResponse = {
  paymentIntentId: string
  bankDetails: BankTransferInstructions | null
}

// Stripe bank transfer details
type BankTransferInstructions = {
  amount_remaining: number
  currency: string
  financial_addresses: FinancialAddress[]
  hosted_instructions_url?: string
  reference: string
  type: string
}

type FinancialAddress = {
  type: string
  supported_networks: string[]
  swift?: { account_number: string; bic: string; bank_name: string; country: string }
  aba?: { routing_number: string; account_number: string; bank_name: string }
}
```

---

## Database Type

```typescript
type ProductReservation = {
  id: string
  cart_id: string
  product_id: string
  stripe_pi_id: string
  status: ReservationStatus
  reserved_at: string
  expires_at: string
  admin_notified_at: string | null
  created_at: string
  updated_at: string
}
```
