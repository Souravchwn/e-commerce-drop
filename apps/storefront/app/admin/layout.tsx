import { getAdmin } from '../../lib/admin'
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
      {children}
    </AdminShell>
  )
}
