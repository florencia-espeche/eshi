import { prisma } from '@/lib/prisma'
import { getSiteName } from '@/lib/site-name'
import { usdToArs } from '@/lib/exchange-rate'
import { trField } from '@/i18n/fields'

export interface RagContext {
  products:    any[]
  allProducts: any[]
  categories:  any[]
  pages:       any[]
  settings:    any
  siteName:    string
  arsRate:     number
}

const STOPWORDS = new Set([
  'que','qué','cuál','cual','cuáles','como','cómo','donde','dónde','cuando',
  'what','which','how','where','when','the','a','an','is','are','do','have',
  'me','mi','my','sus','los','las','del','de','en','por','para','con','sin',
  'can','you','i','we','they','it','this','that','and','or','but','show',
  'tell','need','want','looking','find','have','get','please','help',
  'tienen','tienes','hay','busco','quiero','necesito','ver','mostrar','dame',
])

function extractTerms(query: string): string[] {
  return query.toLowerCase()
    .replace(/[¿?!¡.,;:()]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2 && !STOPWORDS.has(w))
    .slice(0, 6)
}

function buildProductSearch(terms: string[]) {
  if (terms.length === 0) return undefined
  const conditions: any[] = []
  for (const term of terms) {
    conditions.push(
      { name:          { contains: term, mode: 'insensitive' } },
      { nameEs:        { contains: term, mode: 'insensitive' } },
      { description:   { contains: term, mode: 'insensitive' } },
      { descriptionEs: { contains: term, mode: 'insensitive' } },
      { category:      { name: { contains: term, mode: 'insensitive' } } },
      { category:      { nameEs: { contains: term, mode: 'insensitive' } } },
      { tags:          { contains: term, mode: 'insensitive' } },
    )
  }
  return { OR: conditions }
}

const productInclude = {
  category: { select: { name: true, nameEs: true, slug: true } },
  images:   { orderBy: { position: 'asc' as const }, take: 1 },
  variants: { select: { size: true, color: true, stock: true } },
}

export async function buildRagContext(query: string, lang: string): Promise<RagContext> {
  const q = query.toLowerCase()

  const wantsShipping = /ship|envio|entrega|devolu|return|cambio|flete/i.test(q)
  const wantsContact  = /contact|soport|ayuda|help|email|telef|phone|whatsapp/i.test(q)

  const [allProducts, categories, pages, settings, siteName, arsRate] = await Promise.all([

    // ALL products - no limit filtering, Claude does semantic matching
    prisma.product.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        category: { select: { id: true, name: true, nameEs: true, nameFr: true, nameIt: true, slug: true } },
        images:   { orderBy: { position: 'asc' as const }, take: 1 },
        variants: { select: { size: true, color: true, stock: true } },
      },
    }).catch(() => []),

    // ALL categories - full tree, no limit
    prisma.category.findMany({
      select: { id: true, name: true, nameEs: true, nameFr: true, nameIt: true, slug: true, parentId: true, sortOrder: true },
      orderBy: [{ parentId: 'asc' }, { sortOrder: 'asc' }],
    }).catch(() => []),

    // Pages
    prisma.page.findMany({
      where: (wantsShipping || wantsContact)
        ? { slug: { in: ['shipping', 'returns', 'about', 'contact', 'privacy', 'terms'] } }
        : { slug: { in: ['about', 'contact', 'shipping'] } },
      take: 5,
      select: { slug: true, title: true, titleEs: true, titleFr: true, titleIt: true, content: true, contentEs: true, contentFr: true, contentIt: true },
    }).catch(() => []),

    // Settings
    prisma.siteSettings.findUnique({
      where:  { id: 'singleton' },
      select: { supportEmail: true, supportPhone: true, whatsappNumber: true },
    }).catch(() => null),

    getSiteName(),
    lang === 'es' ? usdToArs(1).catch(() => 1000) : Promise.resolve(1),
  ])

  return {
    products:    allProducts as any[],  // all products, Claude filters semantically
    allProducts: allProducts as any[],
    categories:  categories as any[],
    pages:       pages as any[],
    settings,
    siteName,
    arsRate,
  }
}

