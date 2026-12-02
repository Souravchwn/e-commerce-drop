import PageShell from '../../components/PageShell'
import ContactForm from '../../components/ContactForm'

export const metadata = { title: 'Contact' }

const INBOXES = [
  { label: 'General enquiries',     email: 'hello@galeriaxolo.com'  },
  { label: 'Orders & shipping',     email: 'orders@galeriaxolo.com' },
  { label: 'Press & consignment',   email: 'press@galeriaxolo.com'  },
]

export default function ContactPage() {
  return (
    <PageShell
      eyebrow="Contact"
      title={<>Write to the <span className="italic text-s-red">gallery</span>.</>}
      intro="Questions about a piece, an order, or selling a work through us. We reply within 24 hours."
      art="leaf"
      width="wide"
    >
      <div className="grid lg:grid-cols-[1.4fr,1fr] gap-14">
        <ContactForm />
        <aside className="space-y-6">
          {INBOXES.map(({ label, email }) => (
            <div key={email} className="border-t border-s-border pt-4">
              <p className="text-2xs uppercase tracking-[0.2em] text-s-muted mb-1">{label}</p>
              <a href={`mailto:${email}`} className="font-serif text-2xl text-s-fg hover:italic hover:text-s-red transition-all">
                {email}
              </a>
            </div>
          ))}
          <p className="border-t border-s-border pt-4 text-sm text-s-muted leading-relaxed">
            For an existing order, include your order number in the message.
            Private viewings can be arranged for pieces over $10,000.
          </p>
        </aside>
      </div>
    </PageShell>
  )
}
