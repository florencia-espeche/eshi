// Carga la política de privacidad (español e inglés) en la página «privacy» del sitio, y a la vez la de la app, que lee la misma página.
//
// Uso, parado en la carpeta del sitio:
//   node prisma/actualizar-politica-privacidad.js                                         MUESTRA el texto nuevo y lo que hay hoy. No cambia nada.
//   node prisma/actualizar-politica-privacidad.js --aplicar --responsable "TEXTO"        guarda el texto nuevo (antes hace un respaldo)
//   node prisma/actualizar-politica-privacidad.js --restaurar ARCHIVO                    vuelve a lo que había, desde un respaldo
//
// --responsable es OBLIGATORIO para aplicar: quién es el responsable de los datos (nombre o razón social, domicilio y un correo de contacto),
// por ejemplo:  --responsable "Juan Pérez, Córdoba, Argentina, contacto@tudominio.com"
// Sin eso no se publica, para que ningún texto de relleno llegue al público.
//
// Para la base de producción (Neon) se corre igual, con la DATABASE_URL de Neon cargada en la terminal.
//
// El texto está escrito según lo que hace este sitio y esta app (revisado en el código). Si agregás un servicio nuevo (analítica, otro
// proveedor, publicidad), hay que actualizar la política. Es un texto base: conviene que lo revise un profesional de tu país.

const fs = require('fs')
const path = require('path')

const FECHA = {
  es: (d) => d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }),
  en: (d) => d.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' }),
}

// Cada párrafo va separado por una línea en blanco (así los muestra el sitio y la app). {{SITENAME}} se reemplaza por el nombre de la tienda.
function politicaEs(fecha, responsable) {
  return [
    `Última actualización: ${fecha}`,
    `Esta política explica qué datos personales recogemos cuando usás el sitio y la app de {{SITENAME}}, para qué los usamos, con quién los compartimos y cómo podés ejercer tus derechos.\n\nResponsable de los datos: ${responsable}.`,
    `1. QUÉ DATOS RECOGEMOS\nCuenta: nombre, correo electrónico, teléfono (opcional), contraseña (se guarda cifrada, nunca en texto legible) y foto de perfil (opcional). Si iniciás sesión con Google, recibimos el nombre, el correo y la foto de ese perfil.\nCompras: direcciones de envío, productos, importes, fechas y estado de tus pedidos.\nContenido que enviás: reseñas, favoritos, mensajes del formulario de contacto y tu suscripción al newsletter si te suscribís.\nAsistente de chat: los mensajes que escribís en el chat del sitio o de la app.\nDatos técnicos: la sesión de inicio de sesión (una cookie en el sitio y un código guardado de forma cifrada en tu teléfono) y registros técnicos del servidor. El carrito se guarda en tu dispositivo.\nNo recogemos los datos de tu tarjeta: el pago se hace en la página de Stripe o de Mercado Pago. No usamos publicidad ni herramientas de seguimiento o analítica.`,
    `2. PARA QUÉ LOS USAMOS\nPara crear y mantener tu cuenta, procesar y enviar tus pedidos, avisarte del estado de tus compras, responder tus consultas, mostrar tus reseñas y favoritos, enviarte el newsletter si te suscribiste y proteger el sitio contra abusos y fraudes. No vendemos tus datos ni los usamos para publicidad.`,
    `3. CON QUIÉN LOS COMPARTIMOS\nUsamos proveedores que tratan datos por nuestra cuenta, solo para prestar el servicio: Vercel (alojamiento del sitio y de la app), Neon (base de datos), Cloudinary (almacenamiento de imágenes, incluida la foto de perfil), Resend (envío de correos), Stripe y Mercado Pago (cobros), Google (inicio de sesión con Google) y Anthropic (asistente de chat con inteligencia artificial).\nAl usar el chat, los mensajes de la conversación se envían a Anthropic para generar la respuesta. No le enviamos tu nombre, tu correo ni datos de tu cuenta o de tus pedidos, y no guardamos las conversaciones en nuestra base de datos. Evitá escribir datos personales o sensibles en el chat.\nAlgunos de estos proveedores están en otros países, por ejemplo Estados Unidos. También podemos comunicar datos si una autoridad competente lo exige legalmente.`,
    `4. CUÁNTO TIEMPO LOS CONSERVAMOS\nMientras tu cuenta esté activa. Si la eliminás, borramos tus datos personales de inmediato. Los pedidos ya realizados se conservan sin ningún dato que te identifique (importes, productos, fechas y estado), por motivos contables y legales, y las direcciones de entrega de esos pedidos se reemplazan por «Eliminado».`,
    `5. TUS DERECHOS\nPodés acceder a tus datos, corregirlos y eliminarlos. Para corregirlos, entrá a Mi cuenta (Información personal y Mis direcciones).\nPara eliminar tu cuenta y tus datos: en la app, Mi cuenta > Eliminar mi cuenta; en el sitio, la página «Eliminar mi cuenta» (delete-account). Si no podés iniciar sesión, escribinos desde la página de Contacto con el asunto «Eliminar cuenta», desde el correo de tu cuenta.\nPara darte de baja del newsletter o hacer cualquier otra consulta sobre tus datos, escribinos desde la página de Contacto.\nEl titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en forma gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés legítimo al efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley Nº 25.326. La Agencia de Acceso a la Información Pública, en su carácter de Órgano de Control de la Ley Nº 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.`,
    `6. SEGURIDAD\nUsamos conexiones cifradas (HTTPS), guardamos las contraseñas cifradas y limitamos quién puede acceder a los datos. Ningún sistema es totalmente seguro, pero trabajamos para proteger tu información.`,
    `7. MENORES\nEl sitio y la app no están dirigidos a menores de 18 años, y no recogemos a sabiendas datos de menores.`,
    `8. CAMBIOS\nPodemos actualizar esta política. La fecha de arriba indica cuándo fue la última versión.`,
  ].join('\n\n')
}

