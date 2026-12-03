// ─── Catalogue (Postgres: products / drops / categories) ──────────────────────
// Field names keep the storefront's original shape (_id, slug.current) so the
// components didn't have to change when the catalogue moved off the CMS.

export interface ImageRef {
  url:  string
  alt?: string | null
}

export interface Dimensions {
  lengthCm: number
  widthCm:  number
  heightCm: number
}

/** What shoppers see. live/upcoming follow the drop's opening time. */
export type ProductStatus = 'upcoming' | 'live' | 'reserved' | 'admin_hold' | 'sold'

/** Statuses that must never be shown or sold on the storefront (wire holds — Boundary 2). */
export const HIDDEN_STATUSES: ProductStatus[] = ['reserved', 'admin_hold']

/**
 * How a drop sells. Every drop is 'fixed_price' today; 'auction' is reserved for
 * phase 2 so lots, pages and the data model don't have to change shape later.
 */
export type SaleFormat = 'fixed_price' | 'auction'

/** Catalogue detail shown on lot cards and the lot page. All optional. */
export interface LotDetails {
  lotNumber?:       number | null
  maker?:           string | null   // artist or workshop
  makerDates?:      string | null   // e.g. "1928–1987"
  period?:          string | null   // e.g. "Roman, 2nd century"
  medium?:          string | null   // e.g. "Marble"
  estimateLow?:     number | null   // whole USD
  estimateHigh?:    number | null
  categorySlug?:    string | null
  categoryTitle?:   string | null
}

/** Where a lot belongs, so it can link back to its sale. */
export interface LotSale {
  dropSlug?:   string | null
  dropTitle?:  string | null
  dropNumber?: number | null
  format?:     SaleFormat
}

export interface Product extends LotDetails, LotSale {
  _id:              string
  title:            string
  slug:             { current: string }
  price:            number          // whole USD dollars
  description:      string          // paragraphs separated by blank lines
  images:           ImageRef[]
  dropDate:         string | null   // the drop's opening time (ISO 8601 UTC)
  status:           ProductStatus
  weightGrams:      number | null
  dimensions:       Dimensions | null
  hsCode:           string | null
  countryOfOrigin:  string | null
  provenance?:      string | null
  conditionReport?: string | null
}

export interface ProductListItem extends LotDetails, LotSale {
  _id:      string
  title:    string
  slug:     { current: string }
  price:    number
  images:   ImageRef[]
  dropDate: string | null
  status:   ProductStatus
  /** First paragraph of the description, used as the wall-label caption */
  caption?: string | null
}

/** A drop: 5–7 one-of-one pieces released together at `opensAt`. */
export interface Drop {
  _id:      string
  number:   number
  title:    string
  slug:     { current: string }
  opensAt:  string          // ISO 8601 UTC
  summary?: string | null
  coverUrl?: string | null
  /** Wide banner image; falls back to `coverUrl`, then the first piece */
  heroUrl?:  string | null
  format:    SaleFormat
  /** Visible pieces only — wire-held pieces are excluded */
  pieces:   ProductListItem[]
}

// ─── Payment Tiers ────────────────────────────────────────────────────────────

/** Cart total in cents. Below this → card. At or above → wire transfer. */
export const WIRE_THRESHOLD_CENTS = 500_000 // $5,000.00

export type CartTier = 'card' | 'wire'

export function getCartTier(totalCents: number): CartTier {
  return totalCents >= WIRE_THRESHOLD_CENTS ? 'wire' : 'card'
}

// ─── Wire Intent ──────────────────────────────────────────────────────────────

export interface WireIntentRequest {
  customerEmail: string
  // amount and product are derived server-side from the cart cookie
}

export interface BankTransferInstructions {
  amount_remaining:     number
  currency:             string
  financial_addresses:  FinancialAddress[]
  hosted_instructions_url?: string
  reference:            string
  type:                 string
}

export interface FinancialAddress {
  supported_networks: string[]
  type:               string
  aba?:   { account_number: string; bank_name: string; routing_number: string }
  swift?: { account_number: string; bank_code: string; bank_name: string; country: string; swift_code: string }
}

export interface WireIntentResponse {
  paymentIntentId: string
  bankDetails:     BankTransferInstructions | null
}

// ─── Reservations ─────────────────────────────────────────────────────────────

export type ReservationStatus = 'reserved' | 'admin_hold' | 'released' | 'completed'

export interface ProductReservation {
  id:                 string
  cart_id:            string
  product_id:         string
  stripe_pi_id:       string | null
  customer_email?:    string | null
  status:             ReservationStatus
  reserved_at:        string
  expires_at:         string
  admin_notified_at?: string
  created_at:         string
  updated_at:         string
}
