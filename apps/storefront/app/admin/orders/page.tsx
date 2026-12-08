import Link from 'next/link'
import { requireAdmin } from '../../../lib/admin'
import { pieceThumbs } from '../../../lib/admin-data'
import { searchOrders, orderStatusCounts } from '../../../lib/orders'
import { H1, Empty, OrderStatus, Tabs, SearchBox, cents, day, th, td } from '../ui'

export default async function OrdersPage({ searchParams }: { searchParams: { status?: string; q?: string } }) {
  await requireAdmin()
  const status = searchParams.status ?? ''
  const q = searchParams.q ?? ''
  const [orders, counts] = await Promise.all([searchOrders({ status, q }), orderStatusCounts()])
  const thumbs = await pieceThumbs(orders.map((o) => o.product_id))
  const total = Object.values(counts).reduce((a, b) => a + b, 0)

  return (
    <>
      <H1 sub="Every paid order. Open one to see the address and mark it shipped.">Orders</H1>

      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <Tabs base="/admin/orders" param="status" current={status} keep={{ q }} tabs={[
          { value: '', label: 'All', n: total },
          { value: 'paid', label: 'To ship', n: counts.paid ?? 0 },
          { value: 'shipped', label: 'Shipped', n: counts.shipped ?? 0 },
          { value: 'delivered', label: 'Delivered', n: counts.delivered ?? 0 },
          { value: 'refunded', label: 'Refunded', n: counts.refunded ?? 0 },
        ]} />
        <SearchBox action="/admin/orders" q={q} placeholder="Order no., piece, email…" hidden={{ status }} />
      </div>

      {orders.length === 0 ? <Empty>{q || status ? 'No orders match.' : 'No orders yet.'}</Empty> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-s-border">
              <tr>
                <th className={th}>Order</th>
                <th className={th}>Piece</th>
                <th className={`${th} hidden md:table-cell`}>Customer</th>
                <th className={`${th} hidden sm:table-cell`}>Paid by</th>
                <th className={`${th} text-right`}>Total</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-s-border">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-s-bg-sub">
                  <td className={td}>
                    <Link href={`/admin/orders/${o.id}`} className="font-mono text-xs text-s-fg underline underline-offset-4">#{o.number}</Link>
                    <span className="block text-2xs text-s-muted whitespace-nowrap">{day(o.created_at)}</span>
                  </td>
                  <td className={td}>
                    <Link href={`/admin/orders/${o.id}`} className="flex items-center gap-3 min-w-[12rem]">
                      {thumbs[o.product_id]
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={thumbs[o.product_id]} alt="" className="w-10 h-10 object-cover bg-s-bg-sub" />
                        : <span className="w-10 h-10 bg-s-bg-sub" />}
                      <span className="text-s-fg line-clamp-2">{o.product_title}</span>
                    </Link>
                  </td>
                  <td className={`${td} hidden md:table-cell`}>
                    <span className="block text-s-fg">{o.customer_name ?? '—'}</span>
                    <span className="block text-xs text-s-muted break-all">{o.customer_email ?? 'no email'}</span>
                  </td>
                  <td className={`${td} hidden sm:table-cell text-s-muted`}>{o.tier === 'wire' ? 'Bank wire' : 'Card'}</td>
                  <td className={`${td} text-right tabular-nums text-s-fg`}>{cents(o.amount_cents)}</td>
                  <td className={td}><OrderStatus status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
