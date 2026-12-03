import { requireAdmin } from '../../../lib/admin'
import { listAdminCategories } from '../../../lib/admin-data'
import { saveCategoryAction, deleteCategoryAction } from '../actions'
import { H1, Empty, btn } from '../ui'

export default async function CategoriesPage() {
  requireAdmin()
  const cats = await listAdminCategories()
  return (
    <>
      <H1>Categories</H1>
      <p className="text-sm text-s-muted max-w-xl mb-8">
        For your own organising only. The website doesn’t show categories, since each drop is just 5–7 pieces.
      </p>
      <form action={saveCategoryAction} className="flex gap-3 max-w-md mb-10">
        <input name="title" required maxLength={60} placeholder="New category, e.g. Bronze" className="flex-1 bg-transparent border border-s-border px-3 py-2.5 text-sm text-s-fg focus:outline-none focus:border-s-fg" />
        <button className={btn}>Add</button>
      </form>
      {cats.length === 0 ? <Empty>No categories yet.</Empty> : (
        <ul className="divide-y divide-s-border border-y border-s-border">
          {cats.map((c) => (
            <li key={c.id} className="py-3 flex items-center justify-between gap-4">
              <span className="font-serif text-xl text-s-fg">{c.title}</span>
              <span className="flex items-center gap-4 text-sm text-s-muted">
                {c.piece_count} pieces
                <form action={deleteCategoryAction}>
                  <input type="hidden" name="id" value={c.id} />
                  <button className="text-xs uppercase tracking-[0.15em] hover:text-s-red">Delete</button>
                </form>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
