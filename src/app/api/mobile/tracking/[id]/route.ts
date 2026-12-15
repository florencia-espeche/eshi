import { NextRequest, NextResponse } from 'next/server'
import { parseLocale } from '@/i18n/config'
import { prisma } from '@/lib/prisma'
import { getMobileUser } from '@/lib/mobile-auth'
import { isValidId } from '@/lib/mobile-security'
import { getStatusEvents } from '@/lib/order-events'
import { listStages, getOrderStageEvents } from '@/lib/delivery-stages-db'
import { stageLabelForOrder } from '@/lib/delivery-stages'
import { buildTracking, trackingAvailability } from '@/lib/order-tracking'
import { verifyPendingMpOrders } from '@/lib/verify-mp-orders'
import { reconcileCancelledOrder } from '@/lib/order-payment'

export const dynamic = 'force-dynamic'

// GET /api/mobile/tracking/[id]?lang=es|en
// Estado actual del pedido y su recorrido de envío, con las etapas que cargó el admin.
// Lo usan dos pantallas de la app:
//   - el seguimiento (camioncito)
//   - el resultado de la compra, que lo consulta cada pocos segundos hasta que el pago se confirma
// Mientras el pedido siga Pendiente, se le pregunta a Mercado Pago (con tiempo límite), igual que
// hacen las páginas de la cuenta del sitio: así, si el aviso del pago tarda, igual se confirma.
// Archivo nuevo: no modifica /api/mobile/orders/[id].
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { id } = await params
  if (!isValidId(id)) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  const lang = parseLocale(new URL(req.url).searchParams.get('lang'))

  const order = await prisma.order.findUnique({
    where:  { id },
    select: { id: true, userId: true, status: true, createdAt: true, updatedAt: true },
  })
  if (!order || order.userId !== auth.userId) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  // Pedido pendiente: se comprueba el pago con Mercado Pago. Si está aprobado, pasa a Pagado.
  const live = { id: order.id, status: order.status as string }
  await verifyPendingMpOrders([live])
  // Pedido cancelado por vencimiento: si en realidad se pagó, se registra (o se avisa para reembolsar)
  if (live.status === 'CANCELLED') await reconcileCancelledOrder(id)
  const fresh = await prisma.order.findUnique({ where: { id }, select: { status: true, mpStatus: true } })
  const status = fresh?.status ?? live.status
  const paymentReceived = fresh?.mpStatus === 'approved'

  const stageRow = await prisma.order.findUnique({
    where: { id }, select: { deliveryStageId: true },
  }).catch(() => null)
  const deliveryStageId = stageRow?.deliveryStageId ?? null

  const [events, stages, stageEvents] = await Promise.all([
    getStatusEvents(id),
    listStages(),
    getOrderStageEvents(id),
  ])

  const shippedBefore = status === 'CANCELLED' && events.some(e => ['SHIPPED', 'PROCESSING', 'DELIVERED'].includes(e.status))
  const tracking = buildTracking({
    status,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    events,
    stages,
    currentStageId: deliveryStageId,
    stageEvents,
    lang,
  })

  return NextResponse.json({
    id: order.id,
    status,
    label: stageLabelForOrder({ status, deliveryStageId }, stages, lang),
    availability: trackingAvailability(status, shippedBefore, deliveryStageId),
    // true si el pago está aprobado (aunque el pedido figure cancelado: caso de reembolso pendiente)
    paymentReceived,
    tracking,
  })
}
