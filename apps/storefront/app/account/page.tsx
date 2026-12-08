import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCustomer, getCustomerOrders } from '../../lib/customer'
import { isSubscribed } from '../../lib/alerts'
import { logOutAction, setAlertsAction } from './actions'
import FirstTimeGuide from '../../components/FirstTimeGuide'
import PageShell from '../../components/PageShell'

export const metadata = { title: 'Account' }
export const dynamic = 'force-dynamic'

export default async function AccountPage() {
  const customer = await getCustomer()
  if (!customer) redirect('/account/login?next=/account')

  const [orders, alertsOn] = await Promise.all([
    getCustomerOrders(customer.id),
    isSubscribed(customer.email).catch(() => false),
  ])
  const name = [customer.first_name, customer.last_name].filter(Boolean).join(' ')

  return (
    <PageShell
      title={
        customer.first_name
          ? <>Hello, <span className="italic">{customer.first_name}</span>.</>
          : <>Hello.</>
      }
      width="wide"
    >
      <FirstTimeGuide
        storageKey="gx_customer_guide"
        title="Welcome to Galería Xolo."
        text="Learn how drops, payment and delivery work before your first purchase."
        href="/guide"
        cta="How it works"
      />
      <div className="grid lg:grid-cols-[1fr,1.4fr] gap-14">
        <div className="space-y-10">
          <div>
            <h2 className="font-serif text-3xl text-s-fg mb-4">Details</h2>
            <dl className="divide-y divide-s-border border-y border-s-border text-sm">
              {name && (
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-s-muted">Name</dt>
                  <dd className="text-s-fg">{name}</dd>
                </div>
              )}
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-s-muted">Email</dt>
                <dd className="text-s-fg break-all">{customer.email}</dd>
              </div>
            </dl>
          </div>

          <div>
            <h2 className="font-serif text-3xl text-s-fg mb-2">Drop alerts</h2>
            <p className="text-sm text-s-muted mb-4">
              {alertsOn ? 'You’ll get an email before each drop opens.' : 'You’re not getting drop alerts.'}
            </p>
            <form action={setAlertsAction}>
              {!alertsOn && <input type="hidden" name="alerts" value="on" />}
              <button className="border border-s-fg px-5 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-s-fg hover:bg-s-fg hover:text-s-bg transition-colors duration-300">
                {alertsOn ? 'Turn off alerts' : 'Turn on alerts'}
              </button>
            </form>
          </div>

          <form action={logOutAction}>
            <button className="text-xs font-semibold uppercase tracking-[0.2em] text-s-muted hover:opacity-70 transition-colors">
              Log out
            </button>
          </form>
        </div>

        <div>
          <h2 className="font-serif text-3xl text-s-fg mb-4">Orders</h2>
          {orders.length === 0 ? (
            <div className="border-y border-s-border py-10">
              <p className="font-serif text-2xl italic text-s-muted">No orders yet.</p>
              <p className="mt-2 text-sm text-s-muted">Pieces you buy while logged in will appear here.</p>
              <Link href="/drops" className="mt-6 inline-block text-xs font-semibold uppercase tracking-[0.2em] text-s-fg hover:opacity-70">
                See the next drop →
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-s-border border-y border-s-border">
              {orders.map((o) => (
                <li key={o.id} className="py-4 flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <p className="font-mono text-2xs text-s-muted">
                      ORDER #{o.number} · {o.status.toUpperCase()}
                    </p>
                    <p className="font-serif text-xl text-s-fg">{o.product_title}</p>
                    {o.tracking && <p className="text-2xs text-s-muted mt-1">Tracking: {o.tracking}</p>}
                  </div>
                  <p className="text-sm text-s-muted tabular-nums">
                    {new Date(o.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    <span className="mx-2">·</span>
                    <span className="text-s-fg font-semibold">
                      {(o.amount_cents / 100).toLocaleString('en-US', { style: 'currency', currency: o.currency.toUpperCase(), maximumFractionDigits: 0 })}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </PageShell>
  )
}
