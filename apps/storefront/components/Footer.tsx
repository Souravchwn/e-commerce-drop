import Link from 'next/link'
import { LogoLockup, LogoMark } from './brand/Logo'

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: 'Gallery',
    links: [
      { href: '/',           label: 'Home'       },
      { href: '/drops',      label: 'Drops'      },
      { href: '/collection', label: 'Collection' },
      { href: '/news',       label: 'News'     },
      { href: '/about',      label: 'About'    },
    ],
  },
  {
    title: 'Account',
    links: [
      { href: '/account/signup', label: 'Sign up'     },
      { href: '/account/login',  label: 'Log in'      },
      { href: '/cart',           label: 'Cart'        },
      { href: '/alerts',         label: 'Drop alerts' },
    ],
  },
  {
    title: 'Help',
    links: [
      { href: '/contact', label: 'Contact'        },
      { href: '/guide',   label: 'How it works'   },
      { href: '/faq',     label: 'FAQ'            },
      { href: '/terms',   label: 'Terms of sale'  },
      { href: '/privacy', label: 'Privacy policy' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-s-border bg-s-bg">
      <div className="max-w-[1500px] mx-auto px-5 sm:px-10 pt-16 pb-8">
        <div className="grid md:grid-cols-[1.4fr,1fr,1fr,1fr] gap-10">
          <div>
            <p className="font-serif text-3xl sm:text-4xl leading-tight text-s-fg max-w-sm">
              Be first in the room when the next drop <span className="italic">opens</span>.
            </p>
            <Link
              href="/alerts"
              className="mt-6 inline-flex items-center gap-2 border border-s-fg px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-s-fg hover:bg-s-fg hover:text-s-bg transition-colors duration-300"
            >
              Get drop alerts →
            </Link>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} className="flex flex-col gap-2" aria-label={`${col.title} links`}>
              <p className="text-2xs uppercase tracking-[0.25em] text-s-muted mb-2">{col.title}</p>
              {col.links.map(({ href, label }) =>
                col.title === 'Gallery' ? (
                  <Link key={href} href={href} className="font-serif text-xl text-s-fg hover:italic transition-all w-fit">
                    {label}
                  </Link>
                ) : (
                  <Link key={href} href={href} className="text-sm text-s-muted hover:text-s-fg transition-colors w-fit">
                    {label}
                  </Link>
                ),
              )}
            </nav>
          ))}
        </div>

        <LogoLockup className="mt-16 w-[min(520px,80%)] h-auto text-s-fg" />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-2xs text-s-muted">
          <p className="flex items-center gap-2">
            <LogoMark className="w-4 h-4" />
            © {new Date().getFullYear()} Galeria Xolo · Rare sculpture &amp; antiquities
          </p>
          <p>Demo pictures: The Metropolitan Museum of Art Open Access (CC0) and Wikimedia Commons (public domain, CC0)</p>
        </div>
      </div>
    </footer>
  )
}
