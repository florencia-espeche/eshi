'use strict'
// Núcleo del borrado de cuenta. No depende de nada del proyecto: recibe el cliente de Prisma como parámetro, así lo usan
// igual el sitio (src/lib/account-deletion.ts), la app (vía las rutas /api/mobile) y el script de consola
// (prisma/eliminar-cuenta-usuario.js).
//
// Qué hace "eliminar la cuenta":
//  - SE BORRAN: reseñas, favoritos, sesiones, cuentas vinculadas (Google), direcciones que no están en ningún pedido, tokens de
//    recuperación de contraseña, suscripción al newsletter y mensajes de contacto hechos con el mismo correo.
//  - SE ANONIMIZAN: el usuario (sin nombre, teléfono, foto ni contraseña, y con un correo falso único) y las direcciones que
//    figuran en pedidos ya hechos (nombre, calle, ciudad y código postal pasan a «Eliminado»; solo queda el país).
//  - SE CONSERVAN, sin ningún dato que identifique a la persona: los pedidos (importes, productos, fechas y estado), por motivos
//    contables y legales. Por eso la fila del usuario no se borra: el pedido necesita seguir apuntando a un usuario.
//  - NO SE ELIMINA si hay un pedido pagado sin entregar (PAID, PROCESSING, SHIPPED): hace falta la dirección para enviarlo.
//    Los pedidos sin pagar (PENDING) se cancelan solos (vuelve el stock) si el que llama pasa `cancelPending`.
//    Excepción: con opts.force (lo usa el panel de administración cuando decide eliminar igual) se elimina de todos modos, y la
//    dirección de esos pedidos también se anonimiza.
//  - Las cuentas de administrador no se eliminan por acá.

const DELETED_DOMAIN = '@deleted.invalid'
const IN_PROGRESS = ['PAID', 'PROCESSING', 'SHIPPED']
const REMOVED = 'Eliminado'

function anonymizedEmail(userId) { return `deleted-${userId}${DELETED_DOMAIN}` }
function isAnonymized(email) { return typeof email === 'string' && email.endsWith(DELETED_DOMAIN) }

/** Identificadores públicos de la foto de perfil en Cloudinary (el nombre fijo por usuario y, si la dirección lo muestra, el de la URL). */
function avatarPublicIds(user) {
  const ids = [`dior-clone/avatars/${user.id}`]
  const m = typeof user.image === 'string' ? user.image.match(/(dior-clone\/avatars\/[A-Za-z0-9_-]+)/) : null
  if (m && !ids.includes(m[1])) ids.push(m[1])
  return ids
}

async function countInProgress(prisma, userId, includePending) {
  return prisma.order.count({ where: { userId, status: { in: includePending ? [...IN_PROGRESS, 'PENDING'] : IN_PROGRESS } } })
}

/** Estado para mostrarle a la persona antes de eliminar: ¿tiene contraseña?, ¿pedidos pagados sin entregar?, ¿es administradora? */
async function accountStatus(prisma, userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, password: true, isAdmin: true } })
  if (!user) return null
  return {
    hasPassword: !!user.password,
    isAdmin: !!user.isAdmin,
    ordersInProgress: await countInProgress(prisma, userId, false),
    deleted: isAnonymized(user.email),
  }
}

/** Qué se borraría y qué se anonimizaría, sin tocar nada. */
async function planDeletion(prisma, user) {
  const userId = user.id
  const email = user.email
  const insensitive = { equals: email, mode: 'insensitive' }
  const orderRows = await prisma.order.findMany({ where: { userId }, select: { id: true, status: true, addressId: true } })
  const keepIds = [...new Set(orderRows.map(o => o.addressId).filter(Boolean))]
  const addresses = await prisma.address.findMany({ where: { userId }, select: { id: true } })
  const byStatus = {}
  for (const o of orderRows) byStatus[o.status] = (byStatus[o.status] || 0) + 1
  return {
    keepIds,
    summary: {
      reviews: await prisma.review.count({ where: { userId } }),
      wishlist: await prisma.wishlistItem.count({ where: { userId } }),
      sessions: await prisma.session.count({ where: { userId } }),
      linkedAccounts: await prisma.account.count({ where: { userId } }),
      addressesDeleted: addresses.filter(a => !keepIds.includes(a.id)).length,
      addressesAnonymized: addresses.filter(a => keepIds.includes(a.id)).length,
      resetTokens: await prisma.passwordResetToken.count({ where: { email: insensitive } }),
      newsletter: await prisma.newsletterSubscription.count({ where: { email: insensitive } }),
      contactMessages: await prisma.contactMessage.count({ where: { email: insensitive } }),
      orders: { total: orderRows.length, byStatus },
    },
  }
}

