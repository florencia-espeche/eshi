import { NextRequest, NextResponse } from 'next/server'
import { getFooterColumns, getSiteSettings } from '@/lib/footer-data'
import { getSiteName } from '@/lib/site-name'
import { resolveBrand } from '@/lib/resolve-brand'
import type { Locale } from '@/i18n/config'

// GET /api/mobile/footer?lang=es
// Espejo de la data que arma src/components/layout/Footer.tsx, como JSON.
const SOCIAL_FIELDS = [
  { key: 'instagramUrl', label: 'Instagram', icon: 'IG' },
  { key: 'facebookUrl', label: 'Facebook', icon: 'FB' },
  { key: 'pinterestUrl', label: 'Pinterest', icon: 'PI' },
  { key: 'youtubeUrl', label: 'YouTube', icon: 'YT' },
  { key: 'tiktokUrl', label: 'TikTok', icon: 'TT' },
] as const

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const lang = (searchParams.get('lang') === 'en' ? 'en' : 'es') as Locale

  const [columns, settings, siteName] = await Promise.all([
    getFooterColumns(lang),
    getSiteSettings(),
    getSiteName(),
  ])

  const social = SOCIAL_FIELDS
    .map(s => ({ ...s, url: (settings as any)?.[s.key] as string | null | undefined }))
    .filter(s => !!s.url)
    .map(s => ({ key: s.key, label: s.label, icon: s.icon, url: s.url! }))

  const country = (lang === 'es' ? (settings as any)?.footerCountryEs : (settings as any)?.footerCountryEn)
    ?? (lang === 'es' ? 'Argentina - Español' : 'United Kingdom - English')

  return NextResponse.json({
    siteName,
    columns: columns.map(col => ({
      title: resolveBrand(col.title, siteName),
      links: col.links.map(l => ({ label: resolveBrand(l.label, siteName), href: l.href })),
    })),
    social,
    country,
  })
}
