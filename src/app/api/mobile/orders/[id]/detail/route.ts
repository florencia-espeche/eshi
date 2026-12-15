import { NextRequest, NextResponse } from 'next/server'
import { parseLocale } from '@/i18n/config'
import { prisma } from '@/lib/prisma'
import { getMobileUser } from '@/lib/mobile-auth'
import { isValidId } from '@/lib/mobile-security'
import { getStatusEvents } from '@/lib/order-events'
import { listStages } from '@/lib/delivery-stages-db'
import { stageLabelForOrder } from '@/lib/delivery-stages'
import { trackingAvailability } from '@/lib/order-tracking'

export const dynamic = 'force-dynamic'

const orderInclude = {
  items: { include: { product: { include: { images: { orderBy: { position: 'asc' as const } } } }, variant: true } },
  address: true,
}

// GET /api/mobile/orders/[id]/detail?lang=es|en
// Detalle completo de un pedido para la pantalla de detalle de la app: productos (con la foto del color
// comprado, color y talle), resumen de importes, estado, dirección de entrega y si tiene seguimiento.
// Espejo de la página de detalle del sitio. Archivo nuevo: no modifica /api/mobile/orders/[id].
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { id } = await params
  if (!isValidId(id)) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  const lang = parseLocale(new URL(req.url).searchParams.get('lang'))

  // Si faltan columnas nuevas (todavía no se corrió `prisma db push`), Prisma intenta devolver todos
  // los campos y lanza P2022: se reintenta pidiendo solo columnas que seguro existen.
  let order: any = null
  try {
    order = await prisma.order.findUnique({ where: { id }, include: orderInclude })
  } catch (e: any) {
    if (e?.code !== 'P2022') {
      console.error('[mobile/orders detail] consulta fallida:', e)
      return NextResponse.json({ error: 'server_error' }, { status: 500 })
    }
    order = await prisma.order.findUnique({
      where: { id },
      select: {
        id: true, userId: true, addressId: true, status: true,
        subtotal: true, shipping: true, total: true, createdAt: true, updatedAt: true,
        ...orderInclude,
      },
    }).catch(() => null)
  }
  if (!order || order.userId !== auth.userId) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  // La etapa de envío vive en una columna nueva: se lee aparte
  const stageRow = await prisma.order.findUnique({
    where: { id }, select: { deliveryStageId: true },
  }).catch(() => null)
  const deliveryStageId = stageRow?.deliveryStageId ?? null

  const [stages, events] = await Promise.all([listStages(), getStatusEvents(id)])
  const shippedBefore = order.status === 'CANCELLED' && events.some(e => ['SHIPPED', 'PROCESSING', 'DELIVERED'].includes(e.status))

  // Moneda e importes: se muestran en la moneda del pago. Con ARS, la cotización exacta del momento de la
  // compra se recupera de displayTotal / total (igual que hace el sitio).
  const currency = order.currency === 'ARS' ? 'ARS' : 'USD'
  const rate = (currency === 'ARS' && order.displayTotal && order.total > 0) ? order.displayTotal / order.total : 1

  const a = order.address
  return NextResponse.json({
    id: order.id,
    status: order.status,
    label: stageLabelForOrder({ status: order.status, deliveryStageId }, stages, lang),
    availability: trackingAvailability(order.status, shippedBefore, deliveryStageId),
    createdAt: order.createdAt,
    currency,
    rate,
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    items: order.items.map((it: any) => {
      const color: string | null = it.variant?.color ?? null
      const images: { url: string; color: string | null }[] = it.product?.images ?? []
      // La foto del color que se compró, o la primera del producto
      const img = (color ? images.find(im => im.color === color) : null) ?? images[0] ?? null
      return {
        id: it.id,
        name: it.product?.name ?? '',
        image: img?.url ?? null,
        color,
        size: it.variant?.size && it.variant.size !== 'ONE SIZE' ? it.variant.size : null,
        quantity: it.quantity,
        price: it.price,
      }
    }),
    address: a ? {
      firstName: a.firstName, lastName: a.lastName, line1: a.line1, line2: a.line2 ?? null,
      city: a.city, postalCode: a.postalCode, country: a.country,
    } : null,
  })
}
