import Link from 'next/link'
import { getDrops } from '../../lib/drops'
import SaleBanner from '../../components/ui/SaleBanner'
import PageHeading from '../../components/ui/PageHeading'
import Footer from '../../components/Footer'
import AlertSignup from '../../components/drop/AlertSignup'
import type { Drop } from '../../types'

export const metadata = { title: 'Drops' }
export const revalidate = 60

export default async function DropsPage({ searchParams }: { searchParams: { show?: string } }) {
  const all = await getDrops().catch(() => [] as Drop[])
  const now = Date.now()
  const showPast = searchParams.show === 'past'
  const upcoming = all
    .filter((d) => new Date(d.opensAt).getTime() > now)
    .sort((a, b) => new Date(a.opensAt).getTime() - new Date(b.opensAt).getTime())
  const past = all.filter((d) => new Date(d.opensAt).getTime() <= now) // already newest first
  const list = showPast ? past : [...past.filter((d) => d.pieces.some((p) => p.status === 'live')), ...upcoming]

  const tab = (active: boolean) =>
    `h-11 px-5 flex items-center text-[11px] font-semibold uppercase tracking-[0.1em] ${active ? 'filter-active text-s-fg' : 'text-s-muted hover:text-s-fg'}`

  return (
    <main>
      <PageHeading title="Drops" intro="Five to seven pieces at a time, each one of one. When a piece is gone, it is gone." />
      <nav className="flex justify-center border-y border-s-border" aria-label="Drops">
        <Link href="/drops" className={`relative ${tab(!showPast)}`}>Current and upcoming</Link>
        <Link href="/drops?show=past" className={`relative ${tab(showPast)}`}>Past</Link>
      </nav>

      {list.length === 0 ? (
        <section className="max-w-xl mx-auto px-5 py-24 text-center">
          <p className="font-serif text-3xl text-s-fg mb-6">The next drop is being prepared.</p>
          <AlertSignup source="drop_page" />
        </section>
      ) : (
        list.map((d, i) => <SaleBanner key={d._id} drop={d} priority={i === 0} countdown={new Date(d.opensAt).getTime() > now} />)
      )}
      <Footer />
    </main>
  )
}
