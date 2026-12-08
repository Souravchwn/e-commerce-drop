'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

// Stroke icons, 20px grid, drawn for this panel.
const ICONS = {
  home:     'M3 10.5 10 4l7 6.5V17a1 1 0 0 1-1 1h-4v-5H8v5H4a1 1 0 0 1-1-1z',
  orders:   'M4 5h12l-1.2 9.2a1 1 0 0 1-1 .8H6.2a1 1 0 0 1-1-.8zM7 5a3 3 0 0 1 6 0',
  holds:    'M10 3.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM10 6.5V10l2.5 1.5',
  pieces:   'M4 4h12v12H4zM4 13l3.5-3.5 3 3L13 10l3 3',
  drops:    'M4 6h12M4 6v10h12V6M4 6l1.5-2.5h9L16 6M8 10h4',
  cats:     'M4 4h5v5H4zM11 4h5v5h-5zM4 11h5v5H4zM11 11h5v5h-5z',
  settings: 'M10 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4',
  people:   'M7.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM2.5 16c0-2.8 2.2-4.5 5-4.5s5 1.7 5 4.5M13 4.2a2.5 2.5 0 0 1 0 4.6M15 11.8c1.5.5 2.5 1.9 2.5 4.2',
  team:     'M10 2.5 4 5v4.5c0 3.7 2.6 6.7 6 8 3.4-1.3 6-4.3 6-8V5zM7.5 10l1.8 1.8 3.2-3.3',
  site:     'M11 4h5v5M16 4l-7 7M8 5H4v11h11v-4',
  out:      'M8 4H4v12h4M12 7l3 3-3 3M15 10H8',
  menu:     'M3 6h14M3 10h14M3 14h14',
  guide:    'M10 3.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM8 8a2 2 0 1 1 3 1.7c-.6.4-1 .8-1 1.6M10 13.6v.1',
} as const

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d={d} />
    </svg>
  )
}

type Item = { href: string; label: string; icon: keyof typeof ICONS; badge?: number; hot?: boolean }

export default function AdminShell({ children, name, badges, logout }: {
  children: React.ReactNode
  name: string
  badges: { orders: number; holds: number }
  logout: () => Promise<void>
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])

  const groups: { title: string; items: Item[] }[] = [
    { title: 'Sell', items: [
      { href: '/admin',        label: 'Dashboard',  icon: 'home' },
      { href: '/admin/orders', label: 'Orders',     icon: 'orders', badge: badges.orders },
      { href: '/admin/holds',  label: 'Wire holds', icon: 'holds',  badge: badges.holds, hot: true },
    ] },
    { title: 'Catalogue', items: [
      { href: '/admin/pieces',     label: 'Pieces',     icon: 'pieces' },
      { href: '/admin/drops',      label: 'Drops',      icon: 'drops' },
      { href: '/admin/categories', label: 'Categories', icon: 'cats' },
    ] },
    { title: 'Site', items: [
      { href: '/admin/settings', label: 'Site settings',     icon: 'settings' },
      { href: '/admin/people',   label: 'Alerts & messages', icon: 'people' },
      { href: '/admin/team',     label: 'Logins',            icon: 'team' },
      { href: '/admin/guide',    label: 'Owner guide',       icon: 'guide' },
    ] },
  ]

  const active = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href))

  const nav = (
    <nav className="flex flex-col h-full">
      <Link href="/admin" className="block px-5 pt-6 pb-8">
        <span className="block font-serif text-2xl leading-none text-s-fg">Galeria Xolo</span>
        <span className="block mt-1.5 text-2xs uppercase tracking-[0.18em] text-s-muted">Owner area</span>
      </Link>
      <div className="flex-1 overflow-y-auto px-3 space-y-7">
        {groups.map((g) => (
          <div key={g.title}>
            <p className="px-2 mb-2 text-2xs font-semibold uppercase tracking-[0.18em] text-s-muted">{g.title}</p>
            <ul className="space-y-0.5">
              {g.items.map((it) => {
                const on = active(it.href)
                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      aria-current={on ? 'page' : undefined}
                      className={`flex items-center gap-3 px-2 py-2 text-sm transition-colors ${
                        on ? 'bg-s-fg text-s-bg' : 'text-s-fg hover:bg-s-bg-sub'
                      }`}
                    >
                      <Icon d={ICONS[it.icon]} />
                      <span className="flex-1">{it.label}</span>
                      {!!it.badge && (
                        <span className={`min-w-[1.5rem] text-center px-1.5 py-0.5 text-2xs font-semibold tabular-nums ${
                          it.hot ? 'bg-s-red text-white' : on ? 'bg-s-bg text-s-fg' : 'bg-s-fg text-s-bg'
                        }`}>{it.badge}</span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-s-border px-3 py-4 space-y-0.5">
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 px-2 py-2 text-sm text-s-fg hover:bg-s-bg-sub">
          <Icon d={ICONS.site} /> View the website
        </a>
        <form action={logout}>
          <button className="w-full flex items-center gap-3 px-2 py-2 text-sm text-s-fg hover:bg-s-bg-sub text-left">
            <Icon d={ICONS.out} /> Log out
          </button>
        </form>
        <p className="px-2 pt-2 text-xs text-s-muted truncate" title={name}>Signed in as {name}</p>
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen bg-s-bg -mt-11 lg:pl-64">
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 border-r border-s-border bg-s-bg z-30">{nav}</aside>

      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-s-border bg-s-bg px-4 h-14">
        <button onClick={() => setOpen(true)} className="p-2 -ml-2 text-s-fg" aria-label="Open menu"><Icon d={ICONS.menu} /></button>
        <span className="font-serif text-lg text-s-fg">Owner area</span>
        <span className="w-8" />
      </div>
      {open && (
        <div className="lg:hidden fixed inset-0 z-40">
          <button className="absolute inset-0 bg-black/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-s-bg border-r border-s-border">{nav}</aside>
        </div>
      )}

      <main className="max-w-[1200px] mx-auto px-5 sm:px-10 pt-8 lg:pt-12 pb-24">{children}</main>
    </div>
  )
}
