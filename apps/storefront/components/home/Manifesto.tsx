import Reveal from '../art/Reveal'
import { BauhausComposition, CutoutLeaf, EyeGlyph, HandGlyph, CrateGlyph, CutoutStar } from '../art/Art'

/** Serif ticker between the hero and the collection. */
export function ArtTicker() {
  const words = ['One of one', 'No restocks', 'Certified authentic', 'Crated & insured', 'Drops every few weeks', 'Wire ≥ $5,000']
  const row = (
    <span className="flex items-center">
      {words.map((w, i) => (
        <span key={i} className="flex items-center">
          <span className={`font-serif text-3xl sm:text-4xl px-6 ${i % 2 ? 'italic' : ''}`}>{w}</span>
          <svg viewBox="0 0 120 120" className="w-5 h-5 text-s-red" aria-hidden="true">
            <path fill="currentColor" d="M60 4 C64 30 70 44 92 30 C82 52 90 58 116 60 C90 64 82 70 94 92 C70 80 64 88 60 116 C56 88 48 80 26 92 C38 70 30 64 4 60 C30 56 38 50 28 30 C50 42 56 30 60 4 Z" />
          </svg>
        </span>
      ))}
    </span>
  )
  return (
    <div className="overflow-hidden border-b border-s-border bg-s-fg text-s-bg py-4" aria-label="One of one · No restocks · Certified authentic · Crated and insured">
      <div className="flex whitespace-nowrap w-max" style={{ animation: 'marquee 45s linear infinite' }} aria-hidden="true">
        {row}{row}
      </div>
    </div>
  )
}

const PILLARS = [
  { Glyph: EyeGlyph,   title: 'Chosen by eye',        body: 'Every piece is picked for presence, not volume. One drop, a handful of works, never a catalogue.' },
  { Glyph: HandGlyph,  title: 'One of one, always',   body: 'No editions, no restocks. When a work sells, its red dot goes up and it is gone for good.' },
  { Glyph: CrateGlyph, title: 'Crated, insured, yours', body: 'Custom crating, white-glove handling and a certificate of authenticity with every work.' },
]

/** “Why collect here” band with a Bauhaus composition. */
export function Manifesto() {
  return (
    <section className="relative overflow-hidden border-t border-s-border bg-s-paper">
      <CutoutLeaf className="art-drift pointer-events-none absolute -right-10 -bottom-10 w-24 sm:w-32 text-s-red opacity-90" />
      <CutoutStar className="art-drift-2 pointer-events-none absolute left-[46%] top-10 w-6 text-s-cobalt" />

      <div className="relative max-w-[1500px] mx-auto px-5 sm:px-10 py-20 sm:py-28 grid lg:grid-cols-[1fr,1.2fr] gap-14 items-center">
        <Reveal>
          <BauhausComposition className="w-full max-w-[420px] text-s-fg" />
        </Reveal>

        <div>
          <Reveal>
            <p className="text-2xs font-semibold uppercase tracking-[0.25em] text-s-muted mb-4 flex items-center gap-2">
              <span className="w-6 h-px bg-s-red" /> Why collect here
            </p>
            <h2 className="font-serif text-4xl sm:text-[64px] leading-[0.98] tracking-[-0.02em] text-s-fg">
              A gallery that <span className="italic">opens</span> like a&nbsp;drop, and <span className="italic text-s-red">closes</span> like a museum.
            </h2>
          </Reveal>

          <div className="mt-12 grid sm:grid-cols-3 gap-8">
            {PILLARS.map(({ Glyph, title, body }, i) => (
              <Reveal key={title} delay={i * 120}>
                <Glyph className="w-12 h-12 text-s-fg mb-4" />
                <h3 className="font-serif text-2xl text-s-fg mb-2">{title}</h3>
                <p className="text-sm leading-relaxed text-s-muted">{body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
