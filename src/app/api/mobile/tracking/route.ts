import { NextRequest, NextResponse } from 'next/server'
import { parseLocale } from '@/i18n/config'
import { prisma } from '@/lib/prisma'
import { getMobileUser } from '@/lib/mobile-auth'
import { listStages } from '@/lib/delivery-stages-db'
import { stageLabelForOrder } from '@/lib/delivery-stages'
import { trackingAvailability } from '@/lib/order-tracking'

export const dynamic = 'force-dynamic'

// GET /api/mobile/tracking?lang=es|en
// Para la lista de pedidos de la app: por cada pedido del usuario, el nombre de su etapa de envío
// (la que cargó el admin en el menú Delivery) y si tiene seguimiento para mostrar.
// Archivo nuevo: no modifica /api/mobile/orders.
export async function GET(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const lang = parseLocale(new URL(req.url).searchParams.get('lang'))

  const orders = await prisma.order.findMany({
    where:   { userId: auth.userId },
    orderBy: { createdAt: 'desc' },
    select:  { id: true, status: true },
  })
  if (orders.length === 0) return NextResponse.json({ orders: [] })

  // La etapa elegida vive en una columna nueva: se lee aparte, así que si todavía falta correr
  // `prisma db push` la lista sigue funcionando (sin nombres de etapa).
  const stageRows = await prisma.order.findMany({
    where:  { id: { in: orders.map(o => o.id) } },
    select: { id: true, deliveryStageId: true },
  }).catch(() => [] as { id: string; deliveryStageId: string | null }[])
  const stageOf = new Map(stageRows.map(r => [r.id, r.deliveryStageId]))

  // Un pedido cancelado antes de las etapas solo tiene seguimiento si llegó a salir de la tienda
  const shippedCancelled = new Set<string>()
  const cancelledIds = orders.filter(o => o.status === 'CANCELLED').map(o => o.id)
  if (cancelledIds.length > 0) {
    try {
      const rows = await prisma.orderStatusEvent.findMany({
        where:  { orderId: { in: cancelledIds }, status: { in: ['SHIPPED', 'PROCESSING', 'DELIVERED'] } },
        select: { orderId: true },
      })
      rows.forEach(r => shippedCancelled.add(r.orderId))
    } catch (e) {
      console.error('[mobile/tracking] no se pudo leer el historial de los pedidos cancelados:', e)
    }
  }

  const stages = await listStages()

  return NextResponse.json({
    orders: orders.map(o => {
      const deliveryStageId = stageOf.get(o.id) ?? null
      return {
        id: o.id,
        status: o.status,
        label: stageLabelForOrder({ status: o.status, deliveryStageId }, stages, lang),
        tracking: trackingAvailability(o.status, shippedCancelled.has(o.id), deliveryStageId),
      }
    }),
  })
}
