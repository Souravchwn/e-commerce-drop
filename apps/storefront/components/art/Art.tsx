/**
 * Galeria Xolo illustration set — original SVG artwork, drawn for this site.
 * All shapes use currentColor or the --red / --ochre / --cobalt tokens so they
 * follow light/dark mode. Animations live in globals.css (`art-*` classes) and
 * are switched off under prefers-reduced-motion.
 */

type SvgProps = { className?: string; style?: React.CSSProperties }

/* ── Continuous-line classical bust (profile facing right) ─────────────────── */
export function LineBust({ className = '', style }: SvgProps) {
  return (
    <svg viewBox="0 0 240 300" fill="none" className={className} style={style} aria-hidden="true">
      <path
        className="art-draw"
        pathLength={1}
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M70 292 C72 262 74 240 66 222 C50 196 38 166 40 132 C42 88 66 52 106 40
           C140 30 170 42 180 70 C184 82 182 92 178 100 C186 112 196 126 204 140
           C208 147 204 151 196 152 C198 158 196 162 190 164 C194 170 192 176 186 178
           C188 186 186 196 176 200 C164 206 150 206 142 214 C136 222 138 248 142 292
           M132 112 C138 106 148 106 154 112
           M150 132 C154 140 160 142 166 140
           M96 122 C86 116 80 126 84 138 C88 150 100 150 102 140
           M80 64 C96 50 120 48 134 60 C122 58 108 64 104 76 C118 66 140 68 150 82
           C138 80 126 88 126 100
           M62 98 C66 80 76 70 90 66
           M30 292 L210 292"
      />
    </svg>
  )
}

/* ── Paper cut-outs (organic, hand-cut feel) ───────────────────────────────── */
export function CutoutLeaf({ className = '', style }: SvgProps) {
  return (
    <svg viewBox="0 0 120 200" className={className} style={style} aria-hidden="true">
      <path
        fill="currentColor"
        d="M58 196 C60 170 58 150 52 136 C30 140 14 128 10 112 C30 116 42 112 48 104
           C26 96 12 80 12 62 C30 72 44 74 52 70 C40 54 36 36 44 18 C54 34 60 46 62 60
           C66 44 76 26 94 16 C96 36 88 52 72 66 C88 64 102 56 112 44 C114 66 100 82 76 92
           C90 96 104 96 116 90 C110 110 92 122 70 120 C66 140 66 170 66 196 Z"
      />
    </svg>
  )
}

export function CutoutBlob({ className = '', style }: SvgProps) {
  return (
    <svg viewBox="0 0 200 200" className={className} style={style} aria-hidden="true">
      <path
        fill="currentColor"
        d="M48 30 C82 6 132 14 160 40 C188 66 196 108 176 140 C156 172 110 194 72 180
           C34 166 8 130 14 92 C18 66 30 44 48 30 Z"
      />
    </svg>
  )
}

export function CutoutStar({ className = '', style }: SvgProps) {
  return (
    <svg viewBox="0 0 120 120" className={className} style={style} aria-hidden="true">
      <path
        fill="currentColor"
        d="M60 4 C64 30 70 44 92 30 C82 52 90 58 116 60 C90 64 82 70 94 92
           C70 80 64 88 60 116 C56 88 48 80 26 92 C38 70 30 64 4 60
           C30 56 38 50 28 30 C50 42 56 30 60 4 Z"
      />
    </svg>
  )
}

/* ── Bauhaus composition ───────────────────────────────────────────────────── */
export function BauhausComposition({ className = '', style }: SvgProps) {
  return (
    <svg viewBox="0 0 240 240" className={className} style={style} aria-hidden="true">
      <rect x="20" y="120" width="100" height="100" fill="var(--cobalt)" />
      <circle cx="150" cy="90" r="62" fill="var(--red)" className="art-breathe" />
      <path d="M120 220 A60 60 0 0 1 240 220 Z" fill="var(--ochre)" />
      <line x1="10" y1="40" x2="230" y2="40" stroke="currentColor" strokeWidth="2" />
      <circle cx="54" cy="70" r="10" fill="currentColor" />
    </svg>
  )
}

/* ── Hand-painted brushstroke underline ───────────────────────────────────── */
export function Brushstroke({ className = '', style }: SvgProps) {
  return (
    <svg viewBox="0 0 400 28" preserveAspectRatio="none" className={className} style={style} aria-hidden="true">
      <path
        className="art-sweep"
        fill="var(--red)"
        d="M4 18 C60 8 140 6 220 9 C280 11 340 8 396 12 C392 16 380 18 360 19
           C300 21 240 24 170 23 C110 22 50 24 6 24 Z"
      />
    </svg>
  )
}

/* ── Rotating “1 of 1” seal (circular text) ───────────────────────────────── */
export function OriginalSeal({
  className = '',
  id = 'seal',
  label = '1 of 1 · Original · Certified Authentic · ',
}: SvgProps & { id?: string; label?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <defs>
        <path id={`${id}-circle`} d="M60 60 m-46 0 a46 46 0 1 1 92 0 a46 46 0 1 1 -92 0" />
      </defs>
      <circle cx="60" cy="60" r="58" fill="var(--red)" />
      <g className="art-spin" style={{ transformOrigin: '60px 60px' }}>
        <text fill="#fff" fontSize="10.5" letterSpacing="2.2" fontWeight={600} style={{ textTransform: 'uppercase' }}>
          <textPath href={`#${id}-circle`}>{label}</textPath>
        </text>
      </g>
      <text x="60" y="70" textAnchor="middle" fill="#fff" fontSize="30" className="font-serif" fontStyle="italic">
        1/1
      </text>
    </svg>
  )
}

/* ── Plinth / pedestal line drawing ────────────────────────────────────────── */
export function Plinth({ className = '', style }: SvgProps) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} style={style} aria-hidden="true">
      <path
        className="art-draw"
        pathLength={1}
        stroke="currentColor"
        strokeWidth={1.4}
        d="M30 10 H130 V22 H30 Z M40 22 V112 M120 22 V112 M24 112 H136 M52 22 V112 M108 22 V112"
      />
    </svg>
  )
}

/* ── Small icons for the manifesto pillars ────────────────────────────────── */
export function EyeGlyph({ className = '' }: SvgProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d="M4 24 C14 10 34 10 44 24 C34 38 14 38 4 24 Z" stroke="currentColor" strokeWidth={1.5} />
      <circle cx="24" cy="24" r="7" fill="var(--red)" />
    </svg>
  )
}

export function HandGlyph({ className = '' }: SvgProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M14 40 C10 32 8 26 10 22 C12 19 15 20 17 24 L18 10 C18 7 22 7 22 10 L22 22 L24 6 C24 3 28 3 28 6 L28 22
           L31 9 C31 6 35 6 35 9 L33 24 L37 16 C38 13 42 14 41 18 C38 28 36 34 32 40 Z"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <circle cx="36" cy="36" r="5" fill="var(--ochre)" />
    </svg>
  )
}

export function CrateGlyph({ className = '' }: SvgProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d="M6 16 L24 8 L42 16 V34 L24 42 L6 34 Z M6 16 L24 24 L42 16 M24 24 V42" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" />
      <rect x="28" y="28" width="8" height="8" fill="var(--cobalt)" transform="rotate(-20 32 32)" />
    </svg>
  )
}
