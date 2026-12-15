import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getMobileUser } from '@/lib/mobile-auth'
import { isValidId } from '@/lib/mobile-security'
import { cancelPendingOrder } from '@/lib/order-payment'

// POST /api/mobile/orders/[id]/cancel
// Se llama cuando el usuario cierra la pantalla de pago sin terminar, o
// cuando el WebView detecta que MP/Stripe redirigió a /checkout/failure.
// Solo actúa sobre órdenes PENDING (nunca toca una ya pagada) — restituye
// el stock reservado y marca la orden como CANCELLED, para que no quede
// "restando" stock sin que la compra se haya concretado. Si el pago era con
// Stripe, también cierra su sesión de pago para que ya no se pueda pagar; y si
// resulta que ya estaba pagada, la pasa a Pagado en vez de cancelarla.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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
    select: { id: true, userId: true, status: true },
  })

  if (!order || order.userId !== auth.userId) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }

  if (order.status !== 'PENDING') {
    // Ya se pagó, ya se canceló, o cambió de estado por otra vía (webhook) —
    // no hay nada que restituir, devolvemos el estado actual tal cual.
    return NextResponse.json({ id: order.id, status: order.status })
  }

  await cancelPendingOrder(order.id)

  // El estado final puede ser CANCELLED, o PAID si el pago ya estaba hecho
  const fresh = await prisma.order.findUnique({ where: { id: order.id }, select: { status: true } })
  return NextResponse.json({ id: order.id, status: fresh?.status ?? order.status })
}
