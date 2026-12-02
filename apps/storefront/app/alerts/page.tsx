import PageShell from '../../components/PageShell'
import AlertSignup from '../../components/drop/AlertSignup'
import { getDropState, dropLabel } from '../../lib/drops'
import { formatOpening } from '../../lib/catalog-view'

export const metadata = { title: 'Drop Alerts' }
export const revalidate = 60

const POINTS = [
  ['Before it opens', 'An email ahead of each drop, with a preview of every piece.'],
  ['Nothing else',    'No newsletters, no partner offers. Drops only.'],
  ['Leave any time',  'Unsubscribe from any alert, or turn alerts off in your account.'],
]

export default async function AlertsPage() {
  const { upcoming } = await getDropState()
  const next = upcoming[0]
  return (
    <PageShell
      eyebrow="Drop alerts"
      title={<>Upcoming drops, <span className="italic text-s-red">before</span> they open.</>}
      intro={
        next ? (
          <>
            Next up: {dropLabel(next)} · <span className="font-serif italic text-s-fg text-xl">{next.title}</span>,
            opening {formatOpening(next.opensAt).date}.
          </>
        ) : (
          'Each drop is five to seven one-of-one pieces. Leave your email to hear before the next one opens.'
        )
      }
      art="star"
    >
      <AlertSignup label="Sign me up" />
      <ul className="mt-14 grid sm:grid-cols-3 gap-8">
        {POINTS.map(([t, b]) => (
          <li key={t} className="border-t border-s-border pt-4">
            <p className="font-serif text-2xl text-s-fg mb-2">{t}</p>
            <p className="text-sm text-s-muted leading-relaxed">{b}</p>
          </li>
        ))}
      </ul>
    </PageShell>
  )
}
