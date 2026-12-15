import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getMobileUser } from '@/lib/mobile-auth'
import { parseLocale, type Locale } from '@/i18n/config'
import { trField } from '@/i18n/fields'

// GET /api/mobile/reviews?lang=es
// Espejo de la lógica de src/app/[lang]/account/reviews/page.tsx: productos
// de órdenes pagas, con el estado de reseña de cada uno (ya reseñado o no).
export async function GET(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const lang = parseLocale(searchParams.get('lang'))
  const isEs = lang === 'es'

  const paidOrders = await prisma.order.findMany({
    where: { userId: auth.userId, status: { in: ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] } },
    include: {
      items: { include: { product: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } } } },
    },
  }).catch(() => [])

  const productMap = new Map<string, any>()
  for (const order of paidOrders) {
    for (const item of order.items) {
      if (item.product && !productMap.has(item.product.id)) {
        productMap.set(item.product.id, item.product)
      }
    }
  }
  const purchasedProducts = Array.from(productMap.values())

  const existingReviews = await prisma.review.findMany({ where: { userId: auth.userId } }).catch(() => [])
  const reviewByProductId = new Map(existingReviews.map((r: any) => [r.productId, r]))

  return NextResponse.json(
    purchasedProducts.map(p => ({
      id: p.id,
      name: trField<string>(p, 'name', lang),
      slug: p.slug,
      image: p.images[0]?.url ?? null,
      reviewed: reviewByProductId.has(p.id),
      review: reviewByProductId.get(p.id) ?? null,
    }))
  )
}

// POST /api/mobile/reviews — espejo de POST /api/reviews (misma validación:
// compra verificada, sin duplicados, queda pendiente de aprobación).
export async function POST(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { productId, rating, title, body } = await req.json().catch(() => ({}))
  if (!productId || !rating || !body) {
    return NextResponse.json({ error: 'missing_fields' }, { status: 400 })
  }
  if (rating < 1 || rating > 5) {
    return NextResponse.json({ error: 'invalid_rating' }, { status: 400 })
  }

  const order = await prisma.order.findFirst({
    where: {
      userId: auth.userId,
      status: { in: ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] },
      items: { some: { productId } },
    },
  })
  if (!order) {
    return NextResponse.json({ error: 'not_verified_purchase' }, { status: 403 })
  }

  const existing = await prisma.review.findFirst({ where: { productId, userId: auth.userId } })
  if (existing) {
    return NextResponse.json({ error: 'already_reviewed' }, { status: 409 })
  }

  const review = await prisma.review.create({
    data: { productId, userId: auth.userId, rating, title: title || null, body, verified: true, approved: false },
  })

  return NextResponse.json({ ok: true, review, pending: true })
}
