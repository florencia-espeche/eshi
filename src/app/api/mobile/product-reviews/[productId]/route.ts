import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/mobile/product-reviews/[productId]
// Espejo de GET /api/reviews del sitio (mismo query, mismo avg/dist), pero
// sumando el país del comprador (de su dirección predeterminada) a cada
// reseña — el endpoint público del sitio no lo trae, así que en vez de
// tocarlo armamos este nuevo. Público igual que el original: no requiere
// login para leer reseñas.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })

  const reviews = await prisma.review.findMany({
    where: { productId, approved: true },
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: {
          name: true,
          addresses: {
            where: { isDefault: true },
            select: { country: true },
            take: 1,
          },
        },
      },
    },
  })

  const total = reviews.length
  const avg = total > 0 ? reviews.reduce((a, r) => a + r.rating, 0) / total : 0
  const dist = [5, 4, 3, 2, 1].map(s => ({ stars: s, count: reviews.filter(r => r.rating === s).length }))

  return NextResponse.json({
    reviews: reviews.map(r => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      verified: r.verified,
      createdAt: r.createdAt,
      user: { name: r.user?.name ?? null },
      country: r.user?.addresses?.[0]?.country ?? null,
    })),
    avg: Math.round(avg * 10) / 10,
    total,
    dist,
  })
}
