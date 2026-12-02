import Link from 'next/link'
import { LineBust, CutoutStar } from './art/Art'

const PRIMARY_LINKS = [
  { href: '/',           label: 'Shop'      },
  { href: '/previews',   label: 'Previews'  },
  { href: '/news',       label: 'News'      },
  { href: '/about',      label: 'About'     },
  { href: '/stores',     label: 'Stores'    },
]

const SECONDARY_LINKS = [
  { href: '/faq',        label: 'FAQ'                  },
  { href: '/contact',    label: 'Contact'              },
  { href: '/terms',      label: 'Terms'                },
  { href: '/privacy',    label: 'Privacy policy'       },
  { href: '/mailing',    label: 'Mailing list'         },
]

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-s-border bg-s-bg">
      <div className="max-w-[1500px] mx-auto px-5 sm:px-10 pt-16 pb-8">
        <div className="grid md:grid-cols-[1.4fr,1fr,1fr] gap-10">
          <div>
            <p className="font-serif text-3xl sm:text-4xl leading-tight text-s-fg max-w-sm">
              Be first in the room when the next drop <span className="italic text-s-red">opens</span>.
            </p>
            <Link
              href="/mailing"
              className="mt-6 inline-flex items-center gap-2 border border-s-fg px-5 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-s-fg hover:bg-s-fg hover:text-s-bg transition-colors duration-300"
            >
              Join the list →
            </Link>
          </div>

          <nav className="flex flex-col gap-2" aria-label="Footer navigation">
            <p className="text-2xs uppercase tracking-[0.25em] text-s-muted mb-2">Gallery</p>
            {PRIMARY_LINKS.map(({ href, label }) => (
              <Link key={href} href={href} className="font-serif text-xl text-s-fg hover:italic hover:text-s-red transition-all w-fit">
                {label}
              </Link>
            ))}
          </nav>

          <nav className="flex flex-col gap-2" aria-label="Footer support links">
            <p className="text-2xs uppercase tracking-[0.25em] text-s-muted mb-2">Support</p>
            {SECONDARY_LINKS.map(({ href, label }) => (
              <Link key={href} href={href} className="text-sm text-s-muted hover:text-s-fg transition-colors w-fit">
                {label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Oversized wordmark with the bust leaning on it */}
        <div className="relative mt-16">
          <LineBust className="absolute right-[4%] -top-[70%] w-[18%] min-w-[90px] text-s-fg opacity-70" />
          <CutoutStar className="art-drift absolute left-[30%] -top-6 w-6 text-s-ochre" />
          <p
            className="font-serif text-s-red leading-[0.8] tracking-[-0.04em] select-none whitespace-nowrap"
            style={{ fontSize: 'clamp(56px, 15.5vw, 240px)' }}
            aria-hidden="true"
          >
            Galeriaxolo
          </p>
        </div>

        <div className="mt-6 flex flex-wrap justify-between gap-2 text-2xs text-s-muted">
          <p>© {new Date().getFullYear()} Galeriaxolo · Rare sculpture & antiquities</p>
          <p>Demo catalogue images: The Metropolitan Museum of Art, Open Access (CC0)</p>
        </div>
      </div>
    </footer>
  )
}