export function formatRagContext(ctx: RagContext, lang: string): string {
  const isEs = lang === 'es'
  // Nombre "local": en fr/it el del idioma del chat; en es/en el español (como antes), con el inglés al lado.
  const loc = (rec: any, fallback?: string): string =>
    (lang === 'fr' || lang === 'it') ? trField<string>(rec, 'name', lang) : (rec?.nameEs ?? rec?.name ?? fallback ?? '')
  const APP  = (process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')
  const parts: string[] = []

  // Price formatter
  const fmtPrice = (usd: number) => {
    if (isEs && ctx.arsRate > 1) {
      const ars = Math.round(usd * ctx.arsRate)
      return `ARS ${ars.toLocaleString('es-AR')}`
    }
    return `USD ${usd.toFixed(2)}`
  }

  // ── All Categories (full tree, always) ──────────────────────────────────
  if (ctx.categories.length > 0) {
    parts.push('=== CATEGORÍAS / COLECCIONES DEL SITIO ===')
    parts.push(`(Total: ${ctx.categories.length} categorías)\n`)
    const roots = ctx.categories.filter(c => !c.parentId)
    roots.forEach(c => {
      const nameEs  = loc(c)
      const nameEn  = c.name
      parts.push(`• ${nameEs} (EN: ${nameEn}) → ${APP}/${lang}/collections/${c.slug}`)
      const children = ctx.categories.filter(ch => ch.parentId === c.id)
      children.forEach(ch => {
        const chEs = loc(ch)
        const chEn = ch.name
        parts.push(`  └ ${chEs} (EN: ${chEn}) → ${APP}/${lang}/collections/${ch.slug}`)
        const grandchildren = ctx.categories.filter(gc => gc.parentId === ch.id)
        grandchildren.forEach(gc => {
          const gcEs = loc(gc)
          const gcEn = gc.name
          parts.push(`    └ ${gcEs} (EN: ${gcEn}) → ${APP}/${lang}/collections/${gc.slug}`)
        })
      })
    })
  }

  // ── Full catalog grouped by category ────────────────────────────────────
  if (ctx.allProducts.length > 0) {
    parts.push('\n=== CATÁLOGO COMPLETO ===')
    parts.push(`Total: ${ctx.allProducts.length} productos\n`)

    const byCat: Record<string, any[]> = {}
    ctx.allProducts.forEach((p: any) => {
      const catEs = p.category ? loc(p.category) : 'Sin categoría'
      const catEn = p.category?.name ?? 'No category'
      const key   = `${catEs} / ${catEn}`
      if (!byCat[key]) byCat[key] = []
      byCat[key].push(p)
    })

    Object.entries(byCat).forEach(([cat, prods]) => {
      parts.push(`\n📁 ${cat} (${prods.length}):`)
      prods.forEach((p: any) => {
        const nameEs  = loc(p)
        const nameEn  = p.name
        const both    = nameEs !== nameEn ? `${nameEs} / ${nameEn}` : nameEs
        const inStock = p.variants?.some((v: any) => v.stock > 0)
        const sizes   = [...new Set((p.variants ?? []).filter((v: any) => v.size).map((v: any) => v.size))].join(', ')
        const colors  = [...new Set((p.variants ?? []).filter((v: any) => v.color).map((v: any) => v.color))].join(', ')
        const desc    = trField<string | null>(p, 'description', lang) ?? ''
        const cleanDesc = desc.replace(/<[^>]+>/g, '').slice(0, 80)
        parts.push(
          `  • ${both} | ${fmtPrice(p.price)}` +
          ` | ${inStock ? '✓ stock' : '✗ sin stock'}` +
          (sizes  ? ` | talles: ${sizes}`   : '') +
          (colors ? ` | colores: ${colors}` : '') +
          ` | ${APP}/${lang}/product/${p.slug}` +
          (cleanDesc ? ` | ${cleanDesc}` : '')
        )
      })
    })
  }

  // ── Pages ─────────────────────────────────────────────────────────────────
  if (ctx.pages.length > 0) {
    parts.push('\n=== INFORMACIÓN DE LA TIENDA ===')
    ctx.pages.forEach(p => {
      const title   = trField<string>(p, 'title', lang)
      const content = trField<string>(p, 'content', lang)
      if (content) {
        const clean = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
        parts.push(`• ${title}: ${clean.slice(0, 400)}`)
      }
    })
  }

  // ── Contact ───────────────────────────────────────────────────────────────
  if (ctx.settings) {
    const lines = []
    if (ctx.settings.supportEmail)   lines.push(`Email: ${ctx.settings.supportEmail}`)
    if (ctx.settings.supportPhone)   lines.push(`Tel: ${ctx.settings.supportPhone}`)
    if (ctx.settings.whatsappNumber) lines.push(`WhatsApp: ${ctx.settings.whatsappNumber}`)
    if (lines.length) parts.push('\n=== CONTACTO ===\n' + lines.join(' | '))
  }

  return parts.join('\n')
}
