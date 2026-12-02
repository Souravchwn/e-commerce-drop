/**
 * Galeria Xolo brand mark: a Didone-style "X" on gallery red with an ochre sun.
 * Same drawing as app/icon.svg (the favicon), so the tab and the header match.
 */
export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" fill="var(--red)" />
      <circle cx="45" cy="45" r="11" fill="var(--ochre)" />
      <path fill="#fff" d="M15 13h9.5l25 38H40z" />
      <path fill="none" stroke="#fff" strokeWidth="3.2" d="M47 13L17.5 51" />
      <path fill="#fff" d="M10 11h18v3H10zM40 11h13v3H40zM10 50h13v3H10zM35 50h19v3H35z" />
    </svg>
  )
}

export const BRAND = 'Galeria Xolo'

export default function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark className="w-6 h-6 flex-shrink-0" />
      <span className="font-serif text-[22px] leading-none tracking-[-0.01em] text-s-fg whitespace-nowrap">
        Galeria <span className="italic text-s-red">Xolo</span>
      </span>
    </span>
  )
}
