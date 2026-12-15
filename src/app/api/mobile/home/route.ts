import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { usdToArs } from '@/lib/exchange-rate'
import { getHomeSections } from '@/lib/home-sections'
import { getSiteName } from '@/lib/site-name'
import { getSiteSettings } from '@/lib/footer-data'
import { resolveBrandOpt } from '@/lib/resolve-brand'
import { mobileVideoUrl } from '@/lib/mobile-video-url'
import type { Locale } from '@/i18n/config'

// GET /api/mobile/home?lang=es
// Espejo de la data que arma la home del sitio (src/app/[lang]/page.tsx),
// pero como JSON para la app mobile. No modifica ni reutiliza el JSX del
// sitio — solo las mismas fuentes de datos (lib/home-sections, lib/prisma).
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const lang = (searchParams.get('lang') === 'en' ? 'en' : 'es') as Locale

  const [arsRate, siteName, siteSettings, sections, featured] = await Promise.all([
    lang === 'es' ? usdToArs(1).catch(() => 1000) : Promise.resolve(1),
    getSiteName(),
    getSiteSettings(),
    getHomeSections(lang),
    safeQuery(() => prisma.product.findMany({
      where: { featured: true }, take: 4,
      orderBy: { createdAt: 'desc' },
      include: { images: { orderBy: { position: 'asc' }, take: 2 } },
    }), []),
  ])

  const rd = (t: string | null | undefined) => resolveBrandOpt(t, siteName)

  // Aplica el reemplazo de marca ({{SITENAME}} / nombre legado) server-side
  // en cada sección, así la app mobile no necesita conocer esa lógica.
  const resolvedSections: Record<string, {
    mediaUrl: string | null; posterUrl: string | null
    eyebrow: string | null; title: string | null; body: string | null
    linkHref: string | null; linkLabel: string | null
  }> = {}
  for (const [key, s] of Object.entries(sections)) {
    resolvedSections[key] = {
      mediaUrl: mobileVideoUrl(s.mediaUrl),
      posterUrl: s.posterUrl,
      eyebrow: rd(s.eyebrow),
      title: rd(s.title),
      body: rd(s.body),
      linkHref: s.linkHref,
      linkLabel: s.linkLabel,
    }
  }

  return NextResponse.json({
    siteName,
    arsRate,
    lang,
    whatsappNumber: siteSettings?.whatsappNumber ?? null,
    sections: resolvedSections,
    featuredProducts: featured,
  })
}