function blocked(count) { return { ok: false, reason: 'orders_in_progress', ordersInProgress: count } }

/**
 * Elimina (anonimiza) la cuenta. opts.cancelPending(orderId): cancela un pedido sin pagar (devuelve el stock). Si no se pasa, los
 * pedidos sin pagar cuentan como pedidos en curso y bloquean. opts.deleteAvatar(user): borra la foto de perfil (si falla, no
 * afecta el resultado). opts.dryRun: solo calcula el plan. opts.force: no bloquea por pedidos pagados sin entregar.
 * Devuelve { ok:true, summary } o { ok:false, reason:'not_found'|'admin'|'orders_in_progress', ordersInProgress? }.
 */
async function deleteUserAccount(prisma, userId, opts = {}) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, isAdmin: true, image: true } })
  if (!user) return { ok: false, reason: 'not_found' }
  if (user.isAdmin) return { ok: false, reason: 'admin' }
  if (isAnonymized(user.email)) return { ok: true, alreadyDeleted: true }

  // 1) ¿Hay pedidos pagados sin entregar? Si sí, no se toca nada (salvo opts.force: quien administra el sitio decidió eliminar igual).
  const force = opts.force === true
  if (!force) {
    const paid = await countInProgress(prisma, userId, false)
    if (paid > 0) return blocked(paid)
  }

  // 2) Pedidos sin pagar: se cancelan solos (o bloquean, si quien llama no puede cancelarlos). Un pago que llegó en el medio los
  //    pasa a "pagado", y entonces también bloquean.
  const pending = await prisma.order.findMany({ where: { userId, status: 'PENDING' }, select: { id: true } })
  if (pending.length > 0) {
    if (opts.dryRun) {
      if (typeof opts.cancelPending !== 'function' && !force) return blocked(pending.length)
    } else if (typeof opts.cancelPending === 'function') {
      for (const p of pending) await opts.cancelPending(p.id)
      if (!force) {
        const left = await countInProgress(prisma, userId, true)
        if (left > 0) return blocked(left)
      }
    } else if (!force) {
      return blocked(pending.length)
    }
  }

  const { keepIds, summary } = await planDeletion(prisma, user)
  if (opts.dryRun) return { ok: true, summary, dryRun: true }

  const email = user.email
  const insensitive = { equals: email, mode: 'insensitive' }
  // Todo junto o nada: si algo falla, no queda la cuenta a medio borrar.
  await prisma.$transaction([
    prisma.review.deleteMany({ where: { userId } }),
    prisma.wishlistItem.deleteMany({ where: { userId } }),
    prisma.session.deleteMany({ where: { userId } }),
    prisma.account.deleteMany({ where: { userId } }),
    prisma.address.deleteMany({ where: { userId, id: { notIn: keepIds } } }),
    prisma.address.updateMany({
      where: { userId, id: { in: keepIds } },
      data: { firstName: REMOVED, lastName: REMOVED, line1: REMOVED, line2: null, city: REMOVED, state: REMOVED, postalCode: '-', isDefault: false },
    }),
    prisma.passwordResetToken.deleteMany({ where: { email: insensitive } }),
    prisma.newsletterSubscription.deleteMany({ where: { email: insensitive } }),
    prisma.contactMessage.deleteMany({ where: { email: insensitive } }),
    prisma.user.update({
      where: { id: userId },
      data: { name: null, email: anonymizedEmail(userId), password: null, image: null, phone: null, emailVerified: null },
    }),
  ])

  // La foto de perfil vive fuera de la base (Cloudinary): se intenta borrar, pero un fallo ahí no deshace la eliminación.
  let avatarError = null
  if (typeof opts.deleteAvatar === 'function') {
    try { await opts.deleteAvatar({ id: user.id, image: user.image, publicIds: avatarPublicIds(user) }) } catch (e) { avatarError = e }
  }
  return { ok: true, summary, avatarError }
}

module.exports = { DELETED_DOMAIN, IN_PROGRESS, anonymizedEmail, isAnonymized, avatarPublicIds, accountStatus, deleteUserAccount }
