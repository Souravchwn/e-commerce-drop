import Footer from '../../components/Footer'
import { BauhausComposition } from '../../components/art/Art'

/** Two-column frame for log in / sign up: art on the left, the form on the right. */
export default function AuthLayout({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow:  string
  title:    React.ReactNode
  intro:    string
  children: React.ReactNode
}) {
  return (
    <main>
      <section className="grid lg:grid-cols-2 min-h-[calc(100vh-44px)] border-b border-s-border">
        <div className="relative hidden lg:flex items-center justify-center bg-s-paper border-r border-s-border overflow-hidden p-16">
          <BauhausComposition className="w-full max-w-[420px] text-s-fg" />
        </div>
        <div className="flex items-center px-5 sm:px-10 lg:px-16 py-14">
          <div className="w-full max-w-md">
            <p className="text-2xs font-semibold uppercase tracking-[0.25em] text-s-muted mb-4 flex items-center gap-2">
              <span className="w-6 h-px bg-s-red" /> {eyebrow}
            </p>
            <h1 className="font-serif text-5xl sm:text-[64px] leading-[0.95] tracking-[-0.02em] text-s-fg">{title}</h1>
            <p className="mt-4 mb-10 text-sm leading-relaxed text-s-muted">{intro}</p>
            {children}
          </div>
        </div>
      </section>
      <Footer />
    </main>
  )
}