function politicaEn(fecha, responsable) {
  return [
    `Last updated: ${fecha}`,
    `This policy explains what personal data we collect when you use the {{SITENAME}} website and app, what we use it for, who we share it with and how you can exercise your rights.\n\nData controller: ${responsable}.`,
    `1. WHAT DATA WE COLLECT\nAccount: name, email address, phone number (optional), password (stored encrypted, never in readable form) and profile photo (optional). If you sign in with Google, we receive the name, email and photo from that profile.\nPurchases: shipping addresses, products, amounts, dates and status of your orders.\nContent you send: reviews, wishlist, contact form messages and your newsletter subscription if you subscribe.\nChat assistant: the messages you type in the chat on the website or in the app.\nTechnical data: your sign-in session (a cookie on the website and an encrypted code stored on your phone) and technical server logs. Your cart is stored on your device.\nWe do not collect your card details: payment is made on the Stripe or Mercado Pago page. We do not use advertising or tracking or analytics tools.`,
    `2. WHAT WE USE IT FOR\nTo create and maintain your account, process and ship your orders, let you know the status of your purchases, answer your questions, show your reviews and wishlist, send you the newsletter if you subscribed, and protect the site against abuse and fraud. We do not sell your data or use it for advertising.`,
    `3. WHO WE SHARE IT WITH\nWe use providers that process data on our behalf, only to deliver the service: Vercel (hosting of the website and app), Neon (database), Cloudinary (image storage, including profile photos), Resend (email delivery), Stripe and Mercado Pago (payments), Google (sign in with Google) and Anthropic (artificial intelligence chat assistant).\nWhen you use the chat, the messages of the conversation are sent to Anthropic to generate the reply. We do not send your name, email or any account or order data, and we do not store conversations in our database. Avoid typing personal or sensitive information in the chat.\nSome of these providers are located in other countries, for example the United States. We may also disclose data if a competent authority legally requires it.`,
    `4. HOW LONG WE KEEP IT\nAs long as your account is active. If you delete it, we erase your personal data immediately. Orders already placed are kept without any information that identifies you (amounts, products, dates and status), for accounting and legal reasons, and the delivery addresses of those orders are replaced with "Eliminado".`,
    `5. YOUR RIGHTS\nYou can access, correct and delete your data. To correct it, go to My account (Personal information and My addresses).\nTo delete your account and data: in the app, My account > Delete my account; on the website, the "Delete my account" page (delete-account). If you cannot sign in, write to us from the Contact page with the subject "Delete account", from your account's email address.\nTo unsubscribe from the newsletter or for any other question about your data, write to us from the Contact page.\nIf you are in Argentina: the holder of personal data may exercise the right of access free of charge at intervals of no less than six months, unless a legitimate interest is proven, under article 14, paragraph 3 of Law No. 25,326. The Agency for Access to Public Information, as the Supervisory Authority of Law No. 25,326, handles complaints and claims from those whose rights are affected by non-compliance with the personal data protection rules.`,
    `6. SECURITY\nWe use encrypted connections (HTTPS), store passwords encrypted and limit who can access the data. No system is completely secure, but we work to protect your information.`,
    `7. MINORS\nThe website and app are not directed to people under 18, and we do not knowingly collect data from minors.`,
    `8. CHANGES\nWe may update this policy. The date above shows when the latest version was published.`,
  ].join('\n\n')
}

