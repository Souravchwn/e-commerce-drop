import Link from 'next/link'

export function H1({ children, action, sub }: {
  children: React.ReactNode; action?: { href: string; label: string }; sub?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
      <div className="min-w-0">
        <h1 className="font-serif text-4xl sm:text-5xl text-s-fg tracking-[-0.01em]">{children}</h1>
        {sub && <p className="mt-2 text-sm text-s-muted max-w-2xl">{sub}</p>}
      </div>
      {action && (
        <Link href={action.href} className="bg-s-fg text-s-bg px-5 py-3 text-xs font-semibold uppercase tracking-[0.2em] hover:opacity-80 transition-opacity">
          {action.label}
        </Link>
      )}
    </div>
  )
}

/** A bordered panel with an optional title row and link. */
export function Card({ title, link, children, className = '' }: {
  title?: React.ReactNode; link?: { href: string; label: string }; children: React.ReactNode; className?: string
}) {
  return (
    <section className={`border border-s-border p-5 sm:p-6 ${className}`}>
      {(title || link) && (
        <div className="flex items-baseline justify-between gap-4 mb-4">
          {title && <h2 className="font-serif text-2xl text-s-fg">{title}</h2>}
          {link && <Link href={link.href} className="text-xs uppercase tracking-[0.15em] text-s-muted hover:text-s-fg underline underline-offset-4">{link.label}</Link>}
        </div>
      )}
      {children}
    </section>
  )
}

export function Stat({ label, value, note, href, hot }: {
  label: string; value: React.ReactNode; note?: React.ReactNode; href?: string; hot?: boolean
}) {
  const body = (
    <>
      <p className="text-2xs font-semibold uppercase tracking-[0.15em] text-s-muted">{label}</p>
      <p className={`mt-2 font-serif text-4xl tabular-nums leading-none ${hot ? 'text-s-red' : 'text-s-fg'}`}>{value}</p>
      {note && <p className="mt-2 text-xs text-s-muted">{note}</p>}
    </>
  )
  const cls = `block border p-5 h-full ${hot ? 'border-s-red' : 'border-s-border'}`
  return href ? <Link href={href} className={`${cls} hover:border-s-fg transition-colors`}>{body}</Link> : <div className={cls}>{body}</div>
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="font-serif text-2xl italic text-s-muted border-y border-s-border py-10">{children}</p>
}

type Tone = 'plain' | 'good' | 'warn' | 'done' | 'muted'

export function Pill({ children, tone = 'plain' }: { children: React.ReactNode; tone?: Tone }) {
  const cls = {
    plain: 'border border-s-border text-s-fg',
    good:  'bg-s-fg text-s-bg',
    warn:  'bg-s-red text-white',
    done:  'border border-s-fg text-s-fg',
    muted: 'border border-s-border text-s-muted',
  }[tone]
  return <span className={`inline-block whitespace-nowrap px-2 py-0.5 text-2xs font-semibold uppercase tracking-[0.12em] ${cls}`}>{children}</span>
}

const ORDER_TONE: Record<string, [string, Tone]> = {
  paid:      ['To ship', 'warn'],
  shipped:   ['Shipped', 'plain'],
  delivered: ['Delivered', 'done'],
  refunded:  ['Refunded', 'muted'],
}
export function OrderStatus({ status }: { status: string }) {
  const [text, tone] = ORDER_TONE[status] ?? [status, 'plain']
  return <Pill tone={tone}>{text}</Pill>
}

export function PieceStatus({ status, published }: { status: string; published: boolean }) {
  if (status === 'sold')       return <Pill tone="done">Sold</Pill>
  if (status === 'reserved')   return <Pill tone="warn">Wire pending</Pill>
  if (status === 'admin_hold') return <Pill tone="warn">Needs decision</Pill>
  return published ? <Pill tone="good">On sale</Pill> : <Pill tone="muted">Hidden</Pill>
}

/** Column header and cell classes shared by the admin tables. */
export const th = 'py-2.5 px-3 first:pl-0 last:pr-0 text-left text-2xs font-semibold uppercase tracking-[0.15em] text-s-muted whitespace-nowrap'
export const td = 'py-3 px-3 first:pl-0 last:pr-0 align-middle'

export const field = 'bg-transparent border border-s-border px-3 py-2 text-sm text-s-fg focus:outline-none focus:border-s-fg'

export const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const cents = (n: number) => money(n / 100)
export const when = (d: Date | string) =>
  new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }) + ' UTC'
export const day = (d: Date | string) =>
  new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

export const btn = 'border border-s-fg px-4 py-2 text-2xs font-semibold uppercase tracking-[0.18em] text-s-fg hover:bg-s-fg hover:text-s-bg transition-colors'
export const btnSolid = 'bg-s-fg text-s-bg px-4 py-2 text-2xs font-semibold uppercase tracking-[0.18em] hover:opacity-80 transition-opacity'

/** Filter tabs that keep the other query parameters. */
export function Tabs({ base, param, current, tabs, keep = {} }: {
  base: string; param: string; current: string
  tabs: { value: string; label: string; n?: number }[]
  keep?: Record<string, string | undefined>
}) {
  const href = (v: string) => {
    const p = new URLSearchParams()
    for (const [k, val] of Object.entries(keep)) if (val) p.set(k, val)
    if (v) p.set(param, v)
    const s = p.toString()
    return s ? `${base}?${s}` : base
  }
  return (
    <nav className="flex flex-wrap gap-1 border-b border-s-border" aria-label="Filter">
      {tabs.map((t) => {
        const on = t.value === current
        return (
          <Link key={t.value || 'all'} href={href(t.value)} aria-current={on ? 'page' : undefined}
            className={`-mb-px px-3 py-2 text-xs font-semibold uppercase tracking-[0.12em] border-b-2 transition-colors ${
              on ? 'border-s-fg text-s-fg' : 'border-transparent text-s-muted hover:text-s-fg'}`}>
            {t.label}{t.n !== undefined && <span className="ml-1.5 tabular-nums text-s-muted">{t.n}</span>}
          </Link>
        )
      })}
    </nav>
  )
}

/** A plain GET search form; hidden fields carry the current filters. */
export function SearchBox({ action, q, placeholder, hidden = {} }: {
  action: string; q?: string; placeholder: string; hidden?: Record<string, string | undefined>
}) {
  return (
    <form action={action} method="get" role="search" className="flex gap-2">
      {Object.entries(hidden).map(([k, v]) => v ? <input key={k} type="hidden" name={k} value={v} /> : null)}
      <input type="search" name="q" defaultValue={q} placeholder={placeholder} aria-label={placeholder}
        className={`${field} w-56 sm:w-72`} />
      <button className={btn}>Search</button>
    </form>
  )
}
