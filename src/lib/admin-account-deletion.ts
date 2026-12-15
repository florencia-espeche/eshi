import { prisma } from '@/lib/prisma'
import { cancelPendingOrder } from '@/lib/order-payment'
import { deleteAvatar } from '@/lib/account-deletion'
import { deleteUserAccount, isAnonymized } from '@/lib/account-deletion-core'
import type { DeletionSummary } from '@/lib/account-deletion-core'

// Eliminación de una cuenta POR QUIEN ADMINISTRA el sitio (panel Admin > Usuarios). A diferencia de la que hace la propia persona, NO pide
// su contraseña: sirve para pedidos que llegan por contacto, cuentas de prueba o personas que no pueden entrar. Qué se borra, qué se
// anonimiza y qué se conserva: ver src/lib/account-deletion-core.js. Las cuentas de administración nunca se eliminan por esta vía.

export interface AdminDeletionPreview {
  user: { id: string; name: string | null; email: string; createdAt: Date; isAdmin: boolean }
  canDelete: boolean
  reason?: 'admin' | 'already_deleted'
  summary?: DeletionSummary
  ordersInProgress: number   // pagados sin entregar (PAID, PROCESSING, SHIPPED): piden «eliminar igual»
  ordersPending: number      // sin pagar: se cancelan solos al eliminar (vuelve el stock)
}
export interface AdminDeletionResponse { status: number; body: Record<string, unknown> }

/** Lo que muestra la ventana antes de eliminar. null si la cuenta no existe. No cambia nada. */
export async function adminDeletionPreview(userId: string): Promise<AdminDeletionPreview | null> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, createdAt: true, isAdmin: true } })
  if (!user) return null
  if (user.isAdmin) return { user, canDelete: false, reason: 'admin', ordersInProgress: 0, ordersPending: 0 }
  if (isAnonymized(user.email)) return { user, canDelete: false, reason: 'already_deleted', ordersInProgress: 0, ordersPending: 0 }

  // Con force y un cancelPending que no hace nada: calcula el plan completo sin cancelar ni borrar nada.
  const plan = await deleteUserAccount(prisma, userId, { dryRun: true, force: true, cancelPending: async () => undefined })
  if (!plan.ok || !plan.summary) return null
  const by = plan.summary.orders.byStatus
  return {
    user,
    canDelete: true,
    summary: plan.summary,
    ordersInProgress: (by.PAID ?? 0) + (by.PROCESSING ?? 0) + (by.SHIPPED ?? 0),
    ordersPending: by.PENDING ?? 0,
  }
}

/** Elimina la cuenta. Sin `force`, un pedido pagado sin entregar la bloquea (409); con `force` se elimina igual. */
export async function adminDeleteUser(userId: string, force: boolean): Promise<AdminDeletionResponse> {
  try {
    const r = await deleteUserAccount(prisma, userId, {
      force,
      cancelPending: (orderId: string) => cancelPendingOrder(orderId),
      deleteAvatar,
    })
    if (r.ok) return { status: 200, body: { ok: true, ...(r.alreadyDeleted ? { alreadyDeleted: true } : {}) } }
    if (r.reason === 'not_found') return { status: 404, body: { error: 'not_found' } }
    if (r.reason === 'admin') return { status: 403, body: { error: 'admin' } }
    return { status: 409, body: { error: 'orders_in_progress', ordersInProgress: r.ordersInProgress ?? 0 } }
  } catch (e) {
    console.error('[admin-account-deletion] falló:', e)
    return { status: 500, body: { error: 'internal_error' } }
  }
}
