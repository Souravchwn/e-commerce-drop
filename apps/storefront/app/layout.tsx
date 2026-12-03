import type { Metadata } from 'next'
import { Inter, Fraunces } from 'next/font/google'
import './globals.css'
import Header from '../components/Header'
import ThemeProvider from '../components/ThemeProvider'
import { getDropState } from '../lib/drops'

const inter = Inter({
  subsets:  ['latin'],
  weight:   ['300', '400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display:  'swap',
})

// Editorial serif for titles, dates and lot names. Variable font: weight and optical size.
const serif = Fraunces({
  subsets:  ['latin'],
  axes:     ['opsz'],
  style:    ['normal', 'italic'],
  variable: '--font-serif',
  display:  'swap',
})

export const metadata: Metadata = {
  title: {
    default:  'Galeria Xolo',
    template: '%s | Galeria Xolo',
  },
  description: 'Rare sculptures and antiques, one of one, released in small drops of five to seven pieces.',
  openGraph: {
    type:     'website',
    siteName: 'Galeria Xolo',
  },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Cached (60s / revalidated with the catalogue) — decides whether the Shop link shows.
  const { shopOpen } = await getDropState()

  return (
    <html lang="en" className={`${inter.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem('theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;if(t==='dark'||(!t&&d)){document.documentElement.classList.add('dark');}}catch(e){}})();` }} />
      </head>
      {/* pt-11 = 44px fixed header */}
      <body className="min-h-screen bg-s-bg text-s-fg antialiased pt-11">
        <ThemeProvider>
          <Header shopOpen={shopOpen} />
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
