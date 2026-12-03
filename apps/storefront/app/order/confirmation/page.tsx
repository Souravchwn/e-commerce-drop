import Link from 'next/link'
import Footer from '../../../components/Footer'
import { stripe } from '../../../lib/stripe'
import { getOrderByPI } from '../../../lib/orders'
import ClearCartOnMount from '../../../components/ClearCartOnMount'

export const metadata = { title: 'Order Confirmed' }
export const dynamic = 'force-dynamic'

type PaymentState = 'succeeded' | 'processing' | 'failed'

// Verify the payment server-side — never trust redirect_status from the URL alone.
async function getPaymentState(paymentIntentId?: string): Promise<PaymentState> {
  // Non-redirect flows (card without 3DS) navigate here after confirmPayment
  // resolved without error — treat as succeeded.
  if (!paymentIntentId) return 'succeeded'
  try {
    const pi = await stripe.paymentIntents.retrieve(paymentIntentId)
    if (pi.status === 'succeeded') return 'succeeded'
    if (pi.status === 'processing' || pi.status === 'requires_action') return 'processing'
    return 'failed'
  } catch {
    // Can't verify — show the cautious "processing" state rather than a false success
    return 'processing'
  }
}

export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: { payment_intent?: string }
}) {
  const state = await getPaymentState(searchParams.payment_intent)
  // The webhook records the order; it may land a moment after the redirect.
  const order = searchParams.payment_intent
    ? await getOrderByPI(searchParams.payment_intent).catch(() => null)
    : null

  const copy = {
    succeeded: {
      eyebrow: 'Order Confirmed',
      title:   'Thank you.',
      body:    'Your order has been received. You will be contacted once payment is verified and your piece is prepared for shipment.',
    },
    processing: {
      eyebrow: 'Payment Processing',
      title:   'Almost there.',
      body:    'Your payment is being processed. You will receive confirmation once it settles — no further action is needed.',
    },
    failed: {
      eyebrow: 'Payment Failed',
      title:   'Something went wrong.',
      body:    'Your payment could not be completed and you have not been charged. Please return to your cart and try again.',
    },
  }[state]

  return (
    <>
      <main className="min-h-[80vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full py-16">

          {/* Status mark */}
          <div className="w-10 h-10 bg-s-fg flex items-center justify-center mb-6">
            {state === 'failed' ? (
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M4 4l10 10M14 4L4 14" stroke="var(--bg)" strokeWidth="2" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M3 9l4 4 8-8" stroke="var(--bg)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>

          <p className="text-xs font-semibold uppercase tracking-widest text-s-red mb-2">
            {copy.eyebrow}
          </p>

          <h1 className="text-4xl font-black uppercase leading-none text-s-fg mb-4">
            {copy.title}
          </h1>

          <p className="text-sm text-s-muted leading-relaxed mb-6 max-w-sm">
            {copy.body}
          </p>

          {order && state !== 'failed' && (
            <p className="text-2xs font-mono text-s-muted border-t border-s-border pt-4 mb-6">
              Order #{order.number} · {order.product_title}
            </p>
          )}
          {state === 'succeeded' && <ClearCartOnMount />}

          <Link
            href={state === 'failed' ? '/cart' : '/'}
            className="inline-block bg-s-fg text-s-bg text-xs font-semibold uppercase tracking-widest px-8 py-3 hover:bg-s-red hover:text-white transition-colors duration-150"
          >
            {state === 'failed' ? 'Back to Cart' : 'Back to Shop'}
          </Link>
        </div>
      </main>
      <Footer />
    </>
  )
}
