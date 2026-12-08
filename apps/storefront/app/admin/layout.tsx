import { getAdmin, oneClickEnabled } from '../../lib/admin'
import { dashboardCounts } from '../../lib/admin-data'
import { adminLogoutAction } from './actions'
import AdminShell from './AdminShell'

export const metadata = { title: 'Owner area', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin()
  if (!admin) {
    // Login screen: no sidebar.
    return <div className="min-h-screen bg-s-bg -mt-11 flex items-center justify-center px-5 py-16">{children}</div>
  }
  const c = await dashboardCounts().catch(() => null)
  return (
    <AdminShell name={admin.name} badges={{ orders: c?.to_ship ?? 0, holds: c?.holds ?? 0 }} logout={adminLogoutAction}>
      {oneClickEnabled() && (
        <p role="note" className="mb-8 border border-s-red px-4 py-3 text-sm text-s-fg">
          <strong className="text-s-red">One-click sign-in is on.</strong> Anyone who opens /admin can get in without a password.
          Turn it off by removing ADMIN_ONE_CLICK in Vercel and redeploying.
        </p>
      )}
      {children}
    </AdminShell>
  )
}
