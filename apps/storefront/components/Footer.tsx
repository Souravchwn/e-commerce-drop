import Link from 'next/link'
import { LogoLockup, LogoMark } from './brand/Logo'
import ChicagoClock from './home/ChicagoClock'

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
      { href: '/faq',     label: 'FAQ'            },
      { href: '/terms',   label: 'Terms of sale'  },
      { href: '/privacy', label: 'Privacy policy' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="relative isolate overflow-hidden bg-hero text-hero-ink">
      <div className="max-w-[1500px] mx-auto px-5 sm:px-10 pt-16 pb-8">
        <div className="grid md:grid-cols-[1.4fr,1fr,1fr,1fr] gap-10">
          <div>
            <ChicagoClock className="font-type text-[12px] tracking-[0.04em] tabular-nums opacity-90" />
            <p className="mt-3 font-type font-bold uppercase text-[26px] sm:text-[34px] leading-[1.05] tracking-[-0.02em] max-w-sm">
              Be first in the room when the next drop opens.
            </p>
            <Link
              href="/alerts"
              className="mt-6 inline-flex items-center gap-2 bg-hero-ink text-hero px-5 py-3 font-type text-[12px] font-bold uppercase tracking-[0.06em] hover:-rotate-1 transition-transform duration-300"
            >
              Get drop alerts →
            </Link>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} className="flex flex-col font-type" aria-label={`${col.title} links`}>
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] opacity-70 mb-3">{col.title}</p>
              {col.links.map(({ href, label }) => (
                <Link key={href} href={href} className="w-fit text-[14px] lowercase leading-[1.9] underline-offset-4 hover:underline">
                  {label}
                </Link>
              ))}
            </nav>
          ))}
        </div>

        <LogoLockup className="mt-16 w-[min(520px,80%)] h-auto" />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 font-type text-[11px] opacity-80">
          <p className="flex items-center gap-2">
            <LogoMark className="w-4 h-4" />
            © {new Date().getFullYear()} Galeria Xolo · Rare sculpture &amp; antiquities
          </p>
        </div>
      </div>
    </footer>
  )
}
