import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getMobileUser } from '@/lib/mobile-auth'
import { isValidId } from '@/lib/mobile-security'

// GET /api/mobile/orders/[id]
// La confirmación real de pago (marcar PAID) ya ocurre server-side cuando el
// WebView navega a la página web de success/failure/pending del sitio (esa
// página ya tiene toda la lógica de verificar con MP/Stripe) — este endpoint
// solo lee el estado ya actualizado para mostrarlo nativo en la app.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getMobileUser(req)
  if (!auth) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const { id } = await params
  if (!isValidId(id)) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: { include: { product: { include: { images: { take: 1 } } } } },
    },
  })

  if (!order || order.userId !== auth.userId) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }

  return NextResponse.json({
    id: order.id,
    status: order.status,
    total: order.total,
    displayTotal: (order as any).displayTotal ?? order.total,
    currency: (order as any).currency ?? 'USD',
    createdAt: order.createdAt,
    items: order.items.map((it: any) => ({
      id: it.id,
      name: it.product?.name ?? '',
      image: it.product?.images?.[0]?.url ?? null,
      quantity: it.quantity,
      price: it.price,
    })),
  })
}
