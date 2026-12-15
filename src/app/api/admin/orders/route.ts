import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { recordStatusEvent } from '@/lib/order-events'
import { setOrderStage, StageError } from '@/lib/delivery-stages-db'

export async function GET() {
  const guard = await requireAdminApi()
  if (guard) return guard

  const orders = await prisma.order.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      user:    { select: { name: true, email: true } },
      address: { select: { firstName: true, lastName: true, city: true, country: true } },
      items:   { include: { product: { select: { name: true } } } },
    },
  })

  // Stats per status
  const stats = await prisma.order.groupBy({
    by:     ['status'],
    _count: { _all: true },
    _sum:   { total: true },
  })

  return NextResponse.json({ orders, stats })
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard

  const { id, status, stageId } = await req.json()
  if (!id || (!status && !stageId)) return NextResponse.json({ error: 'id y status (o stageId) requeridos' }, { status: 400 })

  // Cambio de etapa del seguimiento de envío (menú Delivery del admin): guarda la etapa, pone el
  // estado del pedido que corresponde a su tipo y anota fecha y hora en el historial.
  if (stageId) {
    try {
      return NextResponse.json(await setOrderStage(id, stageId))
    } catch (e: any) {
      if (e instanceof StageError) return NextResponse.json({ error: e.message }, { status: e.code === 'INVALID' ? 400 : 404 })
      throw e
    }
  }

  const valid = ['PENDING','PAID','PROCESSING','SHIPPED','DELIVERED','CANCELLED','REFUNDED']
  if (!valid.includes(status)) return NextResponse.json({ error: 'status invalido' }, { status: 400 })

  // Pendiente de pago y Cancelado (antes del envío) no pertenecen a ninguna etapa: se la saca.
  const clearStage = status === 'PENDING' || status === 'CANCELLED'

  const order = await prisma.order.update({
    where:  { id },
    data:   { status, ...(clearStage ? { deliveryStageId: null } : {}) },
    select: {
      id: true, status: true, deliveryStageId: true, subtotal: true, shipping: true, total: true,
      mpPaymentId: true, mpStatus: true, createdAt: true, updatedAt: true,
      user: { select: { name: true, email: true } },
    },
  }).catch(async (e: any) => {
    if (e?.code !== 'P2022') throw e
    // Even the minimal select above referenced a column that doesn't exist —
    // extremely unlikely, but fall back to the bare minimum.
    return prisma.order.update({
      where:  { id },
      data:   { status },
      select: { id: true, status: true },
    })
  })

  // Anota fecha y hora del cambio: es lo que muestra el seguimiento de envío.
  await recordStatusEvent(id, status)

  return NextResponse.json(order)
}
