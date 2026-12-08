import Link from 'next/link'
import { requireAdmin } from '../../../lib/admin'
import { H1, Card } from '../ui'

export const metadata = { title: 'Owner guide' }

const STEPS: { title: string; href: string; cta: string; body: React.ReactNode }[] = [
  {
    title: 'Set up the look of the site',
    href: '/admin/settings', cta: 'Open site settings',
    body: <>Upload the pictures that appear on the home page and banners. You can change them any time; the website updates within a minute.</>,
  },
  {
    title: 'Create your categories',
    href: '/admin/categories', cta: 'Open categories',
    body: <>Categories (for example <em>Marble &amp; Bronze</em>) group pieces for shoppers. Give each one a picture.</>,
  },
  {
    title: 'Add your pieces',
    href: '/admin/pieces/new', cta: 'Add a piece',
    body: <>Every piece is one of a kind. Add a title, description, size, price and several photos (the first photo is the cover). A piece
      priced <strong className="text-s-fg">under $5,000</strong> is paid by card; <strong className="text-s-fg">$5,000 or more</strong> is
      paid by bank wire only. That rule is automatic, so you never choose it by hand.</>,
  },
  {
    title: 'Plan a drop',
    href: '/admin/drops/new', cta: 'Plan a drop',
    body: <>A drop is a set of 5–7 pieces that open for sale at one exact time. Pick the date and time, then add pieces to it. Until it opens,
      shoppers see a countdown and can sign up for an email alert.</>,
  },
  {
    title: 'When a piece sells',
    href: '/admin/orders', cta: 'Open orders',
    body: <>Card payments create an order by themselves. Open the order, pack the piece, then enter the tracking number so the buyer sees it
      in their account. The red number beside <em>Orders</em> is how many are waiting to ship.</>,
  },
  {
    title: 'Bank wires and holds',
    href: '/admin/holds', cta: 'Open wire holds',
    body: <>A wire buyer has 48 hours to pay and the piece is held for them. If the time runs out the piece stays <strong className="text-s-fg">hidden</strong>;
      it is never put back on sale automatically. Check your bank. Press <strong className="text-s-fg">Release</strong> only if the money
      did not arrive.</>,
  },
  {
    title: 'Messages and alerts',
    href: '/admin/people', cta: 'Open alerts & messages',
    body: <>See who asked to be emailed before a drop, read messages from the contact form, and export the alert list.</>,
  },
  {
    title: 'Add the people who help you',
    href: '/admin/team', cta: 'Open logins',
    body: <>Give each person their own email and password rather than sharing yours. Change your own password here too.</>,
  },
]

const TIPS = [
  ['Every piece is 1-of-1.', 'Once sold, it cannot be sold again or restocked.'],
  ['“Hidden” is on purpose.', 'Pieces on a wire hold are not shown to shoppers.'],
  ['Check the dashboard daily.', 'The red box at the top lists what needs you today.'],
  ['See it as a shopper.', 'Use “View the website” in the menu to check your changes.'],
]

export default async function AdminGuide() {
  await requireAdmin()
  return (
    <>
      <H1 sub="Eight short steps from an empty shop to your first sale. Come back to this page whenever you like.">Owner guide</H1>

      <ol className="space-y-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="grid grid-cols-[2.75rem,1fr] gap-x-4 border border-s-border p-5 sm:p-6">
            <span className="font-serif text-3xl tabular-nums text-s-muted leading-none">{String(i + 1).padStart(2, '0')}</span>
            <div>
              <h2 className="font-serif text-2xl text-s-fg">{s.title}</h2>
              <p className="mt-2 text-sm text-s-muted leading-relaxed max-w-2xl">{s.body}</p>
              <Link href={s.href} className="mt-4 inline-block text-xs font-semibold uppercase tracking-[0.2em] text-s-fg underline underline-offset-4 hover:opacity-70">
                {s.cta} →
              </Link>
            </div>
          </li>
        ))}
      </ol>

      <Card title="Good to know" className="mt-8">
        <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
          {TIPS.map(([t, d]) => (
            <div key={t}><dt className="font-semibold text-s-fg">{t}</dt><dd className="text-s-muted">{d}</dd></div>
          ))}
        </dl>
      </Card>
    </>
  )
}
