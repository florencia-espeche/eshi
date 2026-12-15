// Quita el texto "Dior" de los TEXTOS de los productos: descripción (en inglés y en español), las tres secciones del
// acordeón de la ficha (detalles, envíos y pagos, en los dos idiomas) y el texto alternativo de las imágenes.
// (Los NOMBRES de los productos los limpia prisma/limpiar-nombres-productos.js.)
//
// Uso, parado en la carpeta del sitio:
//   node prisma/limpiar-textos-productos.js                       MUESTRA qué cambiaría ("antes → después"). No cambia nada.
//   node prisma/limpiar-textos-productos.js --aplicar             guarda los cambios (antes hace un respaldo)
//   node prisma/limpiar-textos-productos.js --restaurar ARCHIVO   vuelve los textos a como estaban, desde un respaldo
//
// Para la base de producción (Neon) se corre igual, con la DATABASE_URL de Neon cargada en la terminal.
//
// Reglas:
//  - Se saca la palabra entera "Dior" (mayúsculas o minúsculas), también "Christian Dior", "Dior's" y los "by / de / from / of"
//    que la acompañan ("Designed by Christian Dior in Paris." → "Designed in Paris."). Se arreglan espacios, comas y paréntesis,
//    y si la marca estaba al comienzo de una oración, la palabra que sigue pasa a empezar con mayúscula.
//  - Si "dior" está DENTRO de otra palabra ("Dioriviera") no se toca.
//  - Una frase que quedaría DUDOSA (vacía, una palabra suelta que antes tenía "by/de Dior", o terminada en "de", "with", "the"...) NO se modifica: ese campo se
//    deja como está y se lista aparte para que lo corrijas a mano desde el admin.
//  - Las secciones del acordeón son listas en formato JSON: se limpia cada elemento por separado y el formato se conserva.
//  - No se tocan las reseñas ni los mensajes de los clientes, ni los nombres, ni las direcciones web (slug).
//  - Se puede correr más de una vez: lo que ya está limpio no se vuelve a tocar.

const fs = require('fs')
const path = require('path')

