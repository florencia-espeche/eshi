import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { localizeProduct } from '@/lib/i18n-db'
import { translateColor } from '@/lib/color-translations'
import { getSiteName } from '@/lib/site-name'
import { usdToArs } from '@/lib/exchange-rate'
import { mobileVideoUrl } from '@/lib/mobile-video-url'
import { parseLocale, type Locale } from '@/i18n/config'
import { trField } from '@/i18n/fields'

function parseJsonArray(json: string | null | undefined): string[] {
  if (!json) return []
  try {
    const p = JSON.parse(json)
    return Array.isArray(p) ? p.filter(Boolean) : []
  } catch {
    return []
  }
}

// GET /api/mobile/product/[slug]?lang=es
// Espejo de src/app/[lang]/product/[slug]/page.tsx (+ RelatedProducts), como JSON.
// Reseñas NO van acá — la app pega directo contra el endpoint público existente
// GET /api/reviews?productId= (ya es público, no hace falta duplicarlo).
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { searchParams } = new URL(req.url)
  const lang = parseLocale(searchParams.get('lang'))

  const [arsRate, siteName, product] = await Promise.all([
    lang === 'es' ? usdToArs(1).catch(() => 1000) : Promise.resolve(1),
    getSiteName(),
    safeQuery(() => prisma.product.findUnique({
      where: { slug },
      include: {
        images: { orderBy: { position: 'asc' } },
        variants: { orderBy: [{ color: 'asc' }, { size: 'asc' }] },
        category: true,
      },
    }), null),
  ])

  if (!product) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }

  const p = localizeProduct(product as any, lang) as any

  const accordion = {
    description: p.description ?? null,
    details: parseJsonArray(trField<string | null>(p, 'accordionDetails', lang)),
    shipping: parseJsonArray(trField<string | null>(p, 'accordionShipping', lang)),
    payment: parseJsonArray(trField<string | null>(p, 'accordionPayment', lang)),
  }
  const RELATED_TITLE: Record<Locale, string> = {
    es: 'Te Puede Interesar', en: 'You May Also Like', fr: 'Vous aimerez aussi', it: 'Potrebbe interessarti',
  }
  const RELATED_SUBTITLE: Record<Locale, string> = {
    es: 'De la misma colección', en: 'From the same collection', fr: 'De la même collection', it: 'Della stessa collezione',
  }

  // Relacionados: curados primero (ProductRelation), si no hay, misma categoría.
  const curated = await safeQuery(() => prisma.productRelation.findMany({
    where: { fromId: product.id },
    orderBy: { sortOrder: 'asc' },
    include: { to: { include: { images: { orderBy: { position: 'asc' }, take: 2 } } } },
  }), [])

  let related: any[] = curated.map(r => r.to)
  const isCurated = related.length > 0
  if (!isCurated) {
    related = await safeQuery(() => prisma.product.findMany({
      where: { categoryId: product.categoryId, id: { not: product.id } },
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: { images: { orderBy: { position: 'asc' }, take: 2 } },
    }), [])
  }

  return NextResponse.json({
    siteName,
    arsRate,
    lang,
    product: {
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: p.price,
      compareAt: p.compareAt,
      gender: p.gender,
      categoryId: p.categoryId,
      categoryName: p.category ? trField<string>(p.category, 'name', lang) : null,
      isNew: p.isNew,
      images: p.images.map((img: any) => ({ ...img, videoUrl: mobileVideoUrl(img.videoUrl) })),
      variants: p.variants.map((v: any) => ({
        ...v,
        colorEs: v.color ? translateColor(v.color, lang) : null,
      })),
      accordion,
    },
    related: {
      title: RELATED_TITLE[lang],
      subtitle: !isCurated ? RELATED_SUBTITLE[lang] : null,
      products: related.map(r => ({
        id: r.id, name: trField<string>(r, 'name', lang), slug: r.slug, price: r.price, images: r.images,
      })),
    },
  })
}
