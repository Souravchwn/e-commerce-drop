import { loadStripe } from '@stripe/stripe-js'
import type { Stripe as StripeClient } from '@stripe/stripe-js'

// Browser-side Stripe singleton. Do not import the Node Stripe SDK here.
let stripePromise: Promise<StripeClient | null>

export function getStripe(): Promise<StripeClient | null> {
  if (!stripePromise) {
    stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!)
  }
  return stripePromise
}
