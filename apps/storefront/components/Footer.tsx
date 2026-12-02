import Link from 'next/link'
import { LineBust, CutoutStar } from './art/Art'
import { LogoMark } from './brand/Logo'

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: 'Gallery',
    links: [
      { href: '/',           label: 'Home'     },
      { href: '/drop',       label: 'Drop'     },
      { href: '/shop',       label: 'Shop'     },
      { href: '/collection', label: 'View All' },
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
    <footer className="relative overflow-hidden border-t border-s-border bg-s-bg">
      <div className="max-w-[1500px] mx-auto px-5 sm:px-10 pt-16 pb-8">
        <div className="grid md:grid-cols-[1.4fr,1fr,1fr,1fr] gap-10">
          <div>
            <p className="font-serif text-3xl sm:text-4xl leading-tight text-s-fg max-w-sm">
              Be first in the room when the next drop <span className="italic text-s-red">opens</span>.
            </p>
            <Link
              href="/alerts"
              className="mt-6 inline-flex items-center gap-2 border border-s-fg px-5 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-s-fg hover:bg-s-fg hover:text-s-bg transition-colors duration-300"
            >
              Get drop alerts →
            </Link>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} className="flex flex-col gap-2" aria-label={`${col.title} links`}>
              <p className="text-2xs uppercase tracking-[0.25em] text-s-muted mb-2">{col.title}</p>
              {col.links.map(({ href, label }) =>
                col.title === 'Gallery' ? (
                  <Link key={href} href={href} className="font-serif text-xl text-s-fg hover:italic hover:text-s-red transition-all w-fit">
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

        {/* Oversized wordmark with the bust leaning on it */}
        <div className="relative mt-16">
          <LineBust className="absolute right-[3%] -top-[70%] w-[16%] min-w-[80px] text-s-fg opacity-70" />
          <CutoutStar className="art-drift absolute left-[34%] -top-6 w-6 text-s-ochre" />
          <p
            className="font-serif text-s-red leading-[0.8] tracking-[-0.04em] select-none whitespace-nowrap"
            style={{ fontSize: 'clamp(52px, 14vw, 220px)' }}
            aria-hidden="true"
          >
            Galeria <span className="italic">Xolo</span>
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-2xs text-s-muted">
          <p className="flex items-center gap-2">
            <LogoMark className="w-4 h-4" />
            © {new Date().getFullYear()} Galeria Xolo · Rare sculpture &amp; antiquities
          </p>
          <p>Demo catalogue images: The Metropolitan Museum of Art, Open Access (CC0)</p>
        </div>
      </div>
    </footer>
  )
}
