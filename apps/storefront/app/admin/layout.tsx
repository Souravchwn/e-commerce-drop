import Link from 'next/link'
import { isAdmin } from '../../lib/admin'
import { adminLogoutAction } from './actions'

export const metadata = { title: 'Owner area', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

const NAV = [
  ['/admin', 'Today'],
  ['/admin/orders', 'Orders'],
  ['/admin/holds', 'Wire holds'],
  ['/admin/pieces', 'Pieces'],
  ['/admin/drops', 'Drops'],
  ['/admin/categories', 'Categories'],
  ['/admin/settings', 'Site settings'],
  ['/admin/people', 'Alerts & messages'],
] as const

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const signedIn = isAdmin()
  return (
    <div className="min-h-screen bg-s-bg">
      <div className="max-w-[1100px] mx-auto px-5 sm:px-10 pt-28 pb-24">
        {signedIn && (
          <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-s-border pb-4 mb-10 text-xs font-semibold uppercase tracking-[0.18em]">
            {NAV.map(([href, label]) => (
              <Link key={href} href={href} className="text-s-muted hover:text-s-fg transition-colors">{label}</Link>
            ))}
            <form action={adminLogoutAction} className="ml-auto">
              <button className="text-s-muted hover:opacity-70 transition-colors">Log out</button>
            </form>
          </nav>
        )}
        {children}
      </div>
    </div>
  )
}
