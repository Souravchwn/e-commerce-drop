import { notFound } from 'next/navigation'
import ConfirmButton from '../../../../components/ui/ConfirmButton'
import { requireAdmin } from '../../../../lib/admin'
import { getAdminPiece, listAdminDrops, listAdminCategories } from '../../../../lib/admin-data'
import { deletePieceAction } from '../../actions'
import { PieceForm } from '../../forms'
import { H1, btn } from '../../ui'

export default async function EditPiece({ params, searchParams }: {
  params: { id: string }; searchParams: { saved?: string }
}) {
  await requireAdmin()
  const isNew = params.id === 'new'
  const [piece, drops, categories] = await Promise.all([
    isNew ? null : getAdminPiece(params.id),
    listAdminDrops(),
    listAdminCategories(),
  ])
  if (!isNew && !piece) notFound()

  const locked = piece && (piece.status === 'reserved' || piece.status === 'admin_hold')
    ? (piece.status === 'reserved' ? 'wire payment pending' : 'waiting for your decision (Wire holds)')
    : undefined

  return (
    <>
      <H1>{piece ? piece.title : 'New piece'}</H1>
      {searchParams.saved && <p className="mb-6 text-sm text-s-fg border-l-2 border-s-red pl-3">Saved. The website is updated.</p>}
      <PieceForm
        locked={locked}
        drops={drops.map((d) => ({ id: d.id, title: d.title }))}
        categories={categories.map((c) => ({ id: c.id, title: c.title }))}
        v={piece ? {
          id: piece.id, title: piece.title, price: piece.price, description: piece.description,
          images: piece.images.map((i) => (i.alt ? `${i.url} | ${i.alt}` : i.url)).join('\n'),
          dropId: piece.drop_id, categoryId: piece.category_id, published: piece.published, status: piece.status,
          weight: piece.weight_grams, length: piece.length_cm, width: piece.width_cm, height: piece.height_cm,
          hsCode: piece.hs_code, country: piece.country_of_origin, sortOrder: piece.sort_order,
          lotNumber: piece.lot_number, maker: piece.maker, makerDates: piece.maker_dates, period: piece.period,
          medium: piece.medium, provenance: piece.provenance, conditionReport: piece.condition_report,
          estimateLow: piece.estimate_low, estimateHigh: piece.estimate_high,
        } : { published: false, sortOrder: 0 }}
      />
      {piece && (
        <form action={deletePieceAction} className="mt-14 pt-6 border-t border-s-border">
          <input type="hidden" name="id" value={piece.id} />
          <ConfirmButton className={btn} busy="Removing…" danger confirmLabel="Remove piece" confirm={{ title: 'Remove this piece?', body: 'It disappears from the shop. If it ever had a buyer it is only hidden, never erased.' }}>Remove this piece</ConfirmButton>
          <p className="mt-2 text-xs text-s-muted">If it ever had a buyer it’s only hidden, never erased.</p>
        </form>
      )}
    </>
  )
}
