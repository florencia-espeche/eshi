import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getMobileUser } from '@/lib/mobile-auth'
import { localizeProduct } from '@/lib/i18n-db'
import { parseLocale, type Locale } from '@/i18n/config'

// GET /api/wishlist del sitio solo devuelve IDs (para marcar el corazón en
// las grillas) — acá devolvemos los productos completos, porque esta
// pantalla en mobile ES el listado (necesita foto/nombre/precio directo).
export async function GET(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const lang = parseLocale(searchParams.get('lang'))

  const items = await prisma.wishlistItem.findMany({
    where: { userId: auth.userId },
    orderBy: { id: 'desc' },
    include: {
      product: { include: { images: { orderBy: { position: 'asc' } } } },
    },
  })

  return NextResponse.json(
    items
      .filter(i => i.product)
      .map(i => {
        // Primera imagen del color guardado (si hay); si no, la primera del producto
        const c = (i.color ?? '').trim().toLowerCase()
        const sameColor = c ? i.product.images.filter((im: any) => !im.videoUrl && (im.color ?? '').trim().toLowerCase() === c) : []
        const pool = sameColor.length ? sameColor : i.product.images.filter((im: any) => !im.videoUrl)
        const first = pool[0] ?? i.product.images[0]
        return {
          ...localizeProduct(i.product, lang),
          images: first ? [first] : [],
          color: i.color ?? null,
        }
      })
  )
}

// POST /api/mobile/wishlist { productId } — alterna adentro/afuera, igual
// que /api/wishlist del sitio.
export async function POST(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { productId, color, updateColor } = await req.json().catch(() => ({} as any))
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })
  const colorValue = typeof color === 'string' && color.trim() ? color.trim() : null

  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_productId: { userId: auth.userId, productId } },
  })

  if (existing) {
    if (updateColor && colorValue && existing.color !== colorValue) {
      await prisma.wishlistItem.update({ where: { id: existing.id }, data: { color: colorValue } })
      return NextResponse.json({ wishlisted: true, color: colorValue })
    }
    await prisma.wishlistItem.delete({ where: { id: existing.id } })
    return NextResponse.json({ wishlisted: false })
  }
  await prisma.wishlistItem.create({ data: { userId: auth.userId, productId, color: colorValue } })
  return NextResponse.json({ wishlisted: true, color: colorValue })
}

export async function DELETE(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { productId } = await req.json().catch(() => ({}))
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })

  await prisma.wishlistItem.deleteMany({ where: { userId: auth.userId, productId } })
  return NextResponse.json({ wishlisted: false })
}
