import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getPayment } from '@/lib/mercadopago'
import { sendOrderConfirmation } from '@/lib/order-email'
import { nextStatusFromMp, shouldStoreMpStatus } from '@/lib/payment-transitions'
import { applyApprovedPayment } from '@/lib/order-payment'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { type, data } = body

    if (type === 'payment' && data?.id) {
      const payment = await getPayment(data.id)
      const orderId = payment.external_reference
      if (!orderId) return NextResponse.json({ ok: true })

      const status = payment.status // approved | pending | in_process | rejected | cancelled | refunded ...

      // Se mira cómo está el pedido ANTES de cambiar nada: Mercado Pago manda varios avisos por un
      // mismo pago, a veces repetidos o fuera de orden, y no pueden devolver un pedido Enviado o
      // Entregado a Pagado, ni cancelar uno que está en revisión.
      const current = await prisma.order.findUnique({
        where:  { id: orderId },
        select: { id: true, status: true, mpStatus: true },
      })
      if (!current) {
        console.warn('[MP webhook] pedido inexistente:', orderId)
        return NextResponse.json({ ok: true })
      }
      // La etapa de envío vive en una columna nueva: si todavía no existe, se la trata como "sin etapa".
      const stageRow = await prisma.order.findUnique({
        where: { id: orderId }, select: { deliveryStageId: true },
      }).catch(() => null)

      const hasStage = !!stageRow?.deliveryStageId

      // Pago aprobado de un pedido pendiente o cancelado por vencimiento: lo resuelve applyApprovedPayment.
      // Si el pedido se había cancelado solo (el comprador tardó más de 10 minutos), vuelve a reservar el stock;
      // si ya no hay, el pedido queda cancelado con el pago registrado y se le avisa al admin para reembolsar.
      const resolvesPayment = status === 'approved'
        && (current.status === 'PENDING' || (current.status === 'CANCELLED' && !hasStage))
      if (resolvesPayment) {
        const outcome = await applyApprovedPayment(orderId, { paymentId: String(data.id), provider: 'mercadopago' })
        if (outcome === 'no_stock') console.warn('[MP webhook] pago aprobado en un pedido cancelado sin stock, se avisó al admin para reembolsar:', orderId)
      } else {
        const next = nextStatusFromMp({ status: current.status, hasStage }, status)
        const update: Record<string, unknown> = {}
        if (shouldStoreMpStatus(current.mpStatus, status)) {
          update.mpStatus = status
          update.mpPaymentId = String(data.id)
        }
        if (next) update.status = next

        if (Object.keys(update).length > 0) {
          // Solo se cambia si el pedido sigue en el estado que leímos (si otro proceso lo movió en el medio, no se pisa).
          const r = await prisma.order.updateMany({ where: { id: orderId, status: current.status }, data: update })
          if (r.count === 0) console.warn('[MP webhook] el pedido cambió mientras se procesaba el aviso, no se pisa:', orderId)
        }
      }

      // Pedido actualizado, para el mail. Si faltan columnas nuevas (todavía no se corrió
      // `npx prisma db push`), Prisma intenta devolver todos los campos y lanza P2022:
      // se reintenta pidiendo solo columnas que seguro existen.
      let order: any
      try {
        order = await prisma.order.findUnique({
          where:   { id: orderId },
          include: { user: true, items: { include: { product: true } } },
        })
      } catch (e: any) {
        if (e?.code !== 'P2022') throw e
        order = await prisma.order.findUnique({
          where:  { id: orderId },
          select: {
            id: true, status: true, subtotal: true, shipping: true, total: true,
            user:  { select: { email: true, name: true } },
            items: { include: { product: { select: { name: true } } } },
          },
        })
      }

      // Mail de confirmación una sola vez por pedido (emailSentAt), y solo si el pedido está pagado.
      if (order && status === 'approved' && order.status !== 'PENDING' && order.status !== 'CANCELLED'
          && order.user?.email && !order.emailSentAt) {
        let shouldSend = false
        try {
          const claimed = await prisma.order.updateMany({
            where: { id: order.id, emailSentAt: null },
            data:  { emailSentAt: new Date() },
          })
          shouldSend = claimed.count > 0
        } catch (e: any) {
          if (e?.code === 'P2022') {
            console.warn('[MP webhook] emailSentAt column missing — sending without dedup guard. Run `npx prisma db push`.')
            shouldSend = true
          } else {
            console.error('[MP webhook] claim failed:', e)
          }
        }

        if (shouldSend) {
          // currency may be undefined if the column isn't migrated yet —
          // fall back to inferring from displayTotal presence.
          const orderCurrency = order.currency === 'ARS' ? 'ARS' : 'USD'
          const lockedArsRate = (order.displayTotal && order.total > 0)
            ? order.displayTotal / order.total
            : undefined

          sendOrderConfirmation({
            orderId:    order.id,
            buyerEmail: order.user.email,
            buyerName:  order.user.name ?? undefined,
            // Order has no stored locale column, so we approximate from the
            // settlement currency. MercadoPago buyers are ARS/es in practice.
            lang:       orderCurrency === 'ARS' ? 'es' : 'en',
            currency:   orderCurrency,
            arsRate:    lockedArsRate,
            subtotal:   order.subtotal,
            shipping:   order.shipping,
            total:      order.total,
            items: order.items.map((i: any) => ({
              name:     i.product.name,
              quantity: i.quantity,
              price:    i.price,
            })),
          }).catch(console.error)
        }
      }
    }
  } catch (err) {
    console.error('[MP webhook]', err)
  }

  return NextResponse.json({ ok: true })
}
