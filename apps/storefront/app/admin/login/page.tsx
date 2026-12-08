import { redirect } from 'next/navigation'
import { isAdmin, oneClickEnabled, listAdminAccounts } from '../../../lib/admin'
import { oneClickLoginAction } from '../actions'
import { LoginForm } from '../forms'

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect('/admin')
  const oneClick = oneClickEnabled() ? await listAdminAccounts().catch(() => []) : []

  return (
    <div className="w-full max-w-sm">
      <p className="font-serif text-2xl text-s-fg">Galeria Xolo</p>
      <h1 className="mt-6 font-serif text-4xl text-s-fg">Owner sign in</h1>
      <p className="mt-2 mb-8 text-sm text-s-muted">For the people who run the gallery.</p>

      {oneClick.length > 0 && (
        <div className="mb-10">
          <ul className="space-y-2">
            {oneClick.map((a) => (
              <li key={a.id}>
                <form action={oneClickLoginAction}>
                  <input type="hidden" name="id" value={a.id} />
                  <button className="w-full flex items-center justify-between gap-4 border border-s-fg px-4 py-3 text-left hover:bg-s-fg hover:text-s-bg transition-colors group">
                    <span>
                      <span className="block text-sm font-semibold">Sign in as {a.name}</span>
                      <span className="block text-xs text-s-muted group-hover:text-s-bg/70 break-all">{a.email}</span>
                    </span>
                    <span aria-hidden="true">→</span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-s-muted">One-click sign-in is on (ADMIN_ONE_CLICK). Anyone with this page can use it.</p>
          <p className="mt-8 text-2xs font-semibold uppercase tracking-[0.18em] text-s-muted">Or with a password</p>
        </div>
      )}

      <LoginForm />
    </div>
  )
}
