import { revalidateTag } from 'next/cache'
import { NextResponse }   from 'next/server'
import type Stripe        from 'stripe'
import { stripe }         from '../../../../lib/stripe'
import {
  isWebhookEventProcessed,
  markWebhookEventProcessed,
  getReservationByStripePI,
  insertReservation,
  transitionReservation,
  isUniqueViolation,
} from '../../../../lib/db'
import { setStatusByMedusaId } from '../../../../lib/sanity'
import { notifyAdmin } from '../../../../lib/notify'

// Must be nodejs runtime — needs the raw body + Node crypto for signature checks
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: Request): Promise<Response> {
  // ── 1. Read raw body (required for Stripe signature verification) ───────────
  const rawBody = Buffer.from(await req.arrayBuffer())
  const sig     = req.headers.get('stripe-signature')
  const secret  = process.env.STRIPE_WEBHOOK_SECRET

  if (!sig) {
    return new Response('Missing stripe-signature header', { status: 400 })
  }
  if (!secret) {
    console.error('[stripe-webhook] STRIPE_WEBHOOK_SECRET is not set')
    return new Response('Webhook not configured', { status: 500 })
  }

  // ── 2. Verify cryptographic signature ────────────────────────────────────────
  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, secret)
  } catch (err) {
    console.error('[stripe-webhook] Signature verification failed:', err)
    return new Response('Invalid Stripe signature', { status: 400 })
  }

  try {
    // ── 3. Idempotency check (Boundary 1) ───────────────────────────────────────
    if (await isWebhookEventProcessed(event.id)) {
      return NextResponse.json({ received: true, duplicate: true })
    }

    // ── 4. Route event types ────────────────────────────────────────────────────
    if (event.type === 'payment_intent.succeeded') {
      await handlePaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent)
    }

    // ── 5. Record AFTER successful processing so crashes are retried ────────────
    await markWebhookEventProcessed(event.id, event.type)
  } catch (err) {
    console.error(`[stripe-webhook] Error handling event ${event.id}:`, err)
    // 500 → Stripe retries. Every step below is safe to repeat.
    return new Response('Internal processing error', { status: 500 })
  }

  return NextResponse.json({ received: true })
}

// ── Handler: payment settled ──────────────────────────────────────────────────
// 1. CLAIM the piece in Postgres. The unique partial index on
//    product_reservations(product_id) WHERE status IN (reserved, admin_hold,
//    completed) means exactly one payment can ever own a 1-of-1.
// 2. If another payment already owns it → refund this one and alert the owner.
// 3. Otherwise fulfil: hide in Medusa, create the Medusa order, mark Sanity sold.

type ClaimResult = 'claimed' | 'conflict'

async function claimProduct(pi: Stripe.PaymentIntent, productId: string): Promise<ClaimResult> {
  const existing = await getReservationByStripePI(pi.id)

  try {
    if (existing) {
      if (existing.status === 'completed') return 'claimed' // webhook retry
      // reserved / admin_hold → completed (wire cleared, possibly late)
      // released → completed only if nobody else holds the piece now
      const moved = await transitionReservation(
        existing.id,
        ['reserved', 'admin_hold', 'released'],
        'completed',
      )
      if (moved) return 'claimed'
      const again = await getReservationByStripePI(pi.id)
      return again?.status === 'completed' ? 'claimed' : 'conflict'
    }

    // Card sale: no prior reservation — insert the completed row directly.
    const now = new Date().toISOString()
    await insertReservation({
      cart_id:        pi.metadata.cart_id ?? '',
      product_id:     productId,
      stripe_pi_id:   pi.id,
      customer_email: pi.receipt_email ?? pi.metadata.customer_email ?? null,
      status:         'completed',
      reserved_at:    now,
      expires_at:     now,
    })
    return 'claimed'
  } catch (err) {
    if (isUniqueViolation(err)) return 'conflict'
    throw err
  }
}

async function handleConflict(pi: Stripe.PaymentIntent, productId: string) {
  let refundState = 'not attempted'
  try {
    const refund = await stripe.refunds.create(
      { payment_intent: pi.id, reason: 'duplicate', metadata: { reason: 'item_already_sold' } },
      { idempotencyKey: `refund-already-sold:${pi.id}` },
    )
    refundState = `${refund.id} (${refund.status})`
  } catch (err) {
    refundState = `FAILED — refund manually: ${(err as Error).message}`
    console.error('[stripe-webhook] automatic refund failed:', err)
  }

  await notifyAdmin(
    `[ACTION REQUIRED] Payment received for an item that is already sold/held — ${productId}`,
    {
      'Stripe PI':  pi.id,
      'Product ID': productId,
      'Amount':     `${(pi.amount / 100).toFixed(2)} ${pi.currency.toUpperCase()}`,
      'Buyer':      pi.receipt_email ?? pi.metadata.customer_email ?? null,
      'Tier':       pi.metadata.tier ?? null,
      'Refund':     refundState,
    },
    '<p>This payment arrived after the piece was claimed by another buyer. It was NOT fulfilled. Contact the buyer.</p>',
  )
}

async function handlePaymentIntentSucceeded(pi: Stripe.PaymentIntent) {
  const productId = pi.metadata.product_id

  if (!productId) {
    console.warn(`[stripe-webhook] ${pi.id} succeeded without product_id metadata — ignoring`)
    return
  }

  // ── a. Claim ─────────────────────────────────────────────────────────────────
  if ((await claimProduct(pi, productId)) === 'conflict') {
    console.error(`[stripe-webhook] DOUBLE-SELL PREVENTED: ${pi.id} paid for ${productId}, which is already taken`)
    await handleConflict(pi, productId)
    return
  }

  // ── b. Medusa order (bookkeeping; idempotent — completed carts are skipped) ───
  // Runs BEFORE drafting: Medusa rejects cart updates (buyer email/address) once
  // the product is unpublished. The DB claim above already blocks other buyers.
  if (pi.metadata.cart_id) {
    const { createOrderFromStripePayment } = await import('../../../../lib/medusa-order')
    await createOrderFromStripePayment(pi.metadata.cart_id, pi)
  }

  // ── c. Hide in Medusa (draft + zero inventory) ───────────────────────────────
  if (productId.startsWith('prod_')) {
    const { setProductStatus, zeroProductInventory } = await import('../../../../lib/medusa-admin')
    const drafted = await setProductStatus(productId, 'draft')
      .catch((err) => { console.error('[stripe-webhook] Medusa draft failed:', err); return false })
    if (!drafted) {
      // Claim is already recorded, so checkout is blocked; retry to fix visibility.
      throw new Error(`Failed to hide sold product ${productId} in Medusa`)
    }
    await zeroProductInventory(productId)
      .catch((err) => console.error('[stripe-webhook] inventory zero failed (non-fatal, product is drafted):', err))
  }

  // ── d. Sanity → sold ──────────────────────────────────────────────────────────
  await setStatusByMedusaId(productId, 'sold')
    .catch((err) => console.error('[stripe-webhook] Sanity status update failed:', err))

  // ── e. Bust Next.js data cache ─────────────────────────────────────────────────
  revalidateTag('products')
  revalidateTag(`product-${productId}`)

  console.log(`[stripe-webhook] payment_intent.succeeded processed: pi=${pi.id} product=${productId}`)
}
