import { prisma } from '@/lib/prisma'
import { getStripeClient } from '@/lib/stripe'
import { sendPaidButCancelledAlert } from '@/lib/order-alerts'

// Qué pasa con un pedido cuando se aprueba su pago, y cómo se cancela uno que quedó sin pagar.
//
// El problema que resuelve: un pedido sin pagar por más de 10 minutos se cancela solo y se devuelve su
// stock. Si el comprador igual termina pagando después, antes el pedido pasaba a Pagado SIN volver a
// descontar el stock (la unidad quedaba libre para venderse otra vez), y con Stripe ni siquiera pasaba
// a Pagado (el comprador pagaba y se quedaba sin pedido).

export type PaymentOutcome =
  | 'paid'          // el pedido estaba pendiente y pasó a Pagado
  | 'reactivated'   // estaba cancelado por vencimiento: se volvió a reservar el stock y pasó a Pagado
  | 'no_stock'      // estaba cancelado y ya no hay stock: sigue cancelado, con el pago registrado y aviso al admin
  | 'unchanged'     // ya estaba pagado o avanzado, o no corresponde tocarlo

export interface ApprovedPayment {
  paymentId: string
  provider:  'mercadopago' | 'stripe'
}

class NoStock extends Error {}
class Skip extends Error {}

const hasStageOf = async (orderId: string): Promise<boolean> => {
  // La etapa de envío vive en una columna nueva: si todavía no existe, se la trata como "sin etapa".
  const row = await prisma.order.findUnique({ where: { id: orderId }, select: { deliveryStageId: true } }).catch(() => null)
  return !!row?.deliveryStageId
}

/**
 * Registra un pago aprobado. Es el único lugar que decide qué hacer, y lo usan el webhook de Mercado Pago,
 * el de Stripe y la pantalla de éxito, así que todos se comportan igual.
 */
export async function applyApprovedPayment(orderId: string, pay: ApprovedPayment): Promise<PaymentOutcome> {
  const paidData = { status: 'PAID' as const, mpStatus: 'approved', mpPaymentId: pay.paymentId }

  for (let attempt = 0; attempt < 2; attempt++) {
    const order = await prisma.order.findUnique({ where: { id: orderId }, select: { id: true, status: true } })
    if (!order) return 'unchanged'

    if (order.status === 'PENDING') {
      const r = await prisma.order.updateMany({ where: { id: orderId, status: 'PENDING' }, data: paidData })
      if (r.count > 0) return 'paid'
      continue                                   // otro proceso lo movió justo ahora: se vuelve a mirar
    }

    // Cancelado por vencimiento (sin etapa de envío): se intenta reactivar volviendo a reservar el stock
    if (order.status === 'CANCELLED' && !(await hasStageOf(orderId))) {
      const items = await prisma.orderItem.findMany({ where: { orderId }, select: { variantId: true, quantity: true } })
      try {
        await prisma.$transaction(async (tx) => {
          // Se "reclama" el pedido primero: si otro proceso (webhook y pantalla de éxito a la vez) ya lo
          // reactivó, count da 0 y no se descuenta el stock dos veces.
          const claimed = await tx.order.updateMany({ where: { id: orderId, status: 'CANCELLED' }, data: paidData })
          if (claimed.count === 0) throw new Skip()
          for (const it of items) {
            if (!it.variantId) continue
            const r = await tx.productVariant.updateMany({
              where: { id: it.variantId, stock: { gte: it.quantity } },
              data:  { stock: { decrement: it.quantity } },
            })
            if (r.count === 0) throw new NoStock()          // revierte todo: no queda nada a medias
          }
        })
        return 'reactivated'
      } catch (e) {
        if (e instanceof Skip) continue
        if (!(e instanceof NoStock)) throw e
      }

      // Sin stock: sigue cancelado, pero se deja registrado que el pago está aprobado (así la pantalla le
      // avisa al comprador que se le va a reembolsar). El aviso al admin sale UNA sola vez: solo quien
      // logra marcarlo por primera vez avisa.
      const first = await prisma.order.updateMany({
        where: { id: orderId, status: 'CANCELLED', OR: [{ mpStatus: null }, { mpStatus: { not: 'approved' } }] },
        data:  { mpStatus: 'approved', mpPaymentId: pay.paymentId },
      })
      if (first.count > 0) await notifyNoStock(orderId, pay)
      return 'no_stock'
    }

    return 'unchanged'
  }
  return 'unchanged'
}

