import Link from 'next/link'

export function H1({ children, action }: { children: React.ReactNode; action?: { href: string; label: string } }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
      <h1 className="font-serif text-4xl sm:text-5xl text-s-fg tracking-[-0.01em]">{children}</h1>
      {action && (
        <Link href={action.href} className="bg-s-fg text-s-bg px-5 py-3 text-xs font-semibold uppercase tracking-[0.2em] hover:bg-s-red transition-colors">
          {action.label}
        </Link>
      )}
    </div>
  )
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="font-serif text-2xl italic text-s-muted border-y border-s-border py-10">{children}</p>
}

export function Pill({ children, tone = 'plain' }: { children: React.ReactNode; tone?: 'plain' | 'good' | 'warn' }) {
  const cls = tone === 'good' ? 'bg-s-fg text-s-bg' : tone === 'warn' ? 'bg-s-red text-white' : 'border border-s-border text-s-muted'
  return <span className={`inline-block px-2 py-0.5 text-2xs font-semibold uppercase tracking-[0.15em] ${cls}`}>{children}</span>
}

export const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const cents = (n: number) => money(n / 100)
export const when = (d: Date | string) =>
  new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }) + ' UTC'

export const btn = 'border border-s-fg px-4 py-2 text-2xs font-semibold uppercase tracking-[0.18em] text-s-fg hover:bg-s-fg hover:text-s-bg transition-colors'
