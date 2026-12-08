import Link from 'next/link'

/** Rago-style link: small uppercase, underlined. Replaces most buttons on banners and cards. */
export default function TextLink({
  href,
  children,
  className = '',
}: {
  href: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <Link href={href} className={`text-link hover:opacity-70 transition-opacity ${className}`}>
      {children}
    </Link>
  )
}
