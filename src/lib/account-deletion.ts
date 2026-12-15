import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { cancelPendingOrder } from '@/lib/order-payment'
import { checkRateLimit } from '@/lib/mobile-security'
import { accountStatus, deleteUserAccount, isAnonymized } from '@/lib/account-deletion-core'

// Eliminación de cuenta (la pide Google Play para toda app que permite crear cuentas). Lo comparten:
//   - la app:  /api/mobile/account/delete   (Bearer token)
//   - el sitio: /api/account/delete          (sesión) y la página /[lang]/delete-account
// Qué se borra, qué se anonimiza y qué se conserva: ver src/lib/account-deletion-core.js.

export interface DeletionStatus { hasPassword: boolean; ordersInProgress: number; isAdmin: boolean }
export interface DeletionResponse { status: number; body: Record<string, unknown> }

const CONFIRM_WORDS = ['ELIMINAR', 'DELETE', 'SUPPRIMER', 'ELIMINA']
const bodySchema = z.object({ confirm: z.string().max(40), password: z.string().max(200).optional() })

/** Lo que la pantalla necesita saber antes de mostrar el formulario. null si la cuenta no existe o ya fue eliminada. */
export async function getDeletionStatus(userId: string): Promise<DeletionStatus | null> {
  const s = await accountStatus(prisma, userId)
  if (!s || s.deleted) return null
  return { hasPassword: s.hasPassword, ordersInProgress: s.ordersInProgress, isAdmin: s.isAdmin }
}

// La foto de perfil vive en Cloudinary: se borra si el sitio tiene las claves (el borrado de la cuenta no depende de esto).
export async function deleteAvatar(user: { publicIds: string[] }) {
  const { CLOUDINARY_CLOUD_NAME: cloud_name, CLOUDINARY_API_KEY: api_key, CLOUDINARY_API_SECRET: api_secret } = process.env
  if (!cloud_name || !api_key || !api_secret) return
  const { v2: cloudinary } = await import('cloudinary')
  cloudinary.config({ cloud_name, api_key, api_secret })
  for (const id of user.publicIds) await cloudinary.uploader.destroy(id)
}

/**
 * Procesa el pedido de eliminar la cuenta de `userId` (ya autenticado por quien llama).
 * Pide escribir la palabra de confirmación (ELIMINAR / DELETE) y, si la cuenta tiene contraseña, la contraseña.
 * Respuestas: 200 {ok} · 400 invalid_input / invalid_confirmation · 401 unauthorized · 403 admin / invalid_password ·
 *             409 orders_in_progress · 429 too_many_attempts · 500 internal_error
 */
export async function processDeletionRequest(userId: string, body: unknown): Promise<DeletionResponse> {
  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) return { status: 400, body: { error: 'invalid_input' } }
  if (!CONFIRM_WORDS.includes(parsed.data.confirm.trim().toUpperCase())) return { status: 400, body: { error: 'invalid_confirmation' } }

  // Máximo 5 intentos cada 15 minutos por cuenta: frena que alguien con una sesión ajena pruebe contraseñas.
  if (!checkRateLimit(`delete-account:${userId}`, 5, 15 * 60 * 1000)) return { status: 429, body: { error: 'too_many_attempts' } }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, password: true, isAdmin: true } })
    if (!user || isAnonymized(user.email)) return { status: 401, body: { error: 'unauthorized' } }
    if (user.isAdmin) return { status: 403, body: { error: 'admin' } }
    if (user.password) {
      const ok = parsed.data.password ? await bcrypt.compare(parsed.data.password, user.password) : false
      if (!ok) return { status: 403, body: { error: 'invalid_password' } }
    }

    const result = await deleteUserAccount(prisma, userId, {
      // Un pedido sin pagar se cierra antes (también la sesión de Stripe) y vuelve su stock; si resulta que ya estaba pagado, bloquea.
      cancelPending: (orderId: string) => cancelPendingOrder(orderId),
      deleteAvatar,
    })
    if (result.ok) return { status: 200, body: { ok: true } }
    if (result.reason === 'orders_in_progress') return { status: 409, body: { error: 'orders_in_progress', ordersInProgress: result.ordersInProgress ?? 0 } }
    if (result.reason === 'admin') return { status: 403, body: { error: 'admin' } }
    return { status: 401, body: { error: 'unauthorized' } }
  } catch (e) {
    console.error('[account-deletion] falló:', e)
    return { status: 500, body: { error: 'internal_error' } }
  }
}
