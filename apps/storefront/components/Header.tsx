'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import ThemeToggle from './ThemeToggle'
import Logo, { BRAND } from './brand/Logo'

type NavItem = { href: string; label: string; live?: boolean }

/** Main navigation. "Shop" only appears while a drop is open. */
function mainNav(shopOpen: boolean): NavItem[] {
  return [
    { href: '/drops',      label: 'Drops', live: shopOpen },
    { href: '/collection', label: 'Collection' },
    { href: '/news',       label: 'News'     },
    { href: '/about',      label: 'About'    },
    { href: '/contact',    label: 'Contact'  },
  ]
}

const MORE: NavItem[] = [
  { href: '/alerts',  label: 'Drop alerts'   },
  { href: '/terms',   label: 'Terms of sale' },
  { href: '/privacy', label: 'Privacy policy' },
]

/** Readable flag cookie set at log in; the session itself is httpOnly. */
function useSignedIn() {
  const pathname = usePathname()
  const [signedIn, setSignedIn] = useState(false)
  useEffect(() => {
    setSignedIn(document.cookie.split('; ').some((c) => c === 'gx_signed_in=1'))
  }, [pathname])
  return signedIn
}

export default function Header({ shopOpen }: { shopOpen: boolean }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const signedIn = useSignedIn()
  const nav = mainNav(shopOpen)

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  // The owner area has its own sidebar.
  if (pathname.startsWith('/admin')) return null

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 h-11 bg-s-bg border-b border-s-border flex items-center">
        <Link href="/" className="flex-shrink-0 pl-4 pr-2 h-full flex items-center" aria-label={`${BRAND} home`}>
          <Logo />
        </Link>

        <nav className="hidden lg:flex items-center justify-center absolute left-1/2 -translate-x-1/2" aria-label="Main navigation">
          {nav.map(({ href, label, live }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? 'page' : undefined}
              className={[
                'relative h-11 flex items-center gap-1.5 px-4 font-type text-[11px] font-bold uppercase tracking-[0.06em] whitespace-nowrap transition-colors duration-100',
                isActive(href) ? 'filter-active text-s-fg' : 'text-s-muted hover:text-s-fg',
              ].join(' ')}
            >
              {label}
              {live && <span className="w-1.5 h-1.5 bg-s-red animate-pulse-dot" aria-label="open now" />}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center">
          <Link
            href={signedIn ? '/account' : '/account/login'}
            className="hidden sm:flex h-11 items-center px-3 font-type text-[11px] font-bold uppercase tracking-[0.06em] text-s-muted hover:text-s-fg transition-colors"
          >
            {signedIn ? 'Account' : 'Log in'}
          </Link>
          <Link href="/cart" className="h-11 flex items-center px-3 font-type text-[11px] font-bold uppercase tracking-[0.06em] text-s-fg hover:opacity-70 transition-opacity">
            Cart
          </Link>
          <ThemeToggle />

          <button
            className="lg:hidden h-11 w-11 flex flex-col items-center justify-center gap-[5px]"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
          >
            <span className="block w-[18px] h-px bg-s-fg" />
            <span className="block w-[18px] h-px bg-s-fg" />
            <span className="block w-[12px] h-px bg-s-fg self-start ml-[3px]" />
          </button>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-[100] bg-s-bg flex flex-col overflow-y-auto" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="h-11 flex items-center justify-between pl-4 pr-4 border-b border-s-border flex-shrink-0">
            <Link href="/" aria-label={`${BRAND} home`}><Logo /></Link>
            <button onClick={() => setOpen(false)} className="text-xs text-s-muted hover:text-s-fg transition-colors" aria-label="Close menu">
              Close
            </button>
          </div>

          <nav className="flex flex-col divide-y divide-s-border border-b border-s-border" aria-label="Main navigation">
            {nav.map(({ href, label, live }) => (
              <Link
                key={href}
                href={href}
                className={`px-5 py-4 font-serif text-4xl flex items-center gap-3 transition-colors text-s-fg hover:italic ${isActive(href) ? 'italic' : ''}`}
              >
                {label}
                {live && <span className="text-2xs font-sans font-semibold uppercase tracking-[0.12em] text-s-muted">Open now</span>}
              </Link>
            ))}
          </nav>

          <div className="grid grid-cols-2 gap-px bg-s-border border-b border-s-border">
            {(signedIn
              ? [{ href: '/account', label: 'Account' }, { href: '/cart', label: 'Cart' }]
              : [{ href: '/account/signup', label: 'Sign up' }, { href: '/account/login', label: 'Log in' }]
            ).map(({ href, label }) => (
              <Link key={href} href={href} className="bg-s-bg px-5 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-s-fg hover:opacity-70">
                {label}
              </Link>
            ))}
          </div>

          <nav className="flex flex-col px-5 py-6 gap-3" aria-label="More">
            {MORE.map(({ href, label }) => (
              <Link key={href} href={href} className="text-sm text-s-muted hover:text-s-fg w-fit">{label}</Link>
            ))}
          </nav>
        </div>
      )}
    </>
  )
}
