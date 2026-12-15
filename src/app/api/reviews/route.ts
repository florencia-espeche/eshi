import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const productId = searchParams.get('productId')
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })

  const reviews = await prisma.review.findMany({
    where:   { productId, approved: true },
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { name: true } } },
  })

  const total = reviews.length
  const avg   = total > 0 ? reviews.reduce((a, r) => a + r.rating, 0) / total : 0
  const dist  = [5,4,3,2,1].map(s => ({ stars: s, count: reviews.filter(r => r.rating === s).length }))

  return NextResponse.json({ reviews, avg: Math.round(avg * 10) / 10, total, dist })
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Login required' }, { status: 401 })

  const { productId, rating, title, body } = await req.json()
  if (!productId || !rating || !body) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  if (rating < 1 || rating > 5) return NextResponse.json({ error: 'Rating 1-5' }, { status: 400 })

  // MUST be a verified purchase
  const order = await prisma.order.findFirst({
    where: {
      userId: session.user.id,
      status: { in: ['PAID','PROCESSING','SHIPPED','DELIVERED'] },
      items:  { some: { productId } },
    },
  })
  if (!order) return NextResponse.json({ error: 'Solo compradores verificados pueden reseñar este producto.' }, { status: 403 })

  // Check duplicate
  const existing = await prisma.review.findFirst({ where: { productId, userId: session.user.id } })
  if (existing) return NextResponse.json({ error: 'Ya reseñaste este producto.' }, { status: 409 })

  const review = await prisma.review.create({
    data: { productId, userId: session.user.id, rating, title: title || null, body, verified: true, approved: false },
  })

  return NextResponse.json({ ok: true, review, pending: true })
}