const MARCA = /(?:(?<![\p{L}\p{N}])(?:by|de|from|of)\s+)?(?<![\p{L}\p{N}])(?:christian[\s\-–—]+)?dior(?:['’]s)?(?![\p{L}\p{N}])/giu
const PH = '\u0000'
const CONECTORES = new Set((
  'a an the of by from with for in at on to and or but as that ' +          // inglés
  'de del por con para el la los las un una y o en al que'                    // español
).split(' '))

const palabras = (s) => s.split(/\s+/).filter(Boolean)
const ultimaPalabra = (s) => (palabras(s.replace(/[.,;:!?)\]"”'’»]+$/g, '')).pop() || '').toLowerCase()

/** Limpia UN trozo (una oración o una línea). Devuelve { texto, dudoso } */
function limpiarTrozo(s) {
  if (!/dior/i.test(s)) return { texto: s, dudoso: null }
  let t = s.replace(MARCA, PH)
  if (t === s) return { texto: s, dudoso: null }                                  // "dior" dentro de otra palabra
  t = t.replace(/[(\[{"“«'‘]\s*\u0000\s*[)\]}"”»'’]/g, PH)                         // (Dior), "Dior", «Dior»: se va todo
  // Si la marca estaba al comienzo de una oración, lo que sigue pasa a empezar con mayúscula
  const partes = t.split(PH)
  let out = partes[0]
  for (let k = 1; k < partes.length; k++) {
    let sig = partes[k]
    if (/(^|[.!?¡¿]\s+|\n[ \t]*)$/.test(out) || out.trim() === '') sig = sig.replace(/^([\s"“«'‘(\[¿¡]*)(\p{Ll})/u, (m, a, b) => a + b.toUpperCase())
    out += sig
  }
  out = out.replace(/[ \t]{2,}/g, ' ')
           .replace(/[ \t]+([,;:.!?)\]])/g, '$1')
           .replace(/([(\[])[ \t]+/g, '$1')
           .replace(/[,;:]+([.!?])/g, '$1')
           .replace(/^[\s\-–—|:;,/&+·]+/, '')                                      // separadores sueltos al comienzo
           .replace(/[ \t\-–—|:;,/&+·]+$/, '')                                     // y al final (el punto final se conserva)
           .trim()
  // ¿Quedó una frase rara? Entonces no se toca.
  const letras = out.replace(/[^\p{L}\p{N}]/gu, '')
  const pal = palabras(out)
  let dudoso = null
  if (letras.length === 0) dudoso = 'quedaría vacío'
  // Una sola palabra restante es válida ("Dior logo" → "Logo"); es rara cuando se sacó también un conector ("Made by Dior" → "Made")
  else if (pal.length < 2 && /(?<![\p{L}\p{N}])(?:by|de|from|of)\s+(?:christian[\s\-–—]+)?dior/iu.test(s)) dudoso = 'quedaría una sola palabra suelta'
  else if (CONECTORES.has(ultimaPalabra(out))) dudoso = `quedaría terminando en «${ultimaPalabra(out)}»`
  return { texto: out, dudoso }
}

/** Limpia un texto largo, oración por oración. Devuelve { texto, cambios:[{antes,despues}], dudosos:[{antes,despues,motivo}] } */
function limpiarTexto(texto) {
  if (typeof texto !== 'string' || !/dior/i.test(texto)) return { texto, cambios: [], dudosos: [] }
  const trozos = texto.split(/(\n+|(?<=[.!?])[ \t]+)/)                                // se conservan los separadores
  const cambios = [], dudosos = []
  const salida = trozos.map((tr, i) => {
    if (i % 2 === 1) return tr                                                          // separador
    const r = limpiarTrozo(tr)
    if (r.texto !== tr) (r.dudoso ? dudosos : cambios).push({ antes: tr, despues: r.texto, motivo: r.dudoso })
    return r.texto
  })
  return { texto: dudosos.length ? texto : salida.join(''), cambios, dudosos }
}

/** Una sección del acordeón: lista JSON de textos. Si no es una lista JSON, se trata como texto corrido. */
function limpiarCampo(valor, esLista) {
  if (typeof valor !== 'string' || !/dior/i.test(valor)) return { valor, cambios: [], dudosos: [] }
  if (esLista) {
    let arr
    try { arr = JSON.parse(valor) } catch { arr = null }
    if (Array.isArray(arr) && arr.every(x => typeof x === 'string')) {
      const cambios = [], dudosos = []
      const nuevo = arr.map((item, i) => {
        const r = limpiarTexto(item)
        r.cambios.forEach(c => cambios.push({ ...c, donde: `ítem ${i + 1}` }))
        r.dudosos.forEach(c => dudosos.push({ ...c, donde: `ítem ${i + 1}` }))
        return r.texto
      })
      return { valor: dudosos.length || !cambios.length ? valor : JSON.stringify(nuevo), cambios, dudosos }
    }
  }
  const r = limpiarTexto(valor)
  return { valor: r.texto, cambios: r.cambios, dudosos: r.dudosos }
}

const CAMPOS_PRODUCTO = [
  ['description', 'descripción (inglés)', false], ['descriptionEs', 'descripción (español)', false],
  ['accordionDetails', 'detalles del producto (inglés)', true], ['accordionDetailsEs', 'detalles del producto (español)', true],
  ['accordionShipping', 'envíos y devoluciones (inglés)', true], ['accordionShippingEs', 'envíos y devoluciones (español)', true],
  ['accordionPayment', 'medios de pago (inglés)', true], ['accordionPaymentEs', 'medios de pago (español)', true],
]
// Campos que NO se tocan pero se revisan al final, para avisar dónde más figura la palabra (sin direcciones web, ids, mails...)
const EXCLUIR_MODELOS = /^(User|Account|Session|VerificationToken|PasswordResetToken|NewsletterSubscription|Order|OrderItem|Address|Review|ContactMessage|WishlistItem|ProductRelation)$/
const EXCLUIR_CAMPOS = /(^id$|Id$|url|image|video|slug|sku|token|email|password|cloudinary|color|size|href|link$|^key$|^group$|Src$|Poster$|Type$|phone|number)/i

async function run(prisma, argv, io = {}) {
  const log = io.log || console.log
  const dirRespaldo = io.dirRespaldo || __dirname
  const aplicar = argv.includes('--aplicar')
  const iRest = argv.indexOf('--restaurar')

  // ── Restaurar ────────────────────────────────────────────────────────────
  if (iRest >= 0) {
    const archivo = argv[iRest + 1]
    if (!archivo || !fs.existsSync(archivo)) { log('No encuentro el archivo de respaldo: ' + (archivo || '(falta indicarlo)')); return { error: true } }
    const filas = JSON.parse(fs.readFileSync(archivo, 'utf8'))
    let ok = 0, faltan = 0
    for (const f of filas) {
      try { await prisma[f.model].update({ where: { id: f.id }, data: { [f.field]: f.value }, select: { id: true } }); ok++ } catch { faltan++ }
    }
    log(`Restaurados: ${ok} textos${faltan ? ` · no se encontraron (borrados desde entonces): ${faltan}` : ''}`)
    return { restaurados: ok, faltan }
  }

  // ── Calcular ─────────────────────────────────────────────────────────────
  const productos = await prisma.product.findMany({ select: { id: true, slug: true, ...Object.fromEntries(CAMPOS_PRODUCTO.map(([c]) => [c, true])) }, orderBy: { slug: 'asc' } })
  const imagenes = await prisma.productImage.findMany({ select: { id: true, alt: true, product: { select: { slug: true } } } })
  const updates = []   // { model, id, data:{campo:valor}, respaldo:[{model,id,field,value}] }
  const dudosos = []   // { donde, campo, antes, despues, motivo }
  const mostrar = []   // líneas del informe

  for (const p of productos) {
    const data = {}, respaldo = []
    for (const [campo, etiqueta, esLista] of CAMPOS_PRODUCTO) {
      const r = limpiarCampo(p[campo], esLista)
      for (const d of r.dudosos) dudosos.push({ donde: p.slug, campo: etiqueta + (d.donde ? ' · ' + d.donde : ''), ...d })
      if (r.valor !== p[campo]) {
        data[campo] = r.valor; respaldo.push({ model: 'product', id: p.id, field: campo, value: p[campo] })
        for (const c of r.cambios) mostrar.push(`  [${p.slug}]  ${etiqueta}${c.donde ? ' · ' + c.donde : ''}\n      antes:   ${c.antes}\n      después: ${c.despues}`)
      }
    }
    if (respaldo.length) updates.push({ model: 'product', id: p.id, data, respaldo })
  }
  for (const im of imagenes) {
    const r = limpiarTexto(im.alt)
    for (const d of r.dudosos) dudosos.push({ donde: im.product?.slug ?? im.id, campo: 'texto alternativo de una imagen', ...d })
    if (r.texto !== im.alt) {
      updates.push({ model: 'productImage', id: im.id, data: { alt: r.texto }, respaldo: [{ model: 'productImage', id: im.id, field: 'alt', value: im.alt }] })
      for (const c of r.cambios) mostrar.push(`  [${im.product?.slug ?? im.id}]  texto alternativo de una imagen\n      antes:   ${c.antes}\n      después: ${c.despues}`)
    }
  }

  const campos = updates.reduce((a, u) => a + u.respaldo.length, 0)
  log(`Productos revisados: ${productos.length} · imágenes revisadas: ${imagenes.length}`)
  log(`Registros que cambian: ${updates.length} (${campos} textos)\n`)
  mostrar.forEach(l => log(l))
  if (dudosos.length) {
    log(`\nNO SE TOCAN (la frase quedaría rara): corregirlos a mano desde el admin. ${dudosos.length} casos:`)
    for (const d of dudosos) log(`  [${d.donde}]  ${d.campo} — ${d.motivo}\n      antes:   ${d.antes}\n      quedaría: ${d.despues}`)
  }

  // ── Otros lugares donde figura la palabra (solo informa; no cambia nada) ──
  const otros = []
  const modelos = io.modelos ?? (() => { try { return require('@prisma/client').Prisma.dmmf.datamodel.models } catch { return [] } })()
  for (const m of modelos) {
    if (EXCLUIR_MODELOS.test(m.name)) continue
    const delegado = m.name.charAt(0).toLowerCase() + m.name.slice(1)
    for (const f of m.fields) {
      if (f.kind !== 'scalar' || f.type !== 'String' || EXCLUIR_CAMPOS.test(f.name)) continue
      if (m.name === 'Product' && CAMPOS_PRODUCTO.some(([c]) => c === f.name)) continue
      if (m.name === 'ProductImage') continue
      try {
        const n = await prisma[delegado].count({ where: { [f.name]: { contains: 'dior', mode: 'insensitive' } } })
        if (n > 0) otros.push(`${m.name}.${f.name}: ${n}`)
      } catch { /* ese campo no se puede consultar: se omite */ }
    }
  }
  if (otros.length) log(`\nOtros lugares donde figura «dior» (NO se tocan; si querés, los vemos aparte):\n  ${otros.join('\n  ')}`)

  if (!aplicar) {
    log(updates.length ? `\nNO SE CAMBIÓ NADA. Si los cambios están bien, ejecutá de nuevo con  --aplicar` : `\nNo hay nada que limpiar.`)
    return { registros: updates.length, textos: campos, aplicado: false, dudosos: dudosos.length, otros }
  }
  if (!updates.length) { log('\nNo hay nada que limpiar.'); return { registros: 0, textos: 0, aplicado: false, dudosos: dudosos.length, otros } }

  // ── Aplicar: primero el respaldo, después los cambios (todos juntos o ninguno) ──
  const sello = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
  const respaldo = path.join(dirRespaldo, `respaldo-textos-${sello}.json`)
  fs.writeFileSync(respaldo, JSON.stringify(updates.flatMap(u => u.respaldo), null, 2))
  await prisma.$transaction(updates.map(u => prisma[u.model].update({ where: { id: u.id }, data: u.data, select: { id: true } })))
  log(`\nLISTO. Se limpiaron ${campos} textos en ${updates.length} registros.`)
  log(`Respaldo de los textos anteriores: ${path.relative(process.cwd(), respaldo)}`)
  log(`Para deshacer:  node prisma/limpiar-textos-productos.js --restaurar ${path.relative(process.cwd(), respaldo)}`)
  return { registros: updates.length, textos: campos, aplicado: true, respaldo, dudosos: dudosos.length, otros }
}

module.exports = { limpiarTexto, limpiarCampo, run }

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  run(prisma, process.argv.slice(2))
    .catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 })
    .finally(() => prisma.$disconnect())
}
