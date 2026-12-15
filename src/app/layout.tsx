import './globals.css'
import { DEFAULT_SITE_NAME } from '@/lib/site-name'

// Overridden per-locale in [lang]/layout.tsx via generateMetadata + getSiteName().
// This static fallback only shows before that resolves.
export const metadata = { title: DEFAULT_SITE_NAME }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>
      </head>
      <body className="overflow-x-hidden w-full">{children}</body>
    </html>
  )
}
