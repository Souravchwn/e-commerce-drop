import Link from 'next/link'
import { requireAdmin } from '../../lib/admin'
import {
  dashboardCounts, dashboardOverview, monthlySales, dropsAtAGlance, listContactMessages, pieceThumbs,
} from '../../lib/admin-data'
import { listOrders } from '../../lib/orders'
import FirstTimeGuide from '../../components/FirstTimeGuide'
import { H1, Card, Stat, Empty, OrderStatus, cents, day, when, th, td } from './ui'

const greeting = () => {
  const h = new Date().getUTCHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default async function AdminHome() {
  const me = await requireAdmin()
  const [c, o, months, drops, orders, messages] = await Promise.all([
    dashboardCounts(), dashboardOverview(), monthlySales(), dropsAtAGlance(), listOrders(6), listContactMessages(4),
  ])
  const thumbs = await pieceThumbs(orders.map((x) => x.product_id))
  const peak = Math.max(1, ...months.map((m) => Number(m.cents)))
  const first = me.breakGlass ? '' : `, ${me.name.split(' ')[0]}`

  const todo = [
    c.to_ship > 0 && { href: '/admin/orders?status=paid', text: `${c.to_ship} order${c.to_ship === 1 ? '' : 's'} to pack and ship` },
    c.holds > 0 && { href: '/admin/holds', text: `${c.holds} wire hold${c.holds === 1 ? '' : 's'} need${c.holds === 1 ? 's' : ''} your decision` },
    c.open_wires > 0 && { href: '/admin/holds', text: `${c.open_wires} bank wire${c.open_wires === 1 ? '' : 's'} on the way` },
    c.messages > 0 && { href: '/admin/people', text: `${c.messages} new message${c.messages === 1 ? '' : 's'} this week` },
  ].filter(Boolean) as { href: string; text: string }[]

  return (
    <>
      <FirstTimeGuide
        storageKey="gx_admin_guide"
        title="Welcome. Let’s set up your shop."
        text="A short guide takes you from an empty shop to your first sale in eight steps."
        href="/admin/guide"
        cta="Start the guide"
      />
      <H1 sub={todo.length ? 'Here is what needs you today.' : 'Nothing needs you right now.'}>{greeting()}{first}.</H1>

      {todo.length > 0 && (
        <ul className="mb-8 border border-s-red divide-y divide-s-border">
          {todo.map((t) => (
            <li key={t.text}>
              <Link href={t.href} className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm text-s-fg hover:bg-s-bg-sub">
                <span><span className="inline-block w-1.5 h-1.5 bg-s-red mr-3 align-middle" />{t.text}</span>
                <span aria-hidden="true" className="text-s-muted">→</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Sales, last 30 days" value={cents(o.revenue_30)} note={`${o.orders_30} order${o.orders_30 === 1 ? '' : 's'}`} href="/admin/orders" />
        <Stat label="Sales, all time" value={cents(o.revenue_all)} note={`${o.orders_all} order${o.orders_all === 1 ? '' : 's'}`} href="/admin/orders" />
        <Stat label="Pieces on sale" value={o.pieces_on_sale} note={`${o.pieces_sold} sold · ${o.pieces_hidden} hidden`} href="/admin/pieces" />
        <Stat label="Alert list" value={c.subscribers} note={`${o.customers} customer account${o.customers === 1 ? '' : 's'}`} href="/admin/people" />
      </div>

      <div className="mt-6 grid lg:grid-cols-[1.6fr,1fr] gap-6">
        <Card title="Sales by month">
          <div className="flex items-end gap-3 h-44" role="img" aria-label="Sales for the last six months">
            {months.map((m) => {
              const v = Number(m.cents)
              const label = new Date(m.month).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
              return (
                <div key={label} className="flex-1 h-full flex flex-col justify-end items-center gap-2" title={`${label}: ${cents(v)}, ${m.orders} orders`}>
                  <span className="text-2xs tabular-nums text-s-muted">{v ? cents(v) : ''}</span>
                  <div className="w-full bg-s-fg" style={{ height: `${Math.max(v ? 4 : 1, (v / peak) * 100)}%`, opacity: v ? 1 : 0.15 }} />
                  <span className="text-2xs uppercase tracking-[0.1em] text-s-muted">{label}</span>
                </div>
              )
            })}
          </div>
        </Card>

        <Card title="Drops">
          {[['Open now', drops.current], ['Next', drops.next]].map(([label, d]) => {
            const x = d as typeof drops.current
            return (
              <div key={label as string} className="py-3 first:pt-0 border-b border-s-border last:border-0">
                <p className="text-2xs font-semibold uppercase tracking-[0.15em] text-s-muted">{label as string}</p>
                {x ? (
                  <Link href={`/admin/drops/${x.id}`} className="block hover:opacity-70">
                    <p className="font-serif text-xl text-s-fg">Drop {x.number} · {x.title}</p>
                    <p className="text-xs text-s-muted">
                      {label === 'Next' ? `Opens ${when(x.opens_at)}` : `Opened ${day(x.opens_at)}`} · {x.pieces} pieces · {x.available} on sale · {x.sold} sold
                    </p>
                  </Link>
                ) : (
                  <p className="text-sm text-s-muted">{label === 'Next' ? <Link className="underline underline-offset-4" href="/admin/drops/new">Plan the next drop →</Link> : 'None open.'}</p>
                )}
              </div>
            )
          })}
        </Card>
      </div>

      <div className="mt-6 grid lg:grid-cols-[1.6fr,1fr] gap-6">
        <Card title="Latest orders" link={{ href: '/admin/orders', label: 'All orders' }}>
          {orders.length === 0 ? <Empty>No orders yet.</Empty> : (
            <div className="overflow-x-auto -mx-1 px-1">
              <table className="w-full text-sm">
                <thead><tr><th className={th}>Order</th><th className={th}>Piece</th><th className={`${th} text-right`}>Total</th><th className={th}>Status</th></tr></thead>
                <tbody className="divide-y divide-s-border">
                  {orders.map((x) => (
                    <tr key={x.id} className="hover:bg-s-bg-sub">
                      <td className={td}><Link href={`/admin/orders/${x.id}`} className="font-mono text-xs text-s-fg underline underline-offset-4">#{x.number}</Link><span className="block text-2xs text-s-muted">{day(x.created_at)}</span></td>
                      <td className={td}>
                        <span className="flex items-center gap-3">
                          {thumbs[x.product_id]
                            // eslint-disable-next-line @next/next/no-img-element
                            ? <img src={thumbs[x.product_id]} alt="" className="w-9 h-9 object-cover bg-s-bg-sub" />
                            : <span className="w-9 h-9 bg-s-bg-sub" />}
                          <span className="text-s-fg line-clamp-1">{x.product_title}</span>
                        </span>
                      </td>
                      <td className={`${td} text-right tabular-nums`}>{cents(x.amount_cents)}</td>
                      <td className={td}><OrderStatus status={x.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="Messages" link={{ href: '/admin/people', label: 'All' }}>
          {messages.length === 0 ? <p className="text-sm text-s-muted">No messages yet.</p> : (
            <ul className="divide-y divide-s-border">
              {messages.map((m) => (
                <li key={m.id} className="py-3 first:pt-0">
                  <p className="text-sm text-s-fg">{m.name} <span className="text-s-muted">· {m.topic}</span></p>
                  <p className="text-xs text-s-muted line-clamp-2">{m.message}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/admin/pieces/new" className="bg-s-fg text-s-bg px-5 py-3 text-xs font-semibold uppercase tracking-[0.2em] hover:opacity-80">Add a piece</Link>
        <Link href="/admin/drops/new" className="border border-s-fg text-s-fg px-5 py-3 text-xs font-semibold uppercase tracking-[0.2em] hover:bg-s-fg hover:text-s-bg">Plan a drop</Link>
        <Link href="/admin/settings" className="border border-s-border text-s-fg px-5 py-3 text-xs font-semibold uppercase tracking-[0.2em] hover:border-s-fg">Change site pictures</Link>
      </div>
    </>
  )
}
