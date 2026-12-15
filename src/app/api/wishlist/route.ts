import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

// POST /api/wishlist - agrega o quita un producto de la lista de deseos
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { productId, color, updateColor } = await req.json().catch(() => ({} as any))
  if (!productId) {
    return NextResponse.json({ error: 'productId required' }, { status: 400 })
  }
  const colorValue = typeof color === 'string' && color.trim() ? color.trim() : null

  try {
    const existing = await prisma.wishlistItem.findUnique({
      where: { userId_productId: { userId: session.user.id, productId } },
    })
    if (existing) {
      // Ya está en la lista con otro color: se actualiza el color en lugar de quitarlo.
      if (updateColor && colorValue && existing.color !== colorValue) {
        await prisma.wishlistItem.update({ where: { id: existing.id }, data: { color: colorValue } })
        return NextResponse.json({ wishlisted: true, color: colorValue })
      }
      await prisma.wishlistItem.delete({ where: { id: existing.id } })
      return NextResponse.json({ wishlisted: false })
    }
    await prisma.wishlistItem.create({ data: { userId: session.user.id, productId, color: colorValue } })
    return NextResponse.json({ wishlisted: true, color: colorValue })
  } catch (e: any) {
    console.error('[wishlist] POST error:', e?.code, e?.message)
    // P2003 = clave foranea: el usuario de la sesion no existe en esta base de datos
    const msg = e?.code === 'P2003' ? 'El usuario de tu sesion no existe en esta base de datos' : (e?.message ?? 'Error')
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}

// DELETE /api/wishlist - quita un producto de la lista de deseos
export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { productId } = await req.json().catch(() => ({} as any))
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })

  try {
    await prisma.wishlistItem.deleteMany({ where: { userId: session.user.id, productId } })
    return NextResponse.json({ wishlisted: false })
  } catch (e: any) {
    console.error('[wishlist] DELETE error:', e?.code, e?.message)
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 })
  }
}

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ ids: [] })
  }

  const items = await prisma.wishlistItem.findMany({
    where: { userId: session.user.id },
    select: { productId: true },
  })

  return NextResponse.json({ ids: items.map(i => i.productId) })
}
