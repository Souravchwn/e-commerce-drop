import Link from 'next/link'
import { notFound } from 'next/navigation'
import ConfirmButton from '../../../../components/ui/ConfirmButton'
import { requireAdmin } from '../../../../lib/admin'
import { pieceThumbs } from '../../../../lib/admin-data'
import { getOrder } from '../../../../lib/orders'
import { shipOrderAction, deliveredOrderAction, trackingOrderAction } from '../../actions'
import { Card, OrderStatus, btn, btnSolid, cents, field, when } from '../../ui'

export default async function OrderPage({ params }: { params: { id: string } }) {
  await requireAdmin()
  const o = await getOrder(params.id)
  if (!o) notFound()
  const thumb = (await pieceThumbs([o.product_id]))[o.product_id]
  const a = o.shipping_address
  const test = (process.env.STRIPE_SECRET_KEY ?? '').startsWith('sk_test')
  const stripeUrl = `https://dashboard.stripe.com/${test ? 'test/' : ''}payments/${o.stripe_pi_id}`

  const steps = [
    { label: 'Paid', at: o.created_at, done: true },
    { label: 'Shipped', at: o.shipped_at, done: o.status === 'shipped' || o.status === 'delivered' },
    { label: 'Delivered', at: null, done: o.status === 'delivered' },
  ]

  return (
    <>
      <Link href="/admin/orders" className="text-xs uppercase tracking-[0.15em] text-s-muted hover:text-s-fg">← Orders</Link>
      <div className="mt-3 mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl sm:text-5xl text-s-fg">Order #{o.number}</h1>
          <p className="mt-2 text-sm text-s-muted">{when(o.created_at)} · {o.tier === 'wire' ? 'Bank wire' : 'Card'} · {cents(o.amount_cents)} {o.currency.toUpperCase()}</p>
        </div>
        <OrderStatus status={o.status} />
      </div>

      <ol className="mb-8 grid grid-cols-3 border border-s-border">
        {steps.map((s, i) => (
          <li key={s.label} className={`p-4 ${i ? 'border-l border-s-border' : ''} ${s.done ? '' : 'opacity-40'}`}>
            <p className="text-2xs font-semibold uppercase tracking-[0.15em] text-s-muted">{i + 1}. {s.label}</p>
            <p className="mt-1 text-sm text-s-fg">{s.done ? (s.at ? when(s.at) : 'Done') : 'Not yet'}</p>
          </li>
        ))}
      </ol>

      <div className="grid lg:grid-cols-[1.4fr,1fr] gap-6">
        <div className="space-y-6">
          <Card title="Piece">
            <div className="flex gap-5 items-start">
              {thumb
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={thumb} alt="" className="w-28 h-28 object-cover bg-s-bg-sub" />
                : <span className="w-28 h-28 bg-s-bg-sub" />}
              <div className="min-w-0">
                <p className="font-serif text-2xl text-s-fg">{o.product_title}</p>
                <p className="mt-1 text-sm text-s-muted tabular-nums">{cents(o.amount_cents)}</p>
                <p className="mt-3 flex flex-wrap gap-4 text-xs uppercase tracking-[0.12em]">
                  <Link href={`/admin/pieces/${o.product_id}`} className="underline underline-offset-4 text-s-fg">Edit piece</Link>
                  {o.product_slug && <a href={`/products/${o.product_slug}`} target="_blank" rel="noreferrer" className="underline underline-offset-4 text-s-muted">On the website</a>}
                </p>
              </div>
            </div>
          </Card>

          <Card title={o.status === 'paid' ? 'Ship it' : 'Delivery'}>
            {o.status === 'paid' && (
              <form action={shipOrderAction} className="space-y-3">
                <input type="hidden" name="id" value={o.id} />
                <label htmlFor="tracking" className="block text-sm text-s-muted">Pack the piece, book the courier, then add the tracking number (optional) and press the button. The status changes to Shipped.</label>
                <div className="flex flex-wrap gap-2">
                  <input id="tracking" name="tracking" placeholder="Tracking number" maxLength={200} className={`${field} flex-1 min-w-[12rem]`} />
                  <ConfirmButton className={btnSolid} busy="Saving…">Mark as shipped</ConfirmButton>
                </div>
              </form>
            )}
            {(o.status === 'shipped' || o.status === 'delivered') && (
              <div className="space-y-5">
                <form action={trackingOrderAction} className="space-y-2">
                  <input type="hidden" name="id" value={o.id} />
                  <label htmlFor="tracking" className="block text-2xs font-semibold uppercase tracking-[0.15em] text-s-muted">Tracking number</label>
                  <div className="flex flex-wrap gap-2">
                    <input id="tracking" name="tracking" defaultValue={o.tracking ?? ''} maxLength={200} className={`${field} flex-1 min-w-[12rem]`} />
                    <ConfirmButton className={btn} busy="Saving…">Save</ConfirmButton>
                  </div>
                </form>
                {o.status === 'shipped' && (
                  <form action={deliveredOrderAction}>
                    <input type="hidden" name="id" value={o.id} />
                    <ConfirmButton className={btnSolid} busy="Saving…" confirmLabel="Mark delivered" confirm={{ title: 'Mark as delivered?', body: 'Only do this once the courier confirms delivery.' }}>Mark as delivered</ConfirmButton>
                  </form>
                )}
              </div>
            )}
            {o.status === 'refunded' && <p className="text-sm text-s-muted">This order was refunded. Nothing to ship.</p>}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Customer">
            <p className="text-s-fg">{o.customer_name ?? 'No name given'}</p>
            {o.customer_email
              ? <a href={`mailto:${o.customer_email}?subject=${encodeURIComponent(`Your order #${o.number}`)}`} className="text-sm text-s-fg underline underline-offset-4 break-all">{o.customer_email}</a>
              : <p className="text-sm text-s-muted">No email</p>}
            <p className="mt-2 text-xs text-s-muted">{o.customer_id ? 'Has an account' : 'Checked out as a guest'}</p>
          </Card>

          <Card title="Ship to">
            {a ? (
              <address className="not-italic text-sm text-s-fg leading-relaxed">
                {[a.name, a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(' '), a.state, a.country]
                  .filter(Boolean).map((l, i) => <span key={i} className="block">{l}</span>)}
                {a.phone && <span className="block mt-1 text-s-muted">{a.phone}</span>}
              </address>
            ) : <p className="text-sm text-s-muted">No address on file. Email the customer to ask for one.</p>}
          </Card>

          <Card title="Payment">
            <dl className="text-sm grid grid-cols-[auto,1fr] gap-x-4 gap-y-1.5">
              <dt className="text-s-muted">Method</dt><dd className="text-s-fg">{o.tier === 'wire' ? 'Bank wire' : 'Card / Apple Pay / Google Pay'}</dd>
              <dt className="text-s-muted">Amount</dt><dd className="text-s-fg tabular-nums">{cents(o.amount_cents)}</dd>
              <dt className="text-s-muted">Stripe</dt><dd className="font-mono text-xs break-all text-s-muted">{o.stripe_pi_id}</dd>
            </dl>
            <a href={stripeUrl} target="_blank" rel="noreferrer" className={`${btn} inline-block mt-4`}>Open in Stripe</a>
            <p className="mt-2 text-xs text-s-muted">Refunds are made in Stripe.</p>
          </Card>
        </div>
      </div>
    </>
  )
}
