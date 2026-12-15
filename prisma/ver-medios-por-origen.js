// AUDITORÍA DE MEDIOS: de dónde vienen las imágenes y los videos de tu sitio y de tu app. SOLO LECTURA: no cambia nada en la base.
//
// Uso, parado en la carpeta del sitio:
//   node prisma/ver-medios-por-origen.js             muestra el resumen
//   node prisma/ver-medios-por-origen.js --detalle   además guarda la lista completa en prisma/medios-por-origen-<fecha>.txt
//
// Para la base de producción (Neon) se corre igual, con la DATABASE_URL de Neon cargada en la terminal (y se cierra esa terminal al terminar).
// Solo revisa tablas de CONTENIDO (categorías, productos, imágenes de producto, variantes, páginas, textos del sitio, portada, pie de página y ajustes).
// No lee usuarios, direcciones, pedidos, reseñas, mensajes ni suscripciones.
// Para distinguir TU Cloudinary del de otras cuentas usa CLOUDINARY_CLOUD_NAME (si está en tu .env).

const fs = require('fs')
const path = require('path')

const MODELOS = ['Category', 'Product', 'ProductImage', 'ProductVariant', 'Page', 'SiteContent', 'HomeSection', 'FooterColumn', 'FooterLink', 'SiteSettings']
const URL_RE = /https?:\/\/[^\s"'<>\\)\]},]+/g
const VIDEO_EXT = /\.(mp4|webm|mov|m4v|m3u8)(?=[?#]|$)/i
const IMG_EXT = /\.(jpe?g|png|webp|avif|gif|svg)(?=[?#]|$)/i

function tipoDe(url) {
  if (VIDEO_EXT.test(url) || /\/video\/upload\//.test(url)) return 'video'
  if (IMG_EXT.test(url) || /\/image\/upload\//.test(url) || /(^|\/\/)images\.unsplash\.com\//.test(url)) return 'imagen'
  return 'otro'
}
function partes(url) { try { const u = new URL(url); return { host: u.hostname.toLowerCase(), ruta: u.pathname, consulta: u.search } } catch (_) { return null } }
function origenDe(url, nube) {
  const p = partes(url); if (!p) return null
  if (p.host === 'res.cloudinary.com') {
    if (!nube) return 'res.cloudinary.com (no se sabe si es tuyo: falta CLOUDINARY_CLOUD_NAME)'
    return p.ruta.split('/')[1] === nube ? 'res.cloudinary.com (TU cuenta)' : 'res.cloudinary.com (OTRA cuenta)'
  }
  return p.host
}
function acortar(url) { const p = partes(url); if (!p) return url; const seg = p.ruta.split('/').filter(Boolean); return p.host + '/' + (seg.length > 2 ? seg.slice(-2).join('/') : seg.join('/')) }

// Recorre un valor (texto, lista u objeto) y devuelve todas las direcciones http(s) que encuentre
function recoger(valor, salida = []) {
  if (valor == null) return salida
  if (typeof valor === 'string') { for (const m of valor.match(URL_RE) || []) salida.push(m.replace(/[.;:]+$/, '')); return salida }
  if (Array.isArray(valor)) { for (const v of valor) recoger(v, salida); return salida }
  if (typeof valor === 'object') { for (const v of Object.values(valor)) recoger(v, salida); return salida }
  return salida
}

async function auditar(prisma, dmmf, nube) {
  const usos = []   // { url, modelo, campo }
  const revisados = [], omitidos = []
  for (const nombre of MODELOS) {
    const modelo = dmmf.datamodel.models.find(m => m.name === nombre)
    const delegado = prisma[nombre.charAt(0).toLowerCase() + nombre.slice(1)]
    if (!modelo || !delegado) { omitidos.push(nombre); continue }
    const campos = modelo.fields.filter(f => f.kind === 'scalar' && (f.type === 'String' || f.type === 'Json')).map(f => f.name)
    if (campos.length === 0) { omitidos.push(nombre); continue }
    const select = {}; for (const c of campos) select[c] = true
    const filas = await delegado.findMany({ select })
    revisados.push(`${nombre} (${filas.length})`)
    for (const fila of filas) for (const c of campos) for (const url of recoger(fila[c])) usos.push({ url, modelo: nombre, campo: c })
  }
  const unicas = new Set(usos.map(u => u.url))
  const porOrigen = {}   // origen -> { video, imagen, otro }
  const videosAjenos = {}  // url -> [{modelo.campo}]
  let unsplashSinTamano = 0
  const vistas = new Set()
  for (const u of usos) {
    const origen = origenDe(u.url, nube); if (!origen) continue
    const t = tipoDe(u.url)
    if (!vistas.has(u.url)) {
      vistas.add(u.url)
      porOrigen[origen] = porOrigen[origen] || { video: 0, imagen: 0, otro: 0 }
      porOrigen[origen][t]++
      if (t === 'imagen' && origen === 'images.unsplash.com' && !/[?&]w=\d+/.test(u.url)) unsplashSinTamano++
    }
    if (t === 'video' && origen !== 'res.cloudinary.com (TU cuenta)') {
      (videosAjenos[u.url] = videosAjenos[u.url] || []).push(`${u.modelo}.${u.campo}`)
    }
  }
  return { usos, unicas: unicas.size, porOrigen, videosAjenos, unsplashSinTamano, revisados, omitidos }
}

function informe(r, nube) {
  const L = []
  L.push('AUDITORÍA DE MEDIOS (solo lectura: no se cambió nada)')
  L.push(`Tablas revisadas: ${r.revisados.join(', ') || '(ninguna)'}`)
  if (r.omitidos.length) L.push(`No se pudieron revisar: ${r.omitidos.join(', ')}`)
  L.push(`Direcciones encontradas: ${r.usos.length} (distintas: ${r.unicas})`)
  if (!nube) L.push('Aviso: no está CLOUDINARY_CLOUD_NAME en tu entorno, así que no se puede distinguir tu Cloudinary del de otras cuentas.')
  L.push('', 'POR ORIGEN (cantidad de direcciones DISTINTAS)')
  const filas = Object.entries(r.porOrigen).sort((a, b) => (b[1].video + b[1].imagen + b[1].otro) - (a[1].video + a[1].imagen + a[1].otro))
  const ancho = Math.max(10, ...filas.map(([o]) => o.length))
  L.push('  ' + 'origen'.padEnd(ancho) + '  videos  imagenes  otros')
  for (const [o, c] of filas) L.push('  ' + o.padEnd(ancho) + '  ' + String(c.video).padStart(6) + '  ' + String(c.imagen).padStart(8) + '  ' + String(c.otro).padStart(5))
  const ajenos = Object.entries(r.videosAjenos)
  L.push('', `VIDEOS QUE NO SON DE TU CLOUDINARY (${ajenos.length}): son los que pueden tardar, cortarse o desaparecer`)
  if (ajenos.length === 0) L.push('  (ninguno)')
  for (const [url, lugares] of ajenos) { const cuenta = {}; for (const l of lugares) cuenta[l] = (cuenta[l] || 0) + 1; L.push('  - ' + acortar(url) + '   en: ' + Object.entries(cuenta).map(([l, n]) => `${l}${n > 1 ? ' x' + n : ''}`).join(', ')) }
  L.push('', 'AVISOS')
  let avisos = 0
  if (r.unsplashSinTamano > 0) { avisos++; L.push(`  - ${r.unsplashSinTamano} foto(s) de Unsplash sin tamaño (w=): se bajan en su tamaño original, que es muy pesado. Agregar  ?w=800&q=75&auto=format  las hace mucho más livianas.`) }
  const diorVideos = ajenos.filter(([u]) => /dior/i.test(partes(u)?.host || '')).length
  if (diorVideos > 0) { avisos++; L.push(`  - ${diorVideos} video(s) alojados en servidores de Dior: contenido de terceros que no controlás y que puede dejar de estar disponible.`) }
  if (avisos === 0) L.push('  (sin avisos)')
  return L.join('\n')
}

async function run(prisma, dmmf, argv, io = {}) {
  const log = io.log || console.log
  const nube = (io.nube !== undefined ? io.nube : process.env.CLOUDINARY_CLOUD_NAME || '').trim()
  const r = await auditar(prisma, dmmf, nube)
  log('\n' + informe(r, nube) + '\n')
  if (argv.includes('--detalle')) {
    const sello = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
    let archivo = path.join(io.dir || __dirname, `medios-por-origen-${sello}.txt`)
    for (let k = 2; fs.existsSync(archivo); k++) archivo = path.join(io.dir || __dirname, `medios-por-origen-${sello}_${k}.txt`)
    const porUrl = {}; for (const u of r.usos) (porUrl[u.url] = porUrl[u.url] || []).push(`${u.modelo}.${u.campo}`)
    const lineas = Object.entries(porUrl).sort((a, b) => (origenDe(a[0], nube) || '').localeCompare(origenDe(b[0], nube) || '')).map(([url, l]) => `${origenDe(url, nube)}\t${tipoDe(url)}\t${url}\t${[...new Set(l)].join(', ')}`)
    fs.writeFileSync(archivo, 'origen\ttipo\tdireccion\tdonde se usa\n' + lineas.join('\n') + '\n')
    log(`Lista completa guardada en: ${path.relative(process.cwd(), archivo)}\n`)
  }
  return r
}

module.exports = { run, auditar, informe, recoger, tipoDe, origenDe, MODELOS }

if (require.main === module) {
  const { PrismaClient, Prisma } = require('@prisma/client')
  const prisma = new PrismaClient()
  run(prisma, Prisma.dmmf, process.argv.slice(2))
    .catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 })
    .finally(() => prisma.$disconnect())
}
