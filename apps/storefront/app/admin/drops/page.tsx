import Link from 'next/link'
import { requireAdmin } from '../../../lib/admin'
import { listAdminDrops } from '../../../lib/admin-data'
import { H1, Empty, Pill, when, th, td } from '../ui'

export default async function DropsPage() {
  await requireAdmin()
  const drops = await listAdminDrops()
  const now = Date.now()
  // The open drop is the most recent one that has opened.
  const openId = drops.find((d) => new Date(d.opens_at).getTime() <= now)?.id

  return (
    <>
      <H1 action={{ href: '/admin/drops/new', label: 'Plan a drop' }} sub="A drop opens by itself at its time. Aim for 5 to 7 pieces.">Drops</H1>
      {drops.length === 0 ? <Empty>No drops yet.</Empty> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-s-border">
              <tr>
                <th className={th}>Drop</th>
                <th className={th}>Opens</th>
                <th className={`${th} text-right`}>Pieces</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-s-border">
              {drops.map((d) => {
                const upcoming = new Date(d.opens_at).getTime() > now
                const odd = d.piece_count < 5 || d.piece_count > 7
                return (
                  <tr key={d.id} className="hover:bg-s-bg-sub">
                    <td className={td}>
                      <Link href={`/admin/drops/${d.id}`} className="flex items-center gap-4 min-w-[14rem]">
                        {d.cover_url
                          // eslint-disable-next-line @next/next/no-img-element
                          ? <img src={d.cover_url} alt="" className="w-14 h-10 object-cover bg-s-bg-sub" />
                          : <span className="w-14 h-10 bg-s-bg-sub" />}
                        <span>
                          <span className="block font-mono text-2xs text-s-muted">DROP {String(d.number).padStart(2, '0')}</span>
                          <span className="block font-serif text-lg leading-tight text-s-fg">{d.title}</span>
                        </span>
                      </Link>
                    </td>
                    <td className={`${td} text-s-muted whitespace-nowrap`}>{when(d.opens_at)}</td>
                    <td className={`${td} text-right tabular-nums text-s-fg whitespace-nowrap`}>
                      {d.piece_count} <span className="text-s-muted">({d.published_count} shown)</span>
                    </td>
                    <td className={td}>
                      <span className="flex flex-wrap gap-1.5">
                        {upcoming ? <Pill>Upcoming</Pill> : d.id === openId ? <Pill tone="good">Open</Pill> : <Pill tone="muted">Past</Pill>}
                        {upcoming && odd && <Pill tone="warn">Aim for 5–7</Pill>}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
