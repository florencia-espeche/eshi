import { Cormorant_Garamond, Jost } from 'next/font/google'
import './globals.css'
import { DEFAULT_SITE_NAME } from '@/lib/site-name'

const cormorant = Cormorant_Garamond({
  subsets: ['latin'], weight: ['300','400','500','600'],
  variable: '--font-display', display: 'swap',
})
const jost = Jost({
  subsets: ['latin'], weight: ['300','400','500'],
  variable: '--font-body', display: 'swap',
})

// Overridden per-locale in [lang]/layout.tsx via generateMetadata + getSiteName().
// This static fallback only shows before that resolves.
export const metadata = { title: DEFAULT_SITE_NAME }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jost.variable}`}>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>
      </head>
      <body className="overflow-x-hidden w-full">{children}</body>
    </html>
  )
}
