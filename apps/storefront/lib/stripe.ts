import Stripe from 'stripe'

// ── Server-side Stripe instance (Node SDK) ────────────────────────────────────
// Lazy singleton — evaluated at first API call, not at module import.
// This prevents build-time failures in environments that set env vars at runtime
// (Vercel preview deployments, CI, etc.).
let _stripe: Stripe | null = null

export function getStripeServer(): Stripe {
  if (_stripe) return _stripe

  const key = process.env.STRIPE_SECRET_KEY
  if (!key) {
    throw new Error(
      'STRIPE_SECRET_KEY is not set. Add it to apps/storefront/.env.local and restart the dev server.',
    )
  }

  _stripe = new Stripe(key, {
    apiVersion: '2025-02-24.acacia',
    typescript: true,
    appInfo: { name: 'gallery-drop', version: '1.0.0' },
  })
  return _stripe
}

// Convenience re-export so API routes can do: `import { stripe } from '../lib/stripe'`
// Using a Proxy defers key-check to the first property access (request time, not import time).
export const stripe = new Proxy({} as Stripe, {
  get(_target, prop) {
    return (getStripeServer() as unknown as Record<string | symbol, unknown>)[prop]
  },
})
