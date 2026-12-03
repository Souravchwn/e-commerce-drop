import Link from 'next/link'
import { requireAdmin } from '../../../lib/admin'
import { listAdminDrops } from '../../../lib/admin-data'
import { H1, Empty, Pill, when } from '../ui'

export default async function DropsPage() {
  requireAdmin()
  const drops = await listAdminDrops()
  return (
    <>
      <H1 action={{ href: '/admin/drops/new', label: 'Plan a drop' }}>Drops</H1>
      {drops.length === 0 ? <Empty>No drops yet.</Empty> : (
        <ul className="divide-y divide-s-border border-y border-s-border">
          {drops.map((d) => {
            const odd = d.piece_count < 5 || d.piece_count > 7
            return (
              <li key={d.id}>
                <Link href={`/admin/drops/${d.id}`} className="py-4 flex flex-wrap items-baseline justify-between gap-3 hover:bg-s-bg-sub px-2 -mx-2 transition-colors">
                  <span className="font-serif text-2xl text-s-fg">
                    <span className="font-mono text-2xs text-s-muted mr-3">DROP {String(d.number).padStart(2, '0')}</span>{d.title}
                  </span>
                  <span className="flex items-center gap-3 text-sm text-s-muted">
                    {when(d.opens_at)}
                    <span>{d.piece_count} pieces ({d.published_count} shown)</span>
                    {odd && <Pill tone="warn">Aim for 5–7</Pill>}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
