import ConfirmButton from '../../../components/ui/ConfirmButton'
import { requireAdmin, listAdminAccounts } from '../../../lib/admin'
import { removeAdminAction } from '../actions'
import { AddAdminForm, ChangePasswordForm } from '../forms'
import { H1, Card, Empty, btn, when } from '../ui'

export default async function TeamPage({ searchParams }: { searchParams: { error?: string; removed?: string } }) {
  const me = await requireAdmin()
  const accounts = await listAdminAccounts()

  return (
    <>
      <H1 sub="Everyone who can sign in to this owner area. Each person has their own email and password.">Logins</H1>
      {searchParams.error && <p role="alert" className="mb-6 text-sm text-s-red border-l-2 border-s-red pl-3">{searchParams.error}</p>}
      {searchParams.removed && <p className="mb-6 text-sm border-l-2 border-s-fg pl-3">Login removed. That person is signed out.</p>}

      <Card title={`People (${accounts.length})`}>
        {accounts.length === 0 ? <Empty>No logins yet. Add one below.</Empty> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-2xs uppercase tracking-[0.15em] text-s-muted">
                <th className="py-2 font-semibold">Name</th>
                <th className="py-2 font-semibold">Email</th>
                <th className="py-2 font-semibold hidden sm:table-cell">Last signed in</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-s-border">
              {accounts.map((a) => (
                <tr key={a.id}>
                  <td className="py-3 text-s-fg">{a.name}{a.id === me.id && <span className="ml-2 text-xs text-s-muted">(you)</span>}</td>
                  <td className="py-3 text-s-muted break-all">{a.email}</td>
                  <td className="py-3 text-s-muted hidden sm:table-cell">{a.last_login_at ? when(a.last_login_at) : 'Never'}</td>
                  <td className="py-3 text-right">
                    {a.id !== me.id && (
                      <form action={removeAdminAction}>
                        <input type="hidden" name="id" value={a.id} />
                        <ConfirmButton className={btn} busy="Removing…" danger confirmLabel="Remove login" confirm={{ title: `Remove ${a.name}?`, body: 'They will be signed out and can no longer open the owner area.' }}>Remove</ConfirmButton>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <div className="mt-6 grid lg:grid-cols-2 gap-6">
        <Card title="Add a login">
          <AddAdminForm />
        </Card>
        <Card title="Change your password">
          {me.breakGlass
            ? <p className="text-sm text-s-muted">You signed in with the master password. It is changed in Vercel (ADMIN_PASSWORD). Add yourself a login on the left and use that instead.</p>
            : <ChangePasswordForm />}
        </Card>
      </div>
    </>
  )
}