async function notifyNoStock(orderId: string, pay: ApprovedPayment): Promise<void> {
  try {
    const o = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true, total: true,
        user: { select: { email: true, name: true } },
        items: { select: { quantity: true, product: { select: { name: true } }, variant: { select: { size: true, color: true, stock: true } } } },
      },
    })
    if (!o) return
    // currency y displayTotal viven en columnas que pueden no existir todavía: se leen aparte
    const extra = await prisma.order.findUnique({ where: { id: orderId }, select: { currency: true, displayTotal: true } }).catch(() => null)
    const currency = extra?.currency === 'ARS' ? 'ARS' : 'USD'
    await sendPaidButCancelledAlert({
      orderId, paymentId: pay.paymentId, provider: pay.provider,
      buyerEmail: o.user?.email, buyerName: o.user?.name,
      total: o.total, currency,
      arsRate: currency === 'ARS' && extra?.displayTotal && o.total > 0 ? extra.displayTotal / o.total : undefined,
      items: o.items.map(i => ({
        name: i.product?.name ?? '',
        detail: [i.variant?.size && i.variant.size !== 'ONE SIZE' ? i.variant.size : null, i.variant?.color].filter(Boolean).join(', ') || undefined,
        quantity: i.quantity,
        available: i.variant ? Math.max(0, i.variant.stock) : null,
      })),
    })
  } catch (e) {
    console.error('[order-payment] no se pudo preparar el aviso de reembolso del pedido', orderId, e)
  }
}

// ─── Cancelar un pedido que quedó sin pagar ──────────────────────────────────

type SessionState = { state: 'expired' } | { state: 'paid'; paymentId: string } | { state: 'unknown' }

/**
 * Cierra la sesión de pago de Stripe para que ya no se pueda pagar. Si en realidad ya estaba pagada,
 * lo informa (el pedido no se cancela: pasa a Pagado).
 */
export async function closeStripeSession(sessionId: string): Promise<SessionState> {
  try {
    const stripe = getStripeClient()
    try {
      await stripe.checkout.sessions.expire(sessionId)
      return { state: 'expired' }
    } catch {
      // Stripe no deja cerrar una sesión que ya no está abierta: se mira por qué
      const s = await stripe.checkout.sessions.retrieve(sessionId)
      if (s.payment_status === 'paid') return { state: 'paid', paymentId: typeof s.payment_intent === 'string' ? s.payment_intent : s.id }
      return { state: s.status === 'open' ? 'unknown' : 'expired' }
    }
  } catch (e) {
    console.error('[order-payment] no se pudo cerrar la sesión de Stripe', sessionId, e)
    return { state: 'unknown' }
  }
}

/**
 * Cancela un pedido PENDING y devuelve su stock. Lo usan la limpieza de pedidos vencidos, la liberación
 * de los pedidos propios al empezar otra compra y el botón de cancelar de la app.
 *  - Con Stripe, primero se cierra su sesión de pago; si ya estaba pagada, el pedido pasa a Pagado.
 *  - Con Mercado Pago no se puede cerrar el pago: si se aprueba después, applyApprovedPayment lo resuelve.
 */
export async function cancelPendingOrder(orderId: string): Promise<'cancelled' | 'paid' | 'unchanged'> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, status: true, mpPaymentId: true, items: { select: { variantId: true, quantity: true } } },
  })
  if (!order || order.status !== 'PENDING') return 'unchanged'

  if (order.mpPaymentId?.startsWith('cs_')) {
    const closed = await closeStripeSession(order.mpPaymentId)
    if (closed.state === 'paid') {
      const o = await applyApprovedPayment(orderId, { paymentId: closed.paymentId, provider: 'stripe' })
      return o === 'unchanged' ? 'unchanged' : 'paid'
    }
  }

  let claimed = false
  await prisma.$transaction(async (tx) => {
    // El pedido se "reclama" de forma atómica: solo afecta una fila si TODAVÍA sigue PENDING. Si otro proceso
    // ya lo canceló, count da 0 y no se restituye el stock dos veces.
    const r = await tx.order.updateMany({ where: { id: order.id, status: 'PENDING' }, data: { status: 'CANCELLED' } })
    if (r.count === 0) return
    claimed = true
    for (const it of order.items) {
      if (!it.variantId) continue
      await tx.productVariant.update({ where: { id: it.variantId }, data: { stock: { increment: it.quantity } } })
    }
  })
  return claimed ? 'cancelled' : 'unchanged'
}

