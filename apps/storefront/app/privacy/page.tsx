import PageShell, { Clauses } from '../../components/PageShell'

export const metadata = { title: 'Privacy Policy' }

const POLICY = [
  {
    title: 'What we collect',
    body: 'Your name and email if you create an account, sign up for drop alerts or write to us; your shipping address when you order. Card details go straight to Stripe — we never see or store them.',
  },
  {
    title: 'How we use it',
    body: 'To process and ship orders, send order emails and drop alerts you asked for, and answer your messages. We do not sell, rent or share your data for marketing.',
  },
  {
    title: 'Drop alerts',
    body: 'Alert sign-ups are stored on our own database and used only to email you before a drop opens. Turn them off at any time from your account or the link in any alert.',
  },
  {
    title: 'Services we use',
    body: 'Stripe (payments), Medusa (orders and accounts), Sanity (catalogue), Resend (email) and our hosting and database providers. Each handles data under its own privacy policy.',
  },
  {
    title: 'Cookies',
    body: 'Only what the shop needs: one cookie for your cart, and two for staying logged in. Your theme choice is kept in your browser. No tracking or advertising cookies.',
  },
  {
    title: 'How long we keep it',
    body: 'Order records for 7 years for tax and legal reasons. Account, alert and contact data until you ask us to delete it.',
  },
  {
    title: 'Your rights',
    body: 'Ask for a copy of your data, a correction or deletion by writing to hello@galeriaxolo.com. We reply within 30 days.',
  },
]

export default function PrivacyPage() {
  return (
    <PageShell
      eyebrow="Privacy policy"
      title={<>Your data, <span className="italic text-s-red">kept</span> small.</>}
      intro="What we collect, why, and how to have it removed. Last updated December 2026."
      art="star"
    >
      <Clauses items={POLICY} />
    </PageShell>
  )
}
