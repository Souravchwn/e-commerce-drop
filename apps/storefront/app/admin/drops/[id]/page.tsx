import { notFound } from 'next/navigation'
import ConfirmButton from '../../../../components/ui/ConfirmButton'
import { requireAdmin } from '../../../../lib/admin'
import { getAdminDrop } from '../../../../lib/admin-data'
import { deleteDropAction } from '../../actions'
import { DropForm } from '../../forms'
import { H1, btn } from '../../ui'

export default async function EditDrop({ params }: { params: { id: string } }) {
  await requireAdmin()
  const isNew = params.id === 'new'
  const drop = isNew ? null : await getAdminDrop(params.id)
  if (!isNew && !drop) notFound()

  return (
    <>
      <H1>{drop ? drop.title : 'Plan a drop'}</H1>
      <DropForm
        v={drop ? {
          id: drop.id, title: drop.title, summary: drop.summary, coverUrl: drop.cover_url, heroUrl: drop.hero_url,
          opensAt: new Date(drop.opens_at).toISOString().slice(0, 16),
        } : {}}
      />
      {drop && (
        <>
          <p className="mt-10 text-sm text-s-muted">
            {drop.piece_count} pieces assigned. To add or remove pieces, open the piece and pick this drop.
          </p>
          <form action={deleteDropAction} className="mt-8 pt-6 border-t border-s-border">
            <input type="hidden" name="id" value={drop.id} />
            <ConfirmButton className={btn} busy="Deleting…" danger confirmLabel="Delete drop" confirm={{ title: 'Delete this drop?', body: 'Its pieces are kept and become unassigned. The drop itself cannot be restored.' }}>Delete this drop</ConfirmButton>
            <p className="mt-2 text-xs text-s-muted">Its pieces are kept, just unassigned.</p>
          </form>
        </>
      )}
    </>
  )
}
