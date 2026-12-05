import { requireAdmin } from '../../../lib/admin'
import { listOrders } from '../../../lib/orders'
import { shipOrderAction } from '../actions'
import { H1, Empty, Pill, btn, cents, when } from '../ui'

export default async function OrdersPage() {
  requireAdmin()
  const orders = await listOrders()
  return (
    <>
      <H1>Orders</H1>
      {orders.length === 0 ? <Empty>No orders yet.</Empty> : (
        <ul className="divide-y divide-s-border border-y border-s-border">
          {orders.map((o) => {
            const a = o.shipping_address
            return (
              <li key={o.id} className="py-5 grid md:grid-cols-[1.2fr,1fr,auto] gap-4 items-start">
                <div>
                  <p className="font-mono text-2xs text-s-muted">
                    ORDER #{o.number} · {when(o.created_at)} · {o.tier === 'wire' ? 'BANK WIRE' : 'CARD'}
                  </p>
                  <p className="font-serif text-2xl text-s-fg">{o.product_title}</p>
                  <p className="text-sm text-s-muted">{cents(o.amount_cents)} · {o.customer_email ?? 'no email'}</p>
                </div>
                <div className="text-sm text-s-fg">
                  {a ? (
                    <address className="not-italic">
                      {[a.name, a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(' '), a.state, a.country]
                        .filter(Boolean).map((l, i) => <span key={i} className="block">{l}</span>)}
                      {a.phone && <span className="block text-s-muted">{a.phone}</span>}
                    </address>
                  ) : <span className="text-s-muted">No address on file</span>}
                </div>
                <div className="md:text-right">
                  {o.status === 'paid' ? (
                    <form action={shipOrderAction} className="flex gap-2 md:justify-end">
                      <input type="hidden" name="id" value={o.id} />
                      <input name="tracking" placeholder="Tracking no." className="w-36 bg-transparent border border-s-border px-3 py-2 text-sm" />
                      <button className={btn}>Mark shipped</button>
                    </form>
                  ) : (
                    <>
                      <Pill tone="good">{o.status}</Pill>
                      {o.tracking && <p className="mt-1 text-xs text-s-muted">{o.tracking}</p>}
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
