import Link from 'next/link'
import { requireAdmin } from '../../../lib/admin'
import { listAdminPieces } from '../../../lib/admin-data'
import { H1, Empty, Pill, money } from '../ui'

export default async function PiecesPage() {
  requireAdmin()
  const pieces = await listAdminPieces()
  return (
    <>
      <H1 action={{ href: '/admin/pieces/new', label: 'Add a piece' }}>Pieces</H1>
      {pieces.length === 0 ? <Empty>No pieces yet.</Empty> : (
        <ul className="divide-y divide-s-border border-y border-s-border">
          {pieces.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/pieces/${p.id}`} className="py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-s-bg-sub px-2 -mx-2 transition-colors">
                <span className="flex items-center gap-4 min-w-0">
                  {p.images[0]
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={p.images[0].url} alt="" className="w-12 h-14 object-cover bg-s-bg-sub" />
                    : <span className="w-12 h-14 bg-s-bg-sub" />}
                  <span className="min-w-0">
                    <span className="block font-serif text-xl text-s-fg truncate">{p.title}</span>
                    <span className="block text-xs text-s-muted">{p.drop_title ?? 'No drop yet'}</span>
                  </span>
                </span>
                <span className="flex items-center gap-3 text-sm tabular-nums text-s-muted">
                  {money(p.price)}
                  {!p.published && <Pill>Hidden</Pill>}
                  {p.status === 'sold' && <Pill tone="good">Sold</Pill>}
                  {p.status === 'reserved' && <Pill tone="warn">Wire pending</Pill>}
                  {p.status === 'admin_hold' && <Pill tone="warn">Needs decision</Pill>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
