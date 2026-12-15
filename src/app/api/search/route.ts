import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { trField } from '@/i18n/fields'
import { parseLocale } from '@/i18n/config'

// Relevance scoring weights
const W = { nameExact: 100, nameStart: 80, nameContains: 50, descContains: 20, slugContains: 30 }

function score(text: string | null | undefined, q: string, weight: number): number {
  if (!text) return 0
  const t = text.toLowerCase()
  const s = q.toLowerCase()
  if (t === s)           return weight * 2
  if (t.startsWith(s))  return weight * 1.5
  if (t.includes(s))    return weight
  // Multi-word: score by how many terms match
  const words = s.split(/\s+/).filter(Boolean)
  if (words.length > 1) {
    const matchCount = words.filter(w => t.includes(w)).length
    if (matchCount === words.length) return weight * 0.8  // all words match
    if (matchCount > 0) return weight * 0.4 * (matchCount / words.length)  // partial match
  }
  // Single word query - try partial match
  if (words.length === 1 && t.includes(words[0])) return weight * 0.6
  return 0
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const q    = (searchParams.get('q') ?? '').trim()
  const lang = parseLocale(searchParams.get('lang'), 'en')
  const isEs = lang === 'es'

  if (q.length < 2) return NextResponse.json({ products: [], categories: [], pages: [], suggestions: [] })

  const ql = q.toLowerCase()

  // Stopwords to exclude from per-term search
  const STOPWORDS = new Set(['de','la','el','lo','las','los','un','una','del','al','en','por','con','que','se','su','es','son','no','para'])

  // Split into meaningful terms only (length > 2, not stopwords)
  const terms = ql.split(/\s+/).filter(w => w.length > 2 && !STOPWORDS.has(w))

  // Synonym map: Spanish → English equivalents to also search
  const SYNONYMS: Record<string, string[]> = {
    'mujer':       ['women', 'woman', 'femme', 'lady', 'ladies'],
    'hombre':      ['men', 'man', 'homme', 'male'],
    'billetera':   ['wallet', 'purse', 'cartera'],
    'billeteras':  ['wallet', 'wallets', 'purse', 'cartera'],
    'zapato':      ['shoe', 'shoes', 'footwear'],
    'zapatos':     ['shoes', 'shoe', 'footwear'],
    'bolso':       ['bag', 'handbag', 'tote', 'purse'],
    'bolsa':       ['bag', 'handbag', 'tote', 'purse'],
    'cartera':     ['wallet', 'bag', 'handbag', 'purse'],
    'carteras':    ['wallets', 'bags', 'handbags'],
    'vestido':     ['dress', 'gown'],
    'vestidos':    ['dresses', 'gowns'],
    'remera':      ['tshirt', 'shirt', 'top'],
    'pantalon':    ['pants', 'trousers'],
    'abrigo':      ['coat', 'jacket', 'outerwear'],
    'zapatilla':   ['sneaker', 'sneakers', 'trainer'],
    'zapatillas':  ['sneakers', 'trainers', 'shoes'],
    'accesorio':   ['accessory', 'accessories'],
    'accesorios':  ['accessories', 'accessory'],
    'perfume':     ['fragrance', 'perfume'],
    'anteojos':    ['sunglasses', 'glasses', 'eyewear'],
    'lentes':      ['sunglasses', 'glasses', 'eyewear'],
    'cinturon':    ['belt', 'belts'],
    'cinturones':  ['belts', 'belt'],
    'pañuelo':     ['scarf', 'scarves', 'foulard'],
    'bufanda':     ['scarf', 'scarves'],
    'joyas':       ['jewelry', 'jewellery'],
    'joya':        ['jewel', 'jewelry'],
    'collar':      ['necklace', 'choker'],
    'pulsera':     ['bracelet', 'bangle'],
    'anillo':      ['ring', 'rings'],
    'aretes':      ['earrings'],
    'aros':        ['earrings'],
  }

  // Expand terms with English synonyms
  const expandedTerms = [...terms]
  for (const term of terms) {
    const syns = SYNONYMS[term]
    if (syns) expandedTerms.push(...syns)
  }
  const allTerms = [...new Set(expandedTerms)]

  // Build OR conditions: match full query OR any individual term (including synonyms)
  const buildTermConditions = (field: string) => {
    const conditions: any[] = [
      { [field]: { contains: q, mode: 'insensitive' } }, // full query
      ...allTerms.map(t => ({ [field]: { contains: t, mode: 'insensitive' } })), // each word + synonyms
    ]
    return conditions
  }

  // ── Products ──────────────────────────────────────────────────────────────
  const products = await prisma.product.findMany({
    where: {
      OR: [
        ...buildTermConditions('name'),
        ...buildTermConditions('nameEs'),
        ...buildTermConditions('nameFr'),
        ...buildTermConditions('nameIt'),
        ...buildTermConditions('description'),
        ...buildTermConditions('descriptionEs'),
        ...buildTermConditions('descriptionFr'),
        ...buildTermConditions('descriptionIt'),
        ...buildTermConditions('slug'),
        // Also search by category name
        { category: { name:   { contains: q, mode: 'insensitive' } } },
        { category: { nameEs: { contains: q, mode: 'insensitive' } } },
        { category: { nameFr: { contains: q, mode: 'insensitive' } } },
        { category: { nameIt: { contains: q, mode: 'insensitive' } } },
        ...allTerms.map(t => ({ category: { name:   { contains: t, mode: 'insensitive' } } })),
        ...allTerms.map(t => ({ category: { nameEs: { contains: t, mode: 'insensitive' } } })),
        ...allTerms.map(t => ({ category: { nameFr: { contains: t, mode: 'insensitive' as const } } })),
        ...allTerms.map(t => ({ category: { nameIt: { contains: t, mode: 'insensitive' as const } } })),
      ],
    },
    take: 20,
    include: {
      images:   { orderBy: { position: 'asc' }, take: 1 },
      category: { select: { name: true, nameEs: true, nameFr: true, nameIt: true } },
    },
  })

  const scoredProducts = products.map(p => {
    const name = trField<string>(p, 'name', lang)
    const desc = trField<string | null>(p, 'description', lang)
    const catName = p.category ? trField<string>(p.category, 'name', lang) : undefined
    const s =
      score(p.name, q, W.nameContains) +
      score(p.nameEs, q, W.nameContains) +
      score(p.nameFr, q, W.nameContains) +
      score(p.nameIt, q, W.nameContains) +
      score(desc, q, W.descContains) +
      score(p.slug, q, W.slugContains)
    return {
      id:       p.id,
      name,
      slug:     p.slug,
      price:    p.price,
      category: catName ?? '',
      image:    p.images[0]?.url ?? null,
      isNew:    p.isNew,
      score:    s,
    }
  }).sort((a, b) => b.score - a.score)
    .filter(p => p.score > 0)  // only results with actual relevance
    .slice(0, 8)

  // ── Categories ────────────────────────────────────────────────────────────
  const categories = await prisma.category.findMany({
    where: {
      OR: [
        { name:        { contains: q, mode: 'insensitive' } },
        { nameEs:      { contains: q, mode: 'insensitive' } },
        { nameFr:      { contains: q, mode: 'insensitive' } },
        { nameIt:      { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { slug:        { contains: q, mode: 'insensitive' } },
        ...allTerms.map(t => ({ name:   { contains: t, mode: 'insensitive' } })),
        ...allTerms.map(t => ({ nameEs: { contains: t, mode: 'insensitive' } })),
        ...allTerms.map(t => ({ nameFr: { contains: t, mode: 'insensitive' as const } })),
        ...allTerms.map(t => ({ nameIt: { contains: t, mode: 'insensitive' as const } })),
        ...allTerms.map(t => ({ slug:   { contains: t, mode: 'insensitive' } })),
      ] as any,
    },
    take: 6,
    select: { id: true, name: true, nameEs: true, nameFr: true, nameIt: true, slug: true, parentId: true },
  })

  const scoredCats = categories.map(c => ({
    id:   c.id,
    name: trField<string>(c, 'name', lang),
    slug: c.slug,
    score: score(c.name, q, W.nameContains) + score(c.nameEs, q, W.nameContains) + score(c.nameFr, q, W.nameContains) + score(c.nameIt, q, W.nameContains),
  })).sort((a, b) => b.score - a.score)

  // ── Static pages ──────────────────────────────────────────────────────────
  const pages = await prisma.page.findMany({
    where: {
      OR: [
        { title:   { contains: q, mode: 'insensitive' } },
        { titleEs: { contains: q, mode: 'insensitive' } },
        { titleFr: { contains: q, mode: 'insensitive' } },
        { titleIt: { contains: q, mode: 'insensitive' } },
      ],
    },
    take: 3,
    select: { id: true, slug: true, title: true, titleEs: true, titleFr: true, titleIt: true },
  })

  const scoredPages = pages.map(p => ({
    slug:  p.slug,
    title: trField<string>(p, 'title', lang),
  }))

  // ── Smart suggestions (related terms) ─────────────────────────────────────
  // Pull category names + product names to suggest related searches
  const suggestions: string[] = []

  // Add category names as suggestions if product results came from that category
  const seenCats = new Set(scoredProducts.map(p => p.category))
  seenCats.forEach(c => { if (c && !c.toLowerCase().includes(ql)) suggestions.push(c) })

  // Common fashion terms that relate to the query
  const FASHION_TERMS: Record<string, string[]> = {
    bag:       ['Handbags', 'Tote', 'Clutch', 'Shoulder Bag'],
    shoe:      ['Pumps', 'Sandals', 'Sneakers', 'Boots'],
    dress:     ['Ready-To-Wear', 'Gowns', 'Mini Dress'],
    perfume:   ['Fragrance', 'Eau de Parfum', 'Beauty'],
    jewelry:   ['Fine Jewelry', 'Necklaces', 'Rings'],
    bolso:     ['Carteras', 'Bolso de Mano', 'Clutch'],
    zapato:    ['Zapatos de Tacon', 'Sandalias', 'Botas'],
    vestido:   ['Ready-To-Wear', 'Prêt-à-Porter'],
    perfume2:  ['Fragancia', 'Eau de Parfum', 'Belleza'],
    joya:      ['Joyeria', 'Collares', 'Anillos'],
  }
  Object.entries(FASHION_TERMS).forEach(([key, terms]) => {
    if (ql.includes(key)) suggestions.push(...terms.slice(0, 2))
  })

  return NextResponse.json({
    products:    scoredProducts,
    categories:  scoredCats,
    pages:       scoredPages,
    suggestions: [...new Set(suggestions)].slice(0, 4),
    total:       scoredProducts.length + scoredCats.length + scoredPages.length,
  })
}
