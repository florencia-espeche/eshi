import { NextRequest, NextResponse } from 'next/server'
import { getFooterColumns, getSiteSettings } from '@/lib/footer-data'
import { getSiteName } from '@/lib/site-name'
import { resolveBrand } from '@/lib/resolve-brand'
import { parseLocale, type Locale } from '@/i18n/config'
import { trField } from '@/i18n/fields'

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
  const lang = parseLocale(searchParams.get('lang'))

  const [columns, settings, siteName] = await Promise.all([
    getFooterColumns(lang),
    getSiteSettings(),
    getSiteName(),
  ])

  const social = SOCIAL_FIELDS
    .map(s => ({ ...s, url: (settings as any)?.[s.key] as string | null | undefined }))
    .filter(s => !!s.url)
    .map(s => ({ key: s.key, label: s.label, icon: s.icon, url: s.url! }))

  const DEFAULT_COUNTRY: Record<Locale, string> = {
    es: 'Argentina - Español', en: 'United Kingdom - English', fr: 'France - Français', it: 'Italia - Italiano',
  }
  const country = trField<string | null>(settings, 'footerCountry', lang, 'footerCountryEn')
    || DEFAULT_COUNTRY[lang]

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
