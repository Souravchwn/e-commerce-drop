import Image from 'next/image'
import Footer from '../../components/Footer'
import { getAllProducts } from '../../lib/catalog'
import { visibleLots } from '../../lib/catalog-view'
import { siteSettings } from '../../lib/settings'

/** Two-column frame for log in / sign up: a featured piece on the left, the form on the right. */
export default async function AuthLayout({
  title,
  intro,
  children,
}: {
  title:    React.ReactNode
  intro:    string
  children: React.ReactNode
}) {
  const cfg = await siteSettings()
  const picture = cfg['auth.image'] || null
  const lots = picture ? [] : visibleLots(await getAllProducts().catch(() => []), { byLot: false })
  const piece = lots.find((p) => p.status === 'live' && p.images?.[0]?.url) ?? lots.find((p) => p.images?.[0]?.url) ?? null

  return (
    <main>
      <section className="grid lg:grid-cols-2 min-h-[calc(100vh-44px)] border-b border-s-border">
        <div className="relative hidden lg:block bg-s-bg-sub overflow-hidden">
          {picture && (
            <Image src={picture} alt="" fill priority sizes="50vw" className="object-cover" />
          )}
          {piece && (
            <>
              <Image
                src={piece.images[0].url}
                alt={piece.title}
                fill
                priority
                sizes="50vw"
                className="object-contain object-bottom p-16 pb-24"
              />
              <p className="absolute left-8 bottom-8 text-[11px] uppercase tracking-[0.1em] text-s-muted">
                {[piece.maker, piece.title].filter(Boolean).join(', ')}
              </p>
            </>
          )}
        </div>
        <div className="flex items-center px-5 sm:px-10 lg:px-16 py-14">
          <div className="w-full max-w-md">
            <h1 className="font-serif text-5xl sm:text-[64px] leading-[0.95] tracking-[-0.02em] text-s-fg">{title}</h1>
            <p className="mt-4 mb-10 text-sm leading-relaxed text-s-muted">{intro}</p>
            {children}
          </div>
        </div>
      </section>
      <Footer />
    </main>
  )
}