/**
 * Para un pedido cancelado por vencimiento: ¿se pagó igual? Se le pregunta al proveedor (con tiempo límite)
 * y, si el pago está aprobado, se registra. Sirve para la pantalla de resultado de la app, que no puede
 * esperar a que llegue el aviso (webhook).
 */
export async function reconcileCancelledOrder(orderId: string): Promise<PaymentOutcome | null> {
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { id: true, status: true, mpStatus: true, mpPaymentId: true } })
  if (!order || order.status !== 'CANCELLED' || order.mpStatus === 'approved') return null
  if (await hasStageOf(orderId)) return null

  try {
    if (order.mpPaymentId?.startsWith('cs_')) {
      const s = await getStripeClient().checkout.sessions.retrieve(order.mpPaymentId)
      if (s.payment_status === 'paid' && s.metadata?.orderId === orderId) {
        return await applyApprovedPayment(orderId, { paymentId: typeof s.payment_intent === 'string' ? s.payment_intent : s.id, provider: 'stripe' })
      }
      return null
    }
    const token = process.env.MERCADOPAGO_ACCESS_TOKEN
    if (!token) return null
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 2500)
    try {
      const res = await fetch(
        `https://api.mercadopago.com/v1/payments/search?external_reference=${encodeURIComponent(orderId)}&sort=date_created&criteria=desc&limit=1`,
        { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store', signal: controller.signal },
      )
      if (!res.ok) return null
      const payment = (await res.json()).results?.[0]
      if (payment?.status !== 'approved') return null
      return await applyApprovedPayment(orderId, { paymentId: String(payment.id), provider: 'mercadopago' })
    } finally {
      clearTimeout(timer)
    }
  } catch {
    return null    // tiempo agotado o sin red: se deja como está
  }
}

// ─── Limpieza de pedidos vencidos ────────────────────────────────────────────

/** Minutos que un pedido puede quedar sin pagar antes de cancelarse y devolver su stock. */
export const STALE_ORDER_MINUTES = 10
/** Tope por corrida: cada pedido de Stripe implica una llamada a Stripe, y la función tiene tiempo limitado. */
const STALE_BATCH = 50

/**
 * Cancela los pedidos que llevan más de STALE_ORDER_MINUTES sin pagarse, de cualquier usuario, y devuelve su
 * stock (con Stripe, antes cierra la sesión de pago; si ya estaba pagada, el pedido pasa a Pagado).
 * Se llama desde el reloj (/api/cron/expire-pending-orders) y al empezar una compra, web o app.
 * Procesa los más viejos primero; si quedaron más de STALE_BATCH, el resto se hace en la próxima corrida.
 */
export async function expireStalePendingOrders(): Promise<{ checked: number; cancelled: number; paid: number; failed: number }> {
  const cutoff = new Date(Date.now() - STALE_ORDER_MINUTES * 60 * 1000)
  const stale = await prisma.order.findMany({
    where:   { status: 'PENDING', createdAt: { lt: cutoff } },
    orderBy: { createdAt: 'asc' },
    take:    STALE_BATCH,
    select:  { id: true },
  })
  const result = { checked: stale.length, cancelled: 0, paid: 0, failed: 0 }
  for (const o of stale) {
    try {
      const r = await cancelPendingOrder(o.id)
      if (r === 'cancelled') result.cancelled++
      else if (r === 'paid') result.paid++
    } catch (e) {
      result.failed++
      console.error('[order-payment] no se pudo vencer el pedido', o.id, e)
    }
  }
  return result
}