const TITULO = { es: 'Política de Privacidad', en: 'Privacy Policy' }
const SLUG = 'privacy'

function construir(responsable, hoy = new Date()) {
  const r = responsable && responsable.trim() ? responsable.trim().replace(/[.\s]+$/, '') : '(falta indicar el responsable con --responsable)'
  return { title: TITULO.en, titleEs: TITULO.es, content: politicaEn(FECHA.en(hoy), r), contentEs: politicaEs(FECHA.es(hoy), r) }
}

async function run(prisma, argv, io = {}) {
  const log = io.log || console.log
  const dirRespaldo = io.dirRespaldo || __dirname
  const aplicar = argv.includes('--aplicar')
  const iR = argv.indexOf('--responsable')
  const responsable = iR >= 0 ? (argv[iR + 1] || '') : ''
  const iRest = argv.indexOf('--restaurar')

  if (iRest >= 0) {
    const archivo = argv[iRest + 1]
    if (!archivo || !fs.existsSync(archivo)) { log('No encuentro el archivo de respaldo: ' + (archivo || '(falta indicarlo)')); return { error: 'sin_archivo' } }
    const r = JSON.parse(fs.readFileSync(archivo, 'utf8'))
    if (r.existia === false) { await prisma.page.deleteMany({ where: { slug: SLUG } }); log('La página no existía antes: se quitó la que se había cargado.'); return { restaurado: true } }
    await prisma.page.update({ where: { slug: SLUG }, data: { title: r.title, titleEs: r.titleEs, content: r.content, contentEs: r.contentEs } })
    log('Restaurada la política anterior.')
    return { restaurado: true }
  }

  const nuevo = construir(responsable, io.hoy)
  const actual = await prisma.page.findUnique({ where: { slug: SLUG } })
  log(`Página «${SLUG}»: ${actual ? 'existe (se reemplaza)' : 'no existe (se crea)'}`)
  if (actual && actual.content === nuevo.content && actual.contentEs === nuevo.contentEs && actual.title === nuevo.title && actual.titleEs === nuevo.titleEs) {
    log('\nLa política ya está cargada con este mismo texto. No hay nada que cambiar.')
    return { sinCambios: true }
  }

  if (!aplicar) {
    log('\n──────── TEXTO NUEVO EN ESPAÑOL ────────\n\n' + nuevo.titleEs + '\n\n' + nuevo.contentEs)
    log('\n──────── TEXTO NUEVO EN INGLÉS ────────\n\n' + nuevo.title + '\n\n' + nuevo.content)
    log(`\nNO SE CAMBIÓ NADA. Para publicarla: node prisma/actualizar-politica-privacidad.js --aplicar --responsable "Nombre o razón social, domicilio, correo de contacto"`)
    return { aplicado: false }
  }
  if (!responsable.trim()) {
    log('\nNO SE PUBLICÓ NADA. Falta indicar el responsable de los datos:\n  --responsable "Nombre o razón social, domicilio, correo de contacto"')
    return { error: 'sin_responsable' }
  }

  const sello = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
  let respaldo = path.join(dirRespaldo, `respaldo-privacidad-${sello}.json`)
  for (let k = 2; fs.existsSync(respaldo); k++) respaldo = path.join(dirRespaldo, `respaldo-privacidad-${sello}_${k}.json`)   // nunca se pisa un respaldo anterior
  fs.writeFileSync(respaldo, JSON.stringify(actual ? { existia: true, title: actual.title, titleEs: actual.titleEs, content: actual.content, contentEs: actual.contentEs } : { existia: false }, null, 2))
  await prisma.page.upsert({ where: { slug: SLUG }, update: nuevo, create: { slug: SLUG, ...nuevo } })
  log(`\nLISTO. La política de privacidad quedó publicada (sitio y app).`)
  log(`Respaldo de lo anterior: ${path.relative(process.cwd(), respaldo)}`)
  log(`Para deshacer:  node prisma/actualizar-politica-privacidad.js --restaurar ${path.relative(process.cwd(), respaldo)}`)
  return { aplicado: true, respaldo }
}

module.exports = { construir, politicaEs, politicaEn, run }

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  run(prisma, process.argv.slice(2))
    .catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 })
    .finally(() => prisma.$disconnect())
}
