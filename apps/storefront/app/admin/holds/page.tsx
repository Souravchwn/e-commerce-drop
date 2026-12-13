import ConfirmButton from '../../../components/ui/ConfirmButton'
import { requireAdmin } from '../../../lib/admin'
import { listWireHolds } from '../../../lib/admin-data'
import { releaseHoldAction } from '../actions'
import { H1, Empty, Pill, btn, money, when } from '../ui'

export default async function HoldsPage({ searchParams }: { searchParams: { released?: string; error?: string } }) {
  await requireAdmin()
  const holds = await listWireHolds()
  return (
    <>
      <H1>Wire holds</H1>
      <p className="text-sm text-s-muted max-w-2xl mb-8">
        A bank-wire buyer has 48 hours to pay. If the time runs out the piece stays hidden — it is never put back
        on sale by itself. Check your bank account first. Only press <strong className="text-s-fg">Release</strong> if
        the money did not arrive; that cancels their payment details and puts the piece back on sale.
      </p>
      {searchParams.released && <p className="mb-6 text-sm border-l-2 border-s-red pl-3">Released. The piece is back on sale.</p>}
      {searchParams.error && <p role="alert" className="mb-6 text-sm text-s-red border-l-2 border-s-red pl-3">{searchParams.error}</p>}

      {holds.length === 0 ? <Empty>Nothing waiting.</Empty> : (
        <ul className="divide-y divide-s-border border-y border-s-border">
          {holds.map((h) => (
            <li key={h.id} className="py-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-serif text-2xl text-s-fg">{h.product_title ?? h.product_id}</p>
                <p className="text-sm text-s-muted">
                  {h.price != null ? money(h.price) : ''} · {h.customer_email ?? 'no email'} · {h.status === 'admin_hold' ? 'expired' : 'expires'} {when(h.expires_at)}
                </p>
              </div>
              {h.status === 'admin_hold' ? (
                <form action={releaseHoldAction}>
                  <input type="hidden" name="id" value={h.id} />
                  <ConfirmButton className={btn} busy="Releasing…" danger confirmLabel="Release piece" confirm={{ title: 'Did the money arrive?', body: 'Release only if the wire did not arrive. This cancels the buyer’s payment details and puts the piece back on sale.' }}>Release (no money arrived)</ConfirmButton>
                </form>
              ) : <Pill>Waiting for the wire</Pill>}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
