import Link from 'next/link'
import { requireAdmin } from '../../lib/admin'
import { dashboardCounts } from '../../lib/admin-data'
import { H1 } from './ui'

export default async function AdminHome() {
  requireAdmin()
  const c = await dashboardCounts()

  const cards = [
    { href: '/admin/orders', n: c.to_ship,     label: 'orders to ship',         hot: c.to_ship > 0 },
    { href: '/admin/holds',  n: c.holds,       label: 'wire holds need a decision', hot: c.holds > 0 },
    { href: '/admin/holds',  n: c.open_wires,  label: 'wire payments awaited',  hot: false },
    { href: '/admin/people', n: c.subscribers, label: 'people on the alert list', hot: false },
    { href: '/admin/people', n: c.messages,    label: 'messages this week',     hot: false },
  ]

  return (
    <>
      <H1>Today</H1>
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((x) => (
          <li key={x.label}>
            <Link href={x.href} className={`block border p-6 hover:border-s-fg transition-colors ${x.hot ? 'border-s-red' : 'border-s-border'}`}>
              <p className={`font-serif text-6xl tabular-nums ${x.hot ? 'text-s-red' : 'text-s-fg'}`}>{x.n}</p>
              <p className="mt-2 text-sm text-s-muted">{x.label}</p>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-12 grid sm:grid-cols-2 gap-4 text-sm text-s-muted max-w-2xl">
        <p><Link href="/admin/pieces/new" className="text-s-fg underline underline-offset-4">Add a piece →</Link><br />Photos, price, story.</p>
        <p><Link href="/admin/drops/new" className="text-s-fg underline underline-offset-4">Plan a drop →</Link><br />Pick the opening time; the shop opens by itself.</p>
      </div>
    </>
  )
}
