import PageShell, { Clauses } from '../../components/PageShell'

export const metadata = { title: 'Terms of Sale' }

const TERMS = [
  {
    title: 'Drops and availability',
    body: 'Works are released in drops at a published time. Before a drop opens, pieces can be previewed but not bought. Every work is one of one: the first completed payment secures it, and adding a piece to your cart does not reserve it.',
  },
  {
    title: 'Payment',
    body: (
      <>
        <p>Works under $5,000 are paid by card, Apple Pay or Google Pay through Stripe and are confirmed immediately.</p>
        <p>Works of $5,000 or more are paid by bank wire. Requesting wire details places a 48-hour hold on the piece. If the wire hasn’t arrived when the hold ends, the piece stays off sale while we review it with you; it is never automatically offered to someone else.</p>
      </>
    ),
  },
  {
    title: 'Authenticity',
    body: 'Every work comes with a certificate of authenticity. Descriptions, dimensions and condition notes are given in good faith. We make no promise about future value.',
  },
  {
    title: 'Shipping and risk',
    body: 'Works are crated and insured for their full purchase price. Risk passes to you on delivery. Import duties and taxes are paid by the buyer.',
  },
  {
    title: 'Returns',
    body: 'All sales are final, except where a work arrives materially different from its description. Tell us within 7 days of delivery, with photographs, and we will arrange a return and full refund.',
  },
  {
    title: 'Accounts',
    body: 'You are responsible for keeping your password private. We may close accounts used for fraud or to interfere with a drop.',
  },
  {
    title: 'Governing law',
    body: 'These terms are governed by the laws of the jurisdiction in which Galeria Xolo is registered. Disputes are resolved by binding arbitration.',
  },
]

export default function TermsPage() {
  return (
    <PageShell
      eyebrow="Terms of sale"
      title={<>The <span className="italic text-s-red">fine</span> print.</>}
      intro="How buying from a drop works. Last updated December 2026."
      art="bust"
    >
      <Clauses items={TERMS} />
    </PageShell>
  )
}
