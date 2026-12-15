import { NextRequest, NextResponse } from 'next/server'
import { getPage, pageParagraphs } from '@/lib/pages'
import type { Locale } from '@/i18n/config'

// GET /api/mobile/page/[slug]?lang=es
// Sirve about, stores, shipping, careers, heritage, sustainability, privacy,
// terms, cookies, accessibility, size-guide — todas usan el mismo modelo
// Page + getPage() del sitio, con el mismo fallback a DEFAULT_PAGES para
// nunca devolver 404 antes de que el admin cargue el contenido.
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { searchParams } = new URL(req.url)
  const lang = (searchParams.get('lang') === 'en' ? 'en' : 'es') as Locale

  const page = await getPage(slug, lang)
  if (!page) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }

  return NextResponse.json({
    title: page.title,
    paragraphs: pageParagraphs(page.content),
  })
}
