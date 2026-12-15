import { prisma } from '@/lib/prisma'

/** Max time we'll wait on MercadoPago before giving up and rendering the page. */
const MP_TIMEOUT_MS = 2500
/** Cap how many pending orders we check per page load. */
const MAX_CHECKS = 5

type PendingOrder = { id: string; status: string }

/**
 * Reconciles PENDING orders against MercadoPago.
 *
 * Needed because MP's Android app often never redirects back to the browser,
 * leaving a paid order stuck as PENDING. This runs opportunistically when the
 * buyer opens an account page.
 *
 * Deliberately defensive: every request is time-boxed and all of them run
 * concurrently, so a slow or unreachable MP can never hang the page render.
 * On failure we simply leave the order as-is — the webhook is the primary path.
 */
export async function verifyPendingMpOrders<T extends PendingOrder>(orders: T[]): Promise<void> {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN
  if (!token) return

  const pending = orders.filter(o => o.status === 'PENDING').slice(0, MAX_CHECKS)
  if (pending.length === 0) return

  await Promise.allSettled(
    pending.map(async (order) => {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), MP_TIMEOUT_MS)
      try {
        const res = await fetch(
          `https://api.mercadopago.com/v1/payments/search?external_reference=${order.id}&sort=date_created&criteria=desc&limit=1`,
          {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
            signal: controller.signal,
          },
        )
        if (!res.ok) return

        const data = await res.json()
        const payment = data.results?.[0]
        if (payment?.status !== 'approved') return

        // Solo si el pedido sigue Pendiente: si otro proceso ya lo movió (por ejemplo, el admin le
        // puso una etapa de envío), no se le pisa el estado.
        const moved = await prisma.order.updateMany({
          where: { id: order.id, status: 'PENDING' },
          data:  { status: 'PAID', mpStatus: 'approved', mpPaymentId: String(payment.id) },
        })
        if (moved.count === 0) return

        // Reflect the change in the already-fetched object so the current
        // render shows the updated status without a second query.
        ;(order as any).status      = 'PAID'
        ;(order as any).mpPaymentId = String(payment.id)
      } catch {
        // Timeout, network error, or unmigrated column — leave the order alone.
      } finally {
        clearTimeout(timer)
      }
    }),
  )
}
