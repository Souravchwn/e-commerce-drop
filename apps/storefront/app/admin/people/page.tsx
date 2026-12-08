import { requireAdmin } from '../../../lib/admin'
import { listAlertSubscribers, listContactMessages } from '../../../lib/admin-data'
import { H1, Empty, btn, when } from '../ui'

export default async function PeoplePage() {
  await requireAdmin()
  const [subs, messages] = await Promise.all([listAlertSubscribers(), listContactMessages()])
  const active = subs.filter((s) => !s.unsubscribed_at)

  return (
    <>
      <H1>Alerts &amp; messages</H1>

      <section className="mb-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
          <h2 className="font-serif text-3xl text-s-fg">Drop alert list <span className="text-s-muted text-xl">({active.length})</span></h2>
          <a href="/admin/people/export" className={btn}>Download as spreadsheet</a>
        </div>
        {active.length === 0 ? <Empty>Nobody yet.</Empty> : (
          <ul className="divide-y divide-s-border border-y border-s-border text-sm">
            {active.slice(0, 100).map((s) => (
              <li key={s.id} className="py-2.5 flex justify-between gap-4">
                <span className="text-s-fg break-all">{s.email}</span>
                <span className="text-s-muted whitespace-nowrap">{when(s.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
        {active.length > 100 && <p className="mt-2 text-xs text-s-muted">Showing the latest 100. The download has everyone.</p>}
      </section>

      <section>
        <h2 className="font-serif text-3xl text-s-fg mb-4">Messages</h2>
        {messages.length === 0 ? <Empty>No messages.</Empty> : (
          <ul className="divide-y divide-s-border border-y border-s-border">
            {messages.map((m) => (
              <li key={m.id} className="py-5">
                <p className="text-2xs font-mono text-s-muted">{m.topic.toUpperCase()} · {when(m.created_at)}</p>
                <p className="text-s-fg">
                  {m.name} · <a className="underline underline-offset-4" href={`mailto:${m.email}`}>{m.email}</a>
                </p>
                <p className="mt-2 text-sm text-s-muted whitespace-pre-wrap">{m.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
