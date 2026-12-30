import { LOCKUP, MARK } from './paths'

export const BRAND = 'Galeria Xolo'

/** The X monogram from the official logo. Takes its colour from the text colour. */
export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox={MARK.viewBox} className={className} fill="currentColor" aria-hidden="true">
      <path transform={MARK.transform} fillRule="evenodd" d={MARK.d} />
    </svg>
  )
}

/** The full official lockup: GALERÍA over XOLO. Takes its colour from the text colour. */
export function LogoLockup({ className = '' }: { className?: string }) {
  return (
    <svg viewBox={LOCKUP.viewBox} className={className} fill="currentColor" role="img" aria-label={BRAND}>
      <path fillRule="evenodd" d={LOCKUP.d} />
    </svg>
  )
}

/**
 * Header logo: the X monogram beside the name set in the same wide, light caps.
 * The stacked lockup is too tall for a 44px bar, so it is used large elsewhere
 * (footer, empty states).
 */
export default function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 text-s-fg ${className}`}>
      <LogoMark className="h-[22px] w-auto flex-shrink-0" />
      <span className="font-sans text-[12px] font-medium uppercase tracking-[0.34em] leading-none whitespace-nowrap">
        Galería Xolo
      </span>
    </span>
  )
}
