import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getMobileUser } from '@/lib/mobile-auth'
import { localizeProduct } from '@/lib/i18n-db'
import type { Locale } from '@/i18n/config'

// GET /api/wishlist del sitio solo devuelve IDs (para marcar el corazón en
// las grillas) — acá devolvemos los productos completos, porque esta
// pantalla en mobile ES el listado (necesita foto/nombre/precio directo).
export async function GET(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const lang = (searchParams.get('lang') === 'en' ? 'en' : 'es') as Locale

  const items = await prisma.wishlistItem.findMany({
    where: { userId: auth.userId },
    orderBy: { id: 'desc' },
    include: {
      product: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } },
    },
  })

  return NextResponse.json(
    items
      .filter(i => i.product)
      .map(i => ({
        ...localizeProduct(i.product, lang),
        images: i.product.images,
      }))
  )
}

// POST /api/mobile/wishlist { productId } — alterna adentro/afuera, igual
// que /api/wishlist del sitio.
export async function POST(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { productId } = await req.json().catch(() => ({}))
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })

  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_productId: { userId: auth.userId, productId } },
  })

  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } })
    return NextResponse.json({ wishlisted: false })
  }
  await prisma.wishlistItem.create({ data: { userId: auth.userId, productId } })
  return NextResponse.json({ wishlisted: true })
}

export async function DELETE(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { productId } = await req.json().catch(() => ({}))
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })

  await prisma.wishlistItem.deleteMany({ where: { userId: auth.userId, productId } })
  return NextResponse.json({ wishlisted: false })
}
