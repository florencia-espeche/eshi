import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { localizeProduct } from '@/lib/i18n-db'
import { translateColor } from '@/lib/color-translations'
import { getSiteName } from '@/lib/site-name'
import { usdToArs } from '@/lib/exchange-rate'
import { mobileVideoUrl } from '@/lib/mobile-video-url'
import type { Locale } from '@/i18n/config'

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
  const lang = (searchParams.get('lang') === 'en' ? 'en' : 'es') as Locale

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

  const isEs = lang === 'es'
  const accordion = {
    description: (isEs ? p.descriptionEs : p.description) ?? p.description ?? null,
    details: parseJsonArray(isEs ? p.accordionDetailsEs : p.accordionDetails),
    shipping: parseJsonArray(isEs ? p.accordionShippingEs : p.accordionShipping),
    payment: parseJsonArray(isEs ? p.accordionPaymentEs : p.accordionPayment),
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
      categoryName: p.category?.name ?? null,
      isNew: p.isNew,
      images: p.images.map((img: any) => ({ ...img, videoUrl: mobileVideoUrl(img.videoUrl) })),
      variants: p.variants.map((v: any) => ({
        ...v,
        colorEs: v.color ? translateColor(v.color, lang) : null,
      })),
      accordion,
    },
    related: {
      title: isEs ? 'Te Puede Interesar' : 'You May Also Like',
      subtitle: !isCurated ? (isEs ? 'De la misma colección' : 'From the same collection') : null,
      products: related.map(r => ({
        id: r.id, name: r.name, slug: r.slug, price: r.price, images: r.images,
      })),
    },
  })
}
