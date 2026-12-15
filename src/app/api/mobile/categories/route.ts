import { NextRequest, NextResponse } from 'next/server'
import { getAllCategories, getMenuCards } from '@/lib/categories'
import { getSiteName } from '@/lib/site-name'
import { getSiteSettings } from '@/lib/footer-data'
import { resolveBrand } from '@/lib/resolve-brand'
import type { Locale } from '@/i18n/config'

// GET /api/mobile/categories?lang=es
// Árbol completo de categorías (ya localizado) + menu cards de cada nivel,
// para que el mega menu mobile no tenga que resolver esa lógica dos veces.
// rd = reemplazo de marca: la app muestra el nombre de la tienda donde la base dice "Dior", igual que el sitio
function withCards(cat: Awaited<ReturnType<typeof getAllCategories>>[number], lang: Locale, rd: (t: string) => string): any {
  let menuCards: ReturnType<typeof getMenuCards> = []
  try {
    menuCards = getMenuCards(cat, lang)
  } catch {
    // Una categoría con datos de menú mal formados no debe tirar abajo todo
    // el árbol — la dejamos sin cards en vez de romper el endpoint entero.
  }
  return {
    id: cat.id,
    name: rd(cat.name),
    slug: cat.slug,
    menuCards: menuCards.map(card => ({ ...card, label: rd(card.label) })),
    children: (cat.children ?? []).map(c => withCards(c, lang, rd)),
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const lang = (searchParams.get('lang') === 'en' ? 'en' : 'es') as Locale

    const [categories, siteName, siteSettings] = await Promise.all([
      getAllCategories(lang),
      getSiteName(),
      getSiteSettings(),
    ])

    const rd = (t: string) => resolveBrand(t, siteName)

    return NextResponse.json({
      siteName,
      whatsappNumber: siteSettings?.whatsappNumber ?? null,
      categories: categories.map(c => withCards(c, lang, rd)),
    })
  } catch (err) {
    // Nunca dejar que una excepción tire la conexión (eso es lo que Cloudflare
    // reporta como error 530) — devolvemos un JSON de error legible en su lugar.
    console.error('[api/mobile/categories] error:', err)
    return NextResponse.json(
      { error: 'internal_error', message: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    )
  }
}
