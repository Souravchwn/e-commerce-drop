import ConfirmButton from '../../../components/ui/ConfirmButton'
import { requireAdmin } from '../../../lib/admin'
import { listAdminCategories } from '../../../lib/admin-data'
import { saveCategoryAction, deleteCategoryAction } from '../actions'
import { CategoryImageForm } from '../forms'
import { H1, Empty, btn } from '../ui'

export default async function CategoriesPage() {
  await requireAdmin()
  const cats = await listAdminCategories()
  return (
    <>
      <H1>Categories</H1>
      <p className="text-sm text-s-muted max-w-xl mb-8">
        Group your pieces here. A category that has a picture and at least one piece on sale appears as a tile on the
        home page and links to its pieces in the collection. Categories without a picture stay private.
      </p>
      <form action={saveCategoryAction} className="flex gap-3 max-w-md mb-10">
        <input name="title" required maxLength={60} placeholder="New category, e.g. Bronze" className="flex-1 bg-transparent border border-s-border px-3 py-2.5 text-sm text-s-fg focus:outline-none focus:border-s-fg" />
        <button className={btn}>Add</button>
      </form>
      {cats.length === 0 ? <Empty>No categories yet.</Empty> : (
        <ul className="divide-y divide-s-border border-y border-s-border">
          {cats.map((c) => (
            <li key={c.id} className="py-6">
              <div className="flex items-center justify-between gap-4 mb-5">
                <span className="font-serif text-2xl text-s-fg">{c.title}</span>
                <span className="flex items-center gap-4 text-sm text-s-muted">
                  {c.piece_count} pieces
                  <form action={deleteCategoryAction}>
                    <input type="hidden" name="id" value={c.id} />
                    <ConfirmButton className="text-xs uppercase tracking-[0.15em] hover:opacity-70" busy="Deleting…" danger confirmLabel="Delete category" confirm={{ title: `Delete “${c.title}”?`, body: 'Pieces in it are kept and become uncategorised.' }}>Delete</ConfirmButton>
                  </form>
                </span>
              </div>
              <CategoryImageForm id={c.id} title={c.title} imageUrl={c.image_url} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
