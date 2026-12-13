import Link from 'next/link'
import { requireAdmin } from '../../../lib/admin'
import { listAdminPieces, type AdminPiece } from '../../../lib/admin-data'
import Select from '../../../components/ui/Select'
import { H1, Empty, PieceStatus, Tabs, btn, field, money, th, td } from '../ui'

const FILTERS: Record<string, { label: string; test: (p: AdminPiece) => boolean }> = {
  '':     { label: 'All',      test: () => true },
  sale:   { label: 'On sale',  test: (p) => p.published && p.status === 'available' },
  hidden: { label: 'Hidden',   test: (p) => !p.published && p.status === 'available' },
  held:   { label: 'On hold',  test: (p) => p.status === 'reserved' || p.status === 'admin_hold' },
  sold:   { label: 'Sold',     test: (p) => p.status === 'sold' },
}

export default async function PiecesPage({ searchParams }: { searchParams: { show?: string; q?: string; drop?: string } }) {
  await requireAdmin()
  const all = await listAdminPieces()
  const show = searchParams.show && FILTERS[searchParams.show] ? searchParams.show : ''
  const q = (searchParams.q ?? '').trim().toLowerCase()
  const drop = searchParams.drop ?? ''

  const drops = Array.from(new Map(all.filter((p) => p.drop_id).map((p) => [p.drop_id as string, p.drop_title as string])))
  const inDrop = all.filter((p) => !drop || (drop === 'none' ? !p.drop_id : p.drop_id === drop))
  const pieces = inDrop.filter((p) => FILTERS[show].test(p)).filter((p) =>
    !q || [p.title, p.maker, p.category_title, p.drop_title].some((v) => v?.toLowerCase().includes(q)))

  return (
    <>
      <H1 action={{ href: '/admin/pieces/new', label: 'Add a piece' }} sub={`${all.length} pieces in the catalogue.`}>Pieces</H1>

      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <Tabs base="/admin/pieces" param="show" current={show} keep={{ q: searchParams.q, drop }}
          tabs={Object.entries(FILTERS).map(([value, f]) => ({ value, label: f.label, n: inDrop.filter(f.test).length }))} />
        <form action="/admin/pieces" method="get" role="search" className="flex flex-wrap gap-2">
          {show && <input type="hidden" name="show" value={show} />}
          <Select name="drop" defaultValue={drop} ariaLabel="Drop" submitOnChange className="min-w-[11rem] !py-2"
            options={[{ value: '', label: 'Every drop' }, ...drops.map(([id, title]) => ({ value: id, label: title })), { value: 'none', label: 'Not in a drop' }]} />
          <input type="search" name="q" defaultValue={searchParams.q} placeholder="Title, maker…" aria-label="Search pieces" className={`${field} w-48`} />
          <button className={btn}>Filter</button>
        </form>
      </div>

      {pieces.length === 0 ? <Empty>{all.length ? 'No pieces match.' : 'No pieces yet.'}</Empty> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-s-border">
              <tr>
                <th className={th}>Piece</th>
                <th className={`${th} hidden md:table-cell`}>Drop</th>
                <th className={`${th} hidden lg:table-cell`}>Category</th>
                <th className={`${th} text-right`}>Price</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-s-border">
              {pieces.map((p) => (
                <tr key={p.id} className="hover:bg-s-bg-sub">
                  <td className={td}>
                    <Link href={`/admin/pieces/${p.id}`} className="flex items-center gap-4 min-w-[14rem]">
                      {p.images[0]
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={p.images[0].url} alt="" className="w-12 h-12 object-cover bg-s-bg-sub" />
                        : <span className="w-12 h-12 bg-s-bg-sub" />}
                      <span className="min-w-0">
                        <span className="block font-serif text-lg leading-tight text-s-fg">{p.title}</span>
                        <span className="block text-xs text-s-muted">
                          {[p.lot_number != null && `Lot ${p.lot_number}`, p.maker].filter(Boolean).join(' · ') || ' '}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className={`${td} hidden md:table-cell text-s-muted`}>{p.drop_title ?? 'Not in a drop'}</td>
                  <td className={`${td} hidden lg:table-cell text-s-muted`}>{p.category_title ?? '—'}</td>
                  <td className={`${td} text-right tabular-nums text-s-fg`}>{money(p.price)}</td>
                  <td className={td}><PieceStatus status={p.status} published={p.published} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
