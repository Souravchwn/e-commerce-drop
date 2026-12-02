import PageShell from '../../components/PageShell'

export const metadata = { title: 'FAQ' }

const FAQS = [
  {
    q: 'Are all pieces truly one of a kind?',
    a: 'Yes. Every piece is a singular original — no reproductions, no editions, no restocks. Once sold, it is gone.',
  },
  {
    q: 'How do I know a piece is authentic?',
    a: 'Every piece is independently authenticated before listing. A physical certificate of authenticity signed by our appraisal partner ships with each piece.',
  },
  {
    q: 'What payment methods are accepted?',
    a: 'For pieces under $5,000: Visa, Mastercard, American Express, Apple Pay, and Google Pay. For pieces $5,000 and above: international SWIFT wire transfer only.',
  },
  {
    q: 'How does the wire transfer process work?',
    a: 'Choose bank wire at checkout. We will generate a unique reference code and a dedicated bank account number for your transfer. Your piece is held for 48 hours while the wire clears (typically 2–3 business days).',
  },
  {
    q: 'What if I want to return a piece?',
    a: 'Returns are accepted within 7 days of delivery if the piece arrives in a condition materially different from its listing. Please contact us immediately with photos. We do not accept returns for change of mind.',
  },
  {
    q: 'How are pieces shipped?',
    a: 'Domestic: insured, white-glove delivery within 5–7 business days. International: crated, fully insured, tracked air freight. Shipping costs vary by destination and piece dimensions — contact us for a quote.',
  },
  {
    q: 'Can I view a piece before buying?',
    a: 'Private viewings are available by appointment for pieces over $10,000. Contact us at hello@galeriaxolo.com to arrange.',
  },
  {
    q: 'When do drops happen?',
    a: 'Roughly every 2–4 weeks, five to seven pieces at a time. Previews go up on the Drop page before it opens, and drop alerts email you ahead of time.',
  },
]

export default function FaqPage() {
  return (
    <PageShell
      eyebrow="FAQ"
      title={<>Questions, <span className="italic text-s-red">answered</span>.</>}
      art="leaf"
    >
      <div className="border-t border-s-border">
        {FAQS.map(({ q, a }) => (
          <details key={q} className="group border-b border-s-border">
            <summary className="flex items-center justify-between gap-6 py-6 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              <span className="font-serif text-2xl sm:text-3xl text-s-fg group-open:italic">{q}</span>
              <span className="text-s-red text-2xl leading-none transition-transform duration-300 group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            <p className="pb-6 -mt-2 text-sm text-s-muted leading-relaxed max-w-xl">{a}</p>
          </details>
        ))}
      </div>
    </PageShell>
  )
}
