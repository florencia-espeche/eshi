// Elimina (anonimiza) la cuenta de una persona a pedido suyo, para los casos en que no puede hacerlo sola desde el sitio o la app
// (por ejemplo, escribió por el formulario de contacto pidiendo "Eliminar cuenta"). Hace lo mismo que el botón del sitio.
//
// Uso, parado en la carpeta del sitio:
//   node prisma/eliminar-cuenta-usuario.js --email persona@correo.com            MUESTRA qué se borraría. No cambia nada.
//   node prisma/eliminar-cuenta-usuario.js --email persona@correo.com --aplicar  elimina la cuenta
//
// Importante: antes de aplicar, confirmá que quien lo pide es la dueña de la cuenta (por ejemplo, respondiendo desde ese mismo correo).
// Para la base de producción (Neon) se corre igual, con la DATABASE_URL de Neon cargada en la terminal.
//
// No elimina: cuentas de administrador, ni cuentas con pedidos pagados sin entregar, ni con pedidos sin pagar (esos se cancelan
// solos a los 10 a 15 minutos; volvé a correrlo después). Los pedidos ya hechos se conservan sin datos personales.

const core = require('../src/lib/account-deletion-core.js')

async function run(prisma, argv, io = {}) {
  const log = io.log || console.log
  const i = argv.indexOf('--email')
  const email = i >= 0 ? (argv[i + 1] || '').trim() : ''
  const aplicar = argv.includes('--aplicar')
  if (!email || email.startsWith('--')) { log('Falta indicar el correo:  node prisma/eliminar-cuenta-usuario.js --email persona@correo.com'); return { error: 'sin_correo' } }

  const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } }, select: { id: true, email: true, name: true } })
  if (!user) { log(`No hay ninguna cuenta con el correo ${email}.`); return { error: 'no_existe' } }
  log(`Cuenta: ${user.name || '(sin nombre)'} <${user.email}>`)

  const plan = await core.deleteUserAccount(prisma, user.id, { dryRun: true })
  if (!plan.ok) {
    const motivo = plan.reason === 'admin' ? 'es una cuenta de administrador'
      : plan.reason === 'orders_in_progress' ? `tiene ${plan.ordersInProgress} pedido(s) pagados sin entregar o sin pagar (hay que esperar a que se entreguen, se cancelen o venzan)`
      : 'no se encontró'
    log(`\nNO SE PUEDE ELIMINAR: ${motivo}.`)
    return { ok: false, reason: plan.reason, ordersInProgress: plan.ordersInProgress }
  }
  if (plan.alreadyDeleted) { log('\nEsta cuenta ya estaba eliminada. No hay nada para hacer.'); return { ok: true, alreadyDeleted: true } }

  const s = plan.summary
  log('\nSe BORRA:')
  log(`  reseñas: ${s.reviews} · favoritos: ${s.wishlist} · sesiones: ${s.sessions} · cuentas vinculadas (Google): ${s.linkedAccounts}`)
  log(`  direcciones sin pedidos: ${s.addressesDeleted} · suscripción al newsletter: ${s.newsletter} · mensajes de contacto: ${s.contactMessages} · tokens de recuperación: ${s.resetTokens}`)
  log('Se ANONIMIZA:')
  log(`  la cuenta (sin nombre, teléfono, foto, contraseña; correo falso) y ${s.addressesAnonymized} dirección(es) de pedidos hechos`)
  log(`Se CONSERVA (sin datos personales): ${s.orders.total} pedido(s) ${JSON.stringify(s.orders.byStatus)}`)

  if (!aplicar) { log('\nNO SE CAMBIÓ NADA. Para eliminar la cuenta, ejecutá de nuevo con  --aplicar'); return { ok: true, aplicado: false, summary: s } }

  const res = await core.deleteUserAccount(prisma, user.id, { deleteAvatar: io.deleteAvatar })
  if (!res.ok) { log(`\nNo se pudo eliminar (${res.reason}).`); return res }
  log('\nLISTO. La cuenta fue eliminada.')
  if (res.avatarError) log('Aviso: no se pudo borrar la foto de perfil de Cloudinary; borrala a mano: dior-clone/avatars/' + user.id)
  return { ok: true, aplicado: true, summary: res.summary }
}

module.exports = { run }

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  // La foto de perfil está en Cloudinary: se borra si las claves están cargadas en este entorno.
  const deleteAvatar = async (u) => {
    const { CLOUDINARY_CLOUD_NAME: cloud_name, CLOUDINARY_API_KEY: api_key, CLOUDINARY_API_SECRET: api_secret } = process.env
    if (!cloud_name || !api_key || !api_secret) throw new Error('Cloudinary sin claves en este entorno')
    const { v2: cloudinary } = require('cloudinary')
    cloudinary.config({ cloud_name, api_key, api_secret })
    for (const id of u.publicIds) await cloudinary.uploader.destroy(id)
  }
  run(prisma, process.argv.slice(2), { deleteAvatar })
    .catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 })
    .finally(() => prisma.$disconnect())
}
