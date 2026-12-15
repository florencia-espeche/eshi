import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { getCategoryBySlug, getCategoryBreadcrumb, getMenuCards } from '@/lib/categories'
import { localizeProduct } from '@/lib/i18n-db'
import { getSiteName } from '@/lib/site-name'
import { resolveBrand } from '@/lib/resolve-brand'
import { usdToArs } from '@/lib/exchange-rate'
import type { Locale } from '@/i18n/config'

// GET /api/mobile/collection/[slug]?lang=es&sort=price-asc|price-desc|newest
// Espejo de src/app/[lang]/collections/[...slug]/page.tsx, como JSON.
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { searchParams } = new URL(req.url)
  const lang = (searchParams.get('lang') === 'en' ? 'en' : 'es') as Locale
  const sort = searchParams.get('sort') ?? ''

  const [arsRate, siteName, cat, breadcrumb] = await Promise.all([
    lang === 'es' ? usdToArs(1).catch(() => 1000) : Promise.resolve(1),
    getSiteName(),
    getCategoryBySlug(slug, lang),
    getCategoryBreadcrumb(slug, lang),
  ])

  if (!cat) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }

  const rd = (t: string) => resolveBrand(t, siteName)

  const allSlugs = [cat.slug, ...cat.children.map((c: any) => c.slug)]
  const orderBy =
    sort === 'price-asc' ? { price: 'asc' as const } :
    sort === 'price-desc' ? { price: 'desc' as const } :
    { createdAt: 'desc' as const }

  const products = await safeQuery(() => prisma.product.findMany({
    where: { category: { slug: { in: allSlugs } } },
    orderBy,
    include: {
      images: { orderBy: { position: 'asc' } },
      _count: { select: { reviews: { where: { approved: true } } } },
    },
  }), [])

  const productIds = products.map((p: any) => p.id)
  const avgRatings = await prisma.review.groupBy({
    by: ['productId'], where: { productId: { in: productIds }, approved: true },
    _avg: { rating: true },
  }).catch(() => [] as any[])
  const avgMap = Object.fromEntries(avgRatings.map((r: any) => [r.productId, r._avg.rating]))

  const localizedProducts = products.map((p: any) => ({
    ...localizeProduct(p, lang),
    avgRating: avgMap[p.id] ?? null,
    reviewCount: p._count.reviews,
  }))

  const menuCards = getMenuCards(cat, lang).map(card => ({ ...card, label: rd(card.label) }))
  const children = cat.children.map((child: any) => {
    const cards = getMenuCards(child, lang)
    const image = cards[0]?.type === 'image' ? cards[0].src : child.heroImage1
    return { id: child.id, name: rd(child.name), slug: child.slug, image: image ?? null }
  })

  return new NextResponse(JSON.stringify({
    _debug: localizedProducts.map((p: any) => ({
      name: p.name, avgRating: p.avgRating, reviewCount: p.reviewCount,
    })),
    siteName,
    arsRate,
    lang,
    category: {
      id: cat.id,
      name: rd(cat.name),
      slug: cat.slug,
      description: cat.description ? rd(cat.description) : null,
      heroImage1: cat.heroImage1,
      heroImage2: cat.heroImage2,
      heroVideo1: cat.heroVideo1,
      heroVideo2: cat.heroVideo2,
    },
    breadcrumb: breadcrumb.map(b => ({ name: rd(b.name), slug: b.slug })),
    children,
    menuCards,
    products: localizedProducts,
  }, null, 2), { headers: { 'content-type': 'application/json' } })
}
