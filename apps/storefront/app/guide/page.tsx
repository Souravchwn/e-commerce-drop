import Link from 'next/link'
import PageShell, { Clauses } from '../../components/PageShell'

export const metadata = { title: 'How it works' }

export default function GuidePage() {
  return (
    <PageShell
      title={<>How it <span className="italic">works</span>.</>}
      intro="Everything you need for your first purchase, in five steps."
    >
      <Clauses
        items={[
          {
            title: 'Create an account',
            body: (
              <>
                <p>An account is free and keeps your orders and tracking in one place. You can also check out without one.</p>
                <p><Link href="/account/signup" className="text-s-fg underline underline-offset-4">Sign up</Link> or <Link href="/account/login" className="text-s-fg underline underline-offset-4">log in</Link>.</p>
              </>
            ),
          },
          {
            title: 'Turn on drop alerts',
            body: (
              <>
                <p>Pieces are released in drops of five to seven, every two to four weeks. Turn on alerts and we will email you before each drop opens.</p>
                <p><Link href="/alerts" className="text-s-fg underline underline-offset-4">Get drop alerts</Link></p>
              </>
            ),
          },
          {
            title: 'Be there when it opens',
            body: (
              <>
                <p>Every piece is one of a kind. Once it is sold it is gone, so the first buyer wins. Before a drop opens you can preview the pieces and watch the countdown.</p>
                <p><Link href="/drops" className="text-s-fg underline underline-offset-4">See the drops</Link></p>
              </>
            ),
          },
          {
            title: 'Pay',
            body: (
              <>
                <p><strong className="text-s-fg">Under $5,000:</strong> pay by card, Apple Pay or Google Pay. The piece is yours the moment payment goes through.</p>
                <p><strong className="text-s-fg">$5,000 and over:</strong> pay by bank wire. You get a reference code and bank details, and the piece is held for you for 48 hours while the wire arrives (usually 2–3 business days). Include the reference code with your transfer.</p>
              </>
            ),
          },
          {
            title: 'Delivery',
            body: (
              <>
                <p>Pieces ship insured. When yours leaves us the tracking number appears under <em>Orders</em> in your account, so check there first.</p>
                <p>Questions? Read the <Link href="/faq" className="text-s-fg underline underline-offset-4">FAQ</Link> or <Link href="/contact" className="text-s-fg underline underline-offset-4">contact us</Link>.</p>
              </>
            ),
          },
        ]}
      />
    </PageShell>
  )
}
