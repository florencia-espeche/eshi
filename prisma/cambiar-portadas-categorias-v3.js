// CAMBIA LAS PORTADAS (imagen previa) DE LOS VIDEOS DE LAS CATEGORÍAS por UNA imagen tuya de Cloudinary.
//
// Qué es una «portada»: la imagen que se ve mientras carga el video. En tu base son:
//   - heroImage1  (portada de heroVideo1)  y  heroImage2  (portada de heroVideo2)       -> grupo «hero»: la página de la categoría
//   - menuCard1Poster a menuCard4Poster  (portada de la tarjeta, si la tarjeta es un VIDEO)   -> grupo «menu»: el menú del sitio
// Solo se cambia la portada de lo que realmente es un video: si una categoría no tiene heroVideo2, su heroImage2 NO se toca; una tarjeta que es una foto, tampoco.
// No toca videos, textos, fotos de productos ni la portada de la página de inicio (HomeSection).
// Dónde se ven: en el SITIO, mientras carga cada video. En la APP el encabezado de la categoría muestra el video directamente (la imagen solo se usa si no hay video).
//
// Uso, parado en la carpeta del sitio (rutas y direcciones ENTRE COMILLAS DOBLES RECTAS):
//   node prisma/cambiar-portadas-categorias-v3.js --listar                                              qué portadas hay hoy (no cambia nada)
//   node prisma/cambiar-portadas-categorias-v3.js --archivo "C:\ruta\portada.jpg" --slug new-for-her    VISTA PREVIA para UNA categoría (no sube ni cambia nada)
//   node prisma/cambiar-portadas-categorias-v3.js --archivo "C:\ruta\portada.jpg" --slug women --incluir-hijas    UNA categoría y TODAS sus hijas
//   ... y se agrega --aplicar al final para subir la imagen y cambiar la base (antes guarda un respaldo)
//   node prisma/cambiar-portadas-categorias-v3.js --imagen "https://res.cloudinary.com/TU_NUBE/image/upload/..." --slug women --incluir-hijas      usa una imagen que YA está en tu Cloudinary
//   node prisma/cambiar-portadas-categorias-v3.js --propagar-de women-ready-to-wear --aplicar         COPIA las portadas de esa categoría a sus hijas, campo por campo
//   node prisma/cambiar-portadas-categorias-v3.js --restaurar prisma/respaldo-portadas-AAAAMMDDHHMMSS.json      deshace
// Opciones: --slug a,b,c | --incluir-hijas | --solo-directas | --solo hero | --solo menu | --respetar-propios | --sin-comprobar | --carpeta "eshi/portadas"
//
// NOVEDADES DE LA VERSIÓN 3
//   Acepta imágenes .avif (además de .jpg, .jpeg, .png y .webp), tanto con --archivo como con --imagen.
//   AVISO DE COMPATIBILIDAD: AVIF lo muestran Android 12 o más nuevo, iOS 16 o más nuevo y los navegadores recientes. En un teléfono más viejo la portada puede no verse.
//   --entregar-como jpg|png|webp   guarda en la base la dirección de la MISMA imagen convertida a ese formato (Cloudinary convierte al cambiar la extensión de la dirección). Evita el problema.
//                                  Sirve con --archivo y con --imagen. La imagen original (AVIF) queda subida igual.
//   Si Cloudinary no aceptara el archivo, la subida falla y NO se cambia nada en la base.
// NOVEDADES DE LA VERSIÓN 2
//   --aunque-no-haya-video   graba la portada también donde NO hay video, en los espacios que ya existen: heroImage1 siempre (el primer espacio del encabezado siempre existe),
//                            heroImage2 SOLO si ese segundo espacio ya existe (nunca lo crea: crearlo cambiaría el diseño del encabezado a 50/50), y la portada de las tarjetas del menú que existen.
//   --quitar-video           graba la imagen Y QUITA EL VIDEO de cada espacio que tenga uno: en el encabezado, heroVideoK queda vacío y heroImageK = la imagen; en una tarjeta del menú,
//                            la tarjeta pasa a ser una IMAGEN (tipo image, con la imagen). Los archivos de video NO se borran de Cloudinary.
//   --una-sola-imagen        el encabezado de cada categoría elegida queda con UNA SOLA imagen a todo el ancho: heroImage1 = la imagen y heroVideo1, heroVideo2 y heroImage2 quedan vacíos.
//                            (Si hay dos espacios, el sitio los muestra 50/50; con uno solo ocupa todo el ancho.) No se combina con --solo menu.
//   --respetar-propios solo se combina con el modo de portada (no con --quitar-video ni --una-sola-imagen). --propagar-de no se combina con ninguna de estas tres.
//   Todo se puede deshacer con --restaurar (también los videos quitados y los espacios vaciados).
//
// Hace falta en tu .env: CLOUDINARY_CLOUD_NAME y, para SUBIR un archivo, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET (no se muestran nunca).
// Si tu sitio local usa la base de Neon, esto modifica PRODUCCIÓN. Por eso hay vista previa y respaldo.

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const TARJETAS = [1, 2, 3, 4]
const VIDEO_EXT = /\.(mp4|webm|mov|m4v|m3u8)(?=[?#]|$)/i
const RUTA_LOCAL_VIDEO = /^\/[^\s]+\.(mp4|webm|mov|m4v|m3u8)(\?\S*)?$/i
const ARCHIVO_EXT = /\.(jpe?g|png|webp|avif)$/i
const FORMATOS_ENTREGA = ['jpg', 'jpeg', 'png', 'webp']
const MAX_MB = 10, AVISO_MB = 1, MIN_KB = 1
const CARPETA = 'eshi/portadas'
const CAMPOS_LEER = ['heroVideo1', 'heroVideo2', 'heroImage1', 'heroImage2', ...TARJETAS.flatMap(n => [`menuCard${n}Type`, `menuCard${n}Src`, `menuCard${n}Poster`])]

function partes(url) { try { const u = new URL(url); return { host: u.hostname.toLowerCase(), ruta: u.pathname } } catch (_) { return null } }
function esUnaDireccion(v) { return typeof v === 'string' && /^https?:\/\/\S+$/.test(v.trim()) }
function esMio(url, nube) { const p = partes(url); return !!p && p.host === 'res.cloudinary.com' && !!nube && p.ruta.split('/')[1] === nube }
function claseDeVideo(v, nube) {
  if (typeof v !== 'string') return null
  const t = v.trim()
  if (RUTA_LOCAL_VIDEO.test(t)) return 'local'
  if (!esUnaDireccion(t)) return null
  if (!(VIDEO_EXT.test(t) || /\/video\/upload\//.test(t))) return null
  return esMio(t, nube) ? 'tu' : 'externo'
}
/** Clase de lo que hay HOY en un campo de portada: 'vacia' | 'tu' (imagen de tu Cloudinary) | 'otra' */
function claseDePortada(v, nube) {
  if (typeof v !== 'string' || v.trim() === '') return 'vacia'
  return esMio(v.trim(), nube) && /\/image\/upload\//.test(v) ? 'tu' : 'otra'
}
const ETIQUETA = { vacia: 'sin portada', tu: 'ya era una imagen de TU Cloudinary', otra: 'una imagen de otro sitio (o una ruta local)' }
function acortar(url) { const p = partes(url); if (!p) return String(url); const seg = p.ruta.split('/').filter(Boolean); return p.host + '/' + (seg.length > 2 ? seg.slice(-2).join('/') : seg.join('/')) }
const mb = (b) => (b / 1000000).toFixed(1)
function listaCorta(l, max = 12) { return l.slice(0, max).join(', ') + (l.length > max ? ` y ${l.length - max} más` : '') }

const tarjetaEsVideo = (cat, n, nube) => { const src = cat[`menuCard${n}Src`]; return !!claseDeVideo(src, nube) || (cat[`menuCard${n}Type`] === 'video' && typeof src === 'string' && src.trim() !== '') }
/** Campos de portada que corresponden a algo que ES un video en esta categoría */
function camposDePortada(cat, grupos, nube) {
  const out = []
  if (grupos.hero) { if (claseDeVideo(cat.heroVideo1, nube)) out.push('heroImage1'); if (claseDeVideo(cat.heroVideo2, nube)) out.push('heroImage2') }
  if (grupos.menu) for (const n of TARJETAS) if (tarjetaEsVideo(cat, n, nube)) out.push(`menuCard${n}Poster`)
  return out
}

function validarImagen(url, nube) {
  if (!url || /^--/.test(url)) return 'Falta la dirección de la imagen (--imagen "URL").'
  const p = partes(url)
  if (!p) return '--imagen: no es una dirección válida.'
  if (!/^https:\/\//i.test(url)) return '--imagen: tiene que empezar con https://'
  if (!esMio(url, nube)) return `--imagen: tiene que ser una imagen de TU Cloudinary (res.cloudinary.com/${nube || '<tu nube>'}/image/upload/<archivo>). Esa dirección es de otro sitio u otra cuenta.`
  if (!/\/image\/upload\//.test(p.ruta)) return '--imagen: tiene que ser una IMAGEN (la dirección tiene que incluir /image/upload/), no un video.'
  return null
}
function cargarEnvCloudinary(dir) {
  for (const f of ['.env.local', '.env']) {
    const archivo = path.join(dir, f); if (!fs.existsSync(archivo)) continue
    for (const linea of fs.readFileSync(archivo, 'utf8').split(/\r?\n/)) {
      if (/^\s*#/.test(linea)) continue
      const m = /^\s*(CLOUDINARY_[A-Z_]+)\s*=\s*(.*)$/.exec(linea)
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/\s+#.*$/, '').trim().replace(/^["']|["']$/g, '').trim()
    }
  }
}
function nombreCloudinary(archivo, hash8) {
  const base = path.basename(archivo).replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'portada'
  return `${base}-${hash8}`
}
function revisarArchivo(ruta, maxMB) {
  if (!ruta || /^--/.test(ruta)) return { error: 'Falta la ruta del archivo (--archivo "C:\\ruta\\portada.jpg").' }
  if (!fs.existsSync(ruta)) return { error: `No encuentro el archivo: ${ruta}\n  Revisá la ruta y que esté entre comillas dobles rectas.` }
  const st = fs.statSync(ruta)
  if (!st.isFile()) return { error: `Eso no es un archivo: ${ruta}` }
  if (!ARCHIVO_EXT.test(ruta)) return { error: 'El archivo tiene que ser una imagen: .jpg, .jpeg, .png, .webp o .avif.' }
  if (st.size < MIN_KB * 1000) return { error: `El archivo pesa solo ${st.size} bytes: no parece una imagen válida.` }
  if (st.size > maxMB * 1000000) return { error: `El archivo pesa ${mb(st.size)} MB y el máximo para subirlo es ${maxMB} MB. Achicalo antes.` }
  const hash8 = crypto.createHash('sha1').update(fs.readFileSync(ruta)).digest('hex').slice(0, 8)
  return { ruta, bytes: st.size, hash8, nombre: nombreCloudinary(ruta, hash8) }
}
async function comprobar(url, fetchImpl) {
  try {
    let r = await fetchImpl(url, { method: 'HEAD' })
    if (!r.ok) r = await fetchImpl(url, { method: 'GET', headers: { Range: 'bytes=0-0' } })
    const tipo = r.headers.get('content-type') || ''
    let bytes = Number(r.headers.get('content-length') || 0)
    const rango = r.headers.get('content-range'); if (rango && /\/(\d+)$/.test(rango)) bytes = Number(/\/(\d+)$/.exec(rango)[1])
    return { ok: r.ok, estado: r.status, tipo, bytes }
  } catch (e) { return { ok: false, estado: 0, tipo: '', bytes: 0, error: e.message } }
}
function lineasComprobacion(c) {
  let l = c.ok ? `    comprobación: responde ${c.estado}, tipo ${c.tipo || '(sin dato)'}${c.bytes ? ', ' + mb(c.bytes) + ' MB' : ''}` : `    comprobación: NO RESPONDE BIEN (${c.estado || c.error || 'sin respuesta'})`
  if (c.ok && c.tipo && !/^image\//i.test(c.tipo)) l += '\n    AVISO: el tipo no es de imagen'
  if (c.ok && c.bytes > AVISO_MB * 1000000) l += `\n    AVISO: pesa más de ${AVISO_MB} MB: una portada tiene que cargar rápido, conviene achicarla`
  return l
}
/** Dirección de la MISMA imagen entregada en otro formato (Cloudinary convierte al cambiar la extensión). Conserva los parámetros de la dirección. */
function conFormato(url, fmt) {
  try {
    const u = new URL(url); const m = /\.(jpe?g|png|webp|avif|gif)$/i.exec(u.pathname)
    if (!m) return url
    u.pathname = u.pathname.slice(0, m.index) + '.' + fmt
    return u.toString()
  } catch (_) { return url }
}
const esAvif = (v) => typeof v === 'string' && /\.avif(?=$|[?#])/i.test(v.trim())
const AVISO_AVIF = 'AVISO: .avif lo muestran Android 12 o más nuevo, iOS 16 o más nuevo y los navegadores recientes. En un teléfono más viejo la portada puede no verse. Para evitarlo, agregá --entregar-como jpg (o webp): se guarda la dirección de la misma imagen convertida.'
function limpiarError(e, secretos) {
  let m = String((e && (e.message || e.error?.message)) || e || 'error desconocido')
  for (const s of secretos) if (s && s.length > 3) m = m.split(s).join('***')
  return m
}
function resolverSlug(entrada, existentes) {
  const crudo = String(entrada || '').trim()
  const sinBarras = crudo.replace(/^https?:\/\/[^/]+/i, '').split(/[?#]/)[0].replace(/^\/+|\/+$/g, '')
  const candidatos = []; const agregar = (c) => { if (c && !candidatos.includes(c)) candidatos.push(c) }
  agregar(crudo); agregar(sinBarras); agregar(sinBarras.replace(/^(es|en)\/collections\//i, '')); agregar(sinBarras.replace(/^collections\//i, '')); agregar(sinBarras.replace(/^(es|en)\//i, '').replace(/^collections\//i, ''))
  for (const c of candidatos) if (existentes.includes(c)) return c === crudo ? { slug: c } : { slug: c, nota: `Interpreté «${crudo}» como la categoría «${c}».` }
  const ultimo = (sinBarras.split('/').filter(Boolean).pop() || crudo).toLowerCase()
  return { faltante: crudo, sugerencias: existentes.filter(e => ultimo && (e.toLowerCase().includes(ultimo) || ultimo.includes(e.toLowerCase()))).slice(0, 6) }
}
function descendientes(categorias, idsRaiz, soloDirectas) {
  const hijos = new Map()
  for (const c of categorias) if (c.parentId) { if (!hijos.has(c.parentId)) hijos.set(c.parentId, []); hijos.get(c.parentId).push(c) }
  const visto = new Set(idsRaiz), lista = []; let frontera = idsRaiz.map(id => ({ id, nivel: 0 }))
  while (frontera.length) {
    const sig = []
    for (const { id, nivel } of frontera) { if (soloDirectas && nivel >= 1) continue; for (const h of hijos.get(id) || []) { if (visto.has(h.id)) continue; visto.add(h.id); lista.push({ cat: h, nivel: nivel + 1 }); sig.push({ id: h.id, nivel: nivel + 1 }) } }
    frontera = sig
  }
  return lista
}

async function leerCategorias(prisma) { const select = { id: true, slug: true, parentId: true }; for (const c of CAMPOS_LEER) select[c] = true; return prisma.category.findMany({ select }) }

const noVacio = (v) => typeof v === 'string' && v.trim() !== ''
/** Cambios de UNA categoría según el modo. Cada cambio: { campo, despues }. Nunca crea un segundo espacio de encabezado. */
function cambiosDeCategoria(cat, imagen, o, nube) {
  const out = []
  const poner = (campo, despues) => { const antes = cat[campo] ?? null; if (antes === despues || (typeof antes === 'string' && typeof despues === 'string' && antes.trim() === despues)) return; out.push({ campo, despues }) }
  if (o.hero) {
    if (o.unaSola) { poner('heroImage1', imagen); poner('heroVideo1', null); poner('heroVideo2', null); poner('heroImage2', null) }
    else for (const k of [1, 2]) {
      const hayVideo = !!claseDeVideo(cat[`heroVideo${k}`], nube)
      const existe = k === 1 ? true : (hayVideo || noVacio(cat.heroImage2))
      if (o.quitarVideo && hayVideo) { poner(`heroVideo${k}`, null); poner(`heroImage${k}`, imagen) }
      else if (hayVideo || (o.aunque && existe)) poner(`heroImage${k}`, imagen)
    }
  }
  if (o.menu) for (const n of TARJETAS) {
    const hayVideo = tarjetaEsVideo(cat, n, nube)
    const existe = noVacio(cat[`menuCard${n}Type`]) || noVacio(cat[`menuCard${n}Src`])
    if (o.quitarVideo && hayVideo) { poner(`menuCard${n}Type`, 'image'); poner(`menuCard${n}Src`, imagen); poner(`menuCard${n}Poster`, imagen) }
    else if (hayVideo || (o.aunque && existe)) poner(`menuCard${n}Poster`, imagen)
  }
  return out
}
const ES_IMAGEN_PORTADA = /^(heroImage[12]|menuCard[1-4]Poster)$/
function planear(categorias, { imagen, slugs, grupos, respetarPropios, nube, aunque, quitarVideo, unaSola }) {
  const cambios = []; let conservados = 0, yaEstan = 0
  const elegidas = slugs ? categorias.filter(c => slugs.includes(c.slug)) : categorias
  const o = { hero: grupos.hero, menu: grupos.menu, aunque: !!aunque, quitarVideo: !!quitarVideo, unaSola: !!unaSola }
  for (const cat of elegidas) {
    for (const { campo, despues } of cambiosDeCategoria(cat, imagen, o, nube)) {
      const actual = cat[campo] ?? null, clase = ES_IMAGEN_PORTADA.test(campo) ? claseDePortada(actual, nube) : null
      if (respetarPropios && clase === 'tu' && despues === imagen) { conservados++; continue }
      cambios.push({ delegado: 'category', modelo: 'Category', id: cat.id, slug: cat.slug, campo, antes: actual, clase, despues })
    }
    // portadas que ya tenían exactamente esa imagen (solo para informar)
    for (const campo of camposYaIguales(cat, imagen, o, nube)) yaEstan++
  }
  return { cambios, conservados, yaEstan, consideradas: elegidas.length }
}
/** Campos de portada que ya tienen la imagen elegida y que el modo habría escrito (solo para informar «ya tenían esa portada») */
function camposYaIguales(cat, imagen, o, nube) {
  const lista = []
  const igual = (campo) => noVacio(cat[campo]) && cat[campo].trim() === imagen
  if (o.hero) for (const k of [1, 2]) { const hayVideo = !!claseDeVideo(cat[`heroVideo${k}`], nube); const existe = k === 1 ? true : (hayVideo || noVacio(cat.heroImage2)); if ((o.unaSola && k === 1) || ((hayVideo || (o.aunque && existe)) && !o.unaSola) || (o.quitarVideo && hayVideo)) if (igual(`heroImage${k}`)) lista.push(`heroImage${k}`) }
  if (o.menu) for (const n of TARJETAS) { const hayVideo = tarjetaEsVideo(cat, n, nube); const existe = noVacio(cat[`menuCard${n}Type`]) || noVacio(cat[`menuCard${n}Src`]); if (hayVideo || (o.aunque && existe)) if (igual(`menuCard${n}Poster`)) lista.push(`menuCard${n}Poster`) }
  return lista
}
/** Resumen del plan con lo que significa cada tipo de cambio */
function resumirV2(cambios, imagen) {
  const porCampo = {}, cats = new Set(), sobre = { vacia: 0, tu: 0, otra: 0 }
  let portadas = 0, videosHero = 0, tarjetas = 0, segundosVaciados = 0
  for (const c of cambios) {
    porCampo[c.campo] = (porCampo[c.campo] || 0) + 1; cats.add(c.id)
    if (ES_IMAGEN_PORTADA.test(c.campo) && c.despues === imagen) { portadas++; sobre[c.clase || 'otra']++ }
    if (/^heroVideo[12]$/.test(c.campo) && c.despues === null) videosHero++
    if (/^menuCard[1-4]Src$/.test(c.campo) && c.despues === imagen) tarjetas++
    if (c.campo === 'heroImage2' && c.despues === null) segundosVaciados++
  }
  return { porCampo, categorias: cats.size, sobre, portadas, videosHero, tarjetas, segundosVaciados }
}
function lineasResumen(res, plan) {
  const L = []
  for (const [k, n] of Object.entries(res.porCampo).sort()) L.push(`  ${k.padEnd(18)} ${String(n).padStart(4)}`)
  if (res.portadas) L.push(`  portadas que se graban: ${res.portadas}  (sobre un campo vacío: ${res.sobre.vacia}, sobre otra imagen: ${res.sobre.otra}, sobre una tuya: ${res.sobre.tu})`)
  if (res.videosHero) L.push(`  videos que se quitan del encabezado: ${res.videosHero}  (los archivos NO se borran de Cloudinary)`)
  if (res.tarjetas) L.push(`  tarjetas del menú que pasan de video a imagen: ${res.tarjetas}`)
  if (res.segundosVaciados) L.push(`  segundos espacios del encabezado que se vacían: ${res.segundosVaciados}  (esas categorías quedan con una sola imagen a todo el ancho)`)
  if (plan.yaEstan) L.push(`  Ya tenían esa portada: ${plan.yaEstan} (no se tocan).`)
  if (plan.conservados) L.push(`  Se conservan ${plan.conservados} portadas tuyas por --respetar-propios.`)
  return L
}

function planearPropagacion(origen, destinos, grupos, respetarPropios, nube) {
  const cambios = []; let conservados = 0, yaEstan = 0; const valoresOrigen = {}
  for (const d of destinos) for (const campo of camposDePortada(d, grupos, nube)) {
    const v = origen[campo]; if (typeof v !== 'string' || v.trim() === '') continue
    valoresOrigen[campo] = v.trim()
    const actual = d[campo], clase = claseDePortada(actual, nube)
    if (clase !== 'vacia' && actual.trim() === v.trim()) { yaEstan++; continue }
    if (respetarPropios && clase === 'tu') { conservados++; continue }
    cambios.push({ delegado: 'category', modelo: 'Category', id: d.id, slug: d.slug, campo, antes: actual ?? null, clase, despues: v.trim() })
  }
  return { cambios, valoresOrigen, conservados, yaEstan }
}
function resumir(cambios) {
  const porCampo = {}, porClase = {}, cats = new Set()
  for (const c of cambios) { porCampo[c.campo] = (porCampo[c.campo] || 0) + 1; porClase[c.clase] = (porClase[c.clase] || 0) + 1; cats.add(c.id) }
  return { porCampo, porClase, categorias: cats.size }
}
async function guardar(prisma, cambios, valorDe) {
  const porFila = new Map()
  for (const c of cambios) { if (!porFila.has(c.id)) porFila.set(c.id, { id: c.id, data: {} }); porFila.get(c.id).data[c.campo] = valorDe(c) }
  const lotes = [...porFila.values()]
  await prisma.$transaction(lotes.map(l => prisma.category.update({ where: { id: l.id }, data: l.data })))
  return lotes.length
}
function nombreRespaldo(dir) {
  const sello = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
  let f = path.join(dir, `respaldo-portadas-${sello}.json`)
  for (let k = 2; fs.existsSync(f); k++) f = path.join(dir, `respaldo-portadas-${sello}_${k}.json`)
  return f
}

async function run(prisma, argv, io = {}) {
  const log = io.log || console.log, dir = io.dir || __dirname
  const fetchImpl = io.fetch || (typeof fetch === 'function' ? fetch : null)
  if (io.nube === undefined) cargarEnvCloudinary(io.cwd || process.cwd())
  const nube = (io.nube !== undefined ? io.nube : process.env.CLOUDINARY_CLOUD_NAME || '').trim()
  const apiKey = (io.apiKey !== undefined ? io.apiKey : process.env.CLOUDINARY_API_KEY || '').trim()
  const apiSecret = (io.apiSecret !== undefined ? io.apiSecret : process.env.CLOUDINARY_API_SECRET || '').trim()
  const valor = (op) => { const i = argv.indexOf(op); return i >= 0 ? argv[i + 1] : undefined }
  const aplicar = argv.includes('--aplicar')

  if (argv.includes('--restaurar')) {
    const archivo = valor('--restaurar')
    if (!archivo || !fs.existsSync(archivo)) { log('No encuentro el archivo de respaldo: ' + (archivo || '(falta indicarlo)')); return { error: 'sin_archivo' } }
    const r = JSON.parse(fs.readFileSync(archivo, 'utf8'))
    try { const filas = await guardar(prisma, r.cambios, c => c.antes); log(`LISTO. Se restauraron ${r.cambios.length} portadas en ${filas} categorías, como estaban antes. (La imagen subida a Cloudinary no se borra.)`); return { restaurado: true, campos: r.cambios.length } }
    catch (e) { log('NO SE PUDO restaurar (no se cambió nada): ' + e.message); return { error: 'fallo' } }
  }
  if (!nube) { log('NO SE CAMBIÓ NADA. Falta CLOUDINARY_CLOUD_NAME en tu .env: hace falta para saber cuáles imágenes son tuyas.'); return { error: 'sin_nube' } }
  const categorias = await leerCategorias(prisma)
  let grupos = { hero: true, menu: true }
  if (argv.includes('--solo')) { const s = valor('--solo'); if (s === 'hero') grupos = { hero: true, menu: false }; else if (s === 'menu') grupos = { hero: false, menu: true }; else { log('NO SE CAMBIÓ NADA. --solo tiene que ser  hero  o  menu.'); return { error: 'solo_invalido' } } }
  const respetarPropios = argv.includes('--respetar-propios'), soloDirectas = argv.includes('--solo-directas')
  const aunque = argv.includes('--aunque-no-haya-video'), quitarVideo = argv.includes('--quitar-video'), unaSola = argv.includes('--una-sola-imagen')

  // ── Listar ──
  if (argv.includes('--listar')) {
    let conVideo = 0, conPortada = 0, sinPortada = 0, tuyas = 0; const usadas = {}
    for (const cat of categorias) for (const campo of camposDePortada(cat, { hero: true, menu: true }, nube)) {
      conVideo++; const cl = claseDePortada(cat[campo], nube)
      if (cl === 'vacia') sinPortada++; else { conPortada++; if (cl === 'tu') tuyas++; usadas[cat[campo].trim()] = (usadas[cat[campo].trim()] || 0) + 1 }
    }
    const L = ['PORTADAS DE LOS VIDEOS DE LAS CATEGORÍAS (solo lectura: no se cambió nada)', `Tu Cloudinary: ${nube}`, `Categorías: ${categorias.length}`, '']
    L.push(`Videos con portada posible (hero y tarjetas del menú): ${conVideo}   (con portada: ${conPortada}, sin portada: ${sinPortada}; portadas de TU Cloudinary: ${tuyas})`, 'Las portadas más usadas:')
    const top = Object.entries(usadas).sort((a, b) => b[1] - a[1]).slice(0, 10)
    if (!top.length) L.push('  (ninguna)')
    for (const [u, n] of top) L.push(`  - ${acortar(u)}   (x${n})`)
    L.push('', 'Siguiente paso: --archivo "C:\\ruta\\portada.jpg" (sube una imagen de tu PC) o --imagen "URL" (una que ya está en tu Cloudinary), junto con --slug.')
    log('\n' + L.join('\n') + '\n'); return { listado: true, conVideo, conPortada, sinPortada, tuyas }
  }

  // ── Propagar de una categoría a sus hijas ──
  if (argv.includes('--propagar-de')) {
    const choques = ['--archivo', '--imagen', '--slug', '--incluir-hijas', '--aunque-no-haya-video', '--quitar-video', '--una-sola-imagen'].filter(o => argv.includes(o))
    if (choques.length) { log('NO SE CAMBIÓ NADA. --propagar-de copia las portadas que YA tiene una categoría a sus hijas; no se combina con ' + choques.join(', ') + '.'); return { error: 'combinacion_invalida' } }
    const entrada = valor('--propagar-de')
    if (!entrada || /^--/.test(entrada)) { log('NO SE CAMBIÓ NADA. Falta el slug de la categoría de la que se copia:  --propagar-de women-ready-to-wear'); return { error: 'sin_origen' } }
    const rr = resolverSlug(entrada, categorias.map(c => c.slug))
    if (!rr.slug) { const l = [`NO SE CAMBIÓ NADA. No encontré la categoría «${rr.faltante}».`]; if (rr.sugerencias.length) l.push(`  Parecidos: ${rr.sugerencias.join(', ')}`); log('\n' + l.join('\n') + '\n'); return { error: 'slug_no_existe' } }
    const origen = categorias.find(c => c.slug === rr.slug)
    const desc = descendientes(categorias, [origen.id], soloDirectas), destinos = desc.map(d => d.cat)
    const plan = planearPropagacion(origen, destinos, grupos, respetarPropios, nube), res = resumir(plan.cambios)
    const L = [aplicar ? 'PROPAGAR LAS PORTADAS DE UNA CATEGORÍA A SUS HIJAS' : 'PROPAGAR LAS PORTADAS DE UNA CATEGORÍA A SUS HIJAS (VISTA PREVIA: no se cambió nada)', `Tu Cloudinary: ${nube}`]
    if (rr.nota) L.push(rr.nota)
    L.push(`Categoría de origen: ${origen.slug}`)
    const n1 = desc.filter(d => d.nivel === 1).length
    L.push(`Categorías que reciben (${soloDirectas ? 'solo hijas directas' : 'hijas, nietas y siguientes'}): ${destinos.length}${desc.length - n1 ? ` (${n1} directas y ${desc.length - n1} de niveles más abajo)` : ''}`)
    L.push(destinos.length ? '  ' + listaCorta(destinos.map(d => d.slug)) : '  (esa categoría no tiene hijas)')
    L.push('', plan.cambios.length === 0 ? 'No hay nada para cambiar con esas opciones.' : `SE CAMBIARÍAN ${plan.cambios.length} portadas en ${res.categorias} categorías:`)
    for (const [k, n] of Object.entries(res.porCampo).sort()) L.push(`  ${k.padEnd(18)} ${String(n).padStart(4)}`)
    if (plan.cambios.length) { L.push('  lo que hay hoy en esos campos:'); for (const [k, n] of Object.entries(res.porClase)) L.push(`    ${String(n).padStart(4)}  ${ETIQUETA[k]}`) }
    if (plan.yaEstan) L.push(`  Ya tenían esa portada: ${plan.yaEstan} (no se tocan).`)
    if (plan.conservados) L.push(`  Se conservan ${plan.conservados} portadas tuyas por --respetar-propios.`)
    L.push('  Solo se cambia la portada de lo que es un video en cada hija, y solo si el origen tiene portada en ese campo.')
    if (!aplicar || plan.cambios.length === 0) { if (!aplicar && plan.cambios.length) L.push('', 'NO SE CAMBIÓ NADA. Para aplicarlo, agregá --aplicar al mismo comando.'); log('\n' + L.join('\n') + '\n'); return { aplicado: false, cambios: plan.cambios.length, categorias: res.categorias, destinos: destinos.length } }
    const respaldo = nombreRespaldo(dir)
    fs.writeFileSync(respaldo, JSON.stringify({ fecha: new Date().toISOString(), propagadoDe: origen.slug, cambios: plan.cambios.map(({ delegado, modelo, id, slug, campo, antes }) => ({ delegado, modelo, id, slug, campo, antes })) }, null, 1))
    try { const filas = await guardar(prisma, plan.cambios, c => c.despues); L.push('', `LISTO. Se cambiaron ${plan.cambios.length} portadas en ${filas} categorías.`, `Respaldo: ${path.relative(process.cwd(), respaldo)}`, `Para deshacer:  node prisma/cambiar-portadas-categorias-v3.js --restaurar ${path.relative(process.cwd(), respaldo)}`); log('\n' + L.join('\n') + '\n'); return { aplicado: true, cambios: plan.cambios.length, categorias: filas, respaldo } }
    catch (e) { fs.rmSync(respaldo, { force: true }); L.push('', 'NO SE CAMBIÓ NADA: falló al guardar (' + e.message + '). Se deshizo todo.'); log('\n' + L.join('\n') + '\n'); return { error: 'fallo' } }
  }

  // ── Imagen elegida (archivo de tu PC o imagen que ya está en Cloudinary) ──
  const tieneArchivo = argv.includes('--archivo'), tieneImagen = argv.includes('--imagen')
  if (tieneArchivo && tieneImagen) { log('NO SE CAMBIÓ NADA. Usá --archivo (sube una imagen de tu PC) o --imagen (una que ya está en Cloudinary), pero no las dos.'); return { error: 'ambos' } }
  if (!tieneArchivo && !tieneImagen) { log('NO SE CAMBIÓ NADA. Indicá la imagen:  --archivo "C:\\ruta\\portada.jpg"  o  --imagen "URL"  (y --slug para elegir la categoría). También podés copiar las de otra categoría con --propagar-de.'); return { error: 'sin_imagen' } }
  if (unaSola && !grupos.hero) { log('NO SE CAMBIÓ NADA. --una-sola-imagen cambia el encabezado de la categoría: no se combina con --solo menu.'); return { error: 'una_sola_con_menu' } }
  if (respetarPropios && (quitarVideo || unaSola)) { log('NO SE CAMBIÓ NADA. --respetar-propios solo se combina con el modo de portada (no con --quitar-video ni --una-sola-imagen).'); return { error: 'respetar_con_quitar' } }
  if (soloDirectas && !argv.includes('--incluir-hijas')) { log('NO SE CAMBIÓ NADA. --solo-directas solo tiene sentido junto con --incluir-hijas (o con --propagar-de).'); return { error: 'solo_directas_sin_hijas' } }
  const carpeta = argv.includes('--carpeta') ? (valor('--carpeta') || '') : CARPETA
  if (!carpeta || /^--/.test(carpeta) || /[^A-Za-z0-9_\-\/]/.test(carpeta)) { log('NO SE CAMBIÓ NADA. --carpeta solo admite letras, números, guion, guion bajo y barra (por ejemplo eshi/portadas).'); return { error: 'carpeta_invalida' } }
  let slugs = null; const notas = [], faltantes = []
  if (argv.includes('--slug')) {
    const v = valor('--slug')
    if (!v || /^--/.test(v)) { log('NO SE CAMBIÓ NADA. Falta la lista de categorías en  --slug a,b,c'); return { error: 'slug_invalido' } }
    const existentes = categorias.map(c => c.slug); slugs = []
    for (const e of v.split(',').map(x => x.trim()).filter(Boolean)) { const r = resolverSlug(e, existentes); if (r.slug) { if (!slugs.includes(r.slug)) slugs.push(r.slug); if (r.nota) notas.push(r.nota) } else faltantes.push(r) }
    if (slugs.length === 0) { const l = ['NO SE CAMBIÓ NADA (y no se subió nada). No encontré ninguna categoría con ' + (faltantes.length > 1 ? 'esos slug' : 'ese slug') + ': ' + faltantes.map(f => '«' + f.faltante + '»').join(', ')]; for (const f of faltantes) if (f.sugerencias.length) l.push(`  Parecidos a «${f.faltante}»: ${f.sugerencias.join(', ')}`); l.push('  El slug es el nombre corto de la categoría, sin idioma ni /collections/ (por ejemplo new-for-her).'); log('\n' + l.join('\n') + '\n'); return { error: 'slug_no_existe' } }
    if (argv.includes('--incluir-hijas')) {
      const raices = categorias.filter(c => slugs.includes(c.slug)).map(c => c.id)
      const nuevas = descendientes(categorias, raices, soloDirectas).map(d => d.cat.slug).filter(h => !slugs.includes(h))
      if (nuevas.length) { notas.push(`Con --incluir-hijas se suman ${nuevas.length} categorías ${soloDirectas ? 'hijas directas' : 'hijas, nietas y siguientes'}: ${listaCorta(nuevas)}`); slugs.push(...nuevas) } else notas.push('Con --incluir-hijas: esas categorías no tienen hijas, se aplica solo a ellas.')
    }
  } else if (!aplicar) notas.push('AVISO: sin --slug se cambian las portadas de TODAS las categorías.')

  let formato = null
  if (argv.includes('--entregar-como')) {
    const f = (valor('--entregar-como') || '').toLowerCase()
    if (!FORMATOS_ENTREGA.includes(f)) { log('NO SE CAMBIÓ NADA. --entregar-como tiene que ser  jpg, png o webp  (por ejemplo --entregar-como jpg).'); return { error: 'formato_invalido' } }
    formato = f === 'jpeg' ? 'jpg' : f
  }
  let imagen, archivo = null
  if (tieneImagen) { const m = validarImagen(valor('--imagen'), nube); if (m) { log('NO SE CAMBIÓ NADA. ' + m); return { error: 'imagen_invalida' } } imagen = formato ? conFormato(valor('--imagen'), formato) : valor('--imagen') }
  else {
    archivo = revisarArchivo(valor('--archivo'), io.maxMB || MAX_MB)
    if (archivo.error) { log('NO SE CAMBIÓ NADA. ' + archivo.error); return { error: 'archivo_invalido' } }
    if (aplicar && (!apiKey || !apiSecret)) { log('NO SE CAMBIÓ NADA. Para subir la imagen hacen falta CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en tu .env (las mismas que usa tu panel de administración).'); return { error: 'sin_credenciales' } }
    imagen = `https://res.cloudinary.com/${nube}/image/upload/<se-conoce-al-subir>`
  }
  const comprobarOn = !argv.includes('--sin-comprobar') && !!fetchImpl
  const plan0 = planear(categorias, { imagen, slugs, grupos, respetarPropios, nube, aunque, quitarVideo, unaSola }), res0 = resumirV2(plan0.cambios, imagen)
  const L = [aplicar ? 'CAMBIAR LAS PORTADAS DE LOS VIDEOS' : 'CAMBIAR LAS PORTADAS DE LOS VIDEOS (VISTA PREVIA: no se subió ni se cambió nada)', `Tu Cloudinary: ${nube}`]
  const modo = unaSola ? 'UNA SOLA IMAGEN en el encabezado (se quitan los videos y se vacía el segundo espacio)' : quitarVideo ? 'QUITAR EL VIDEO y dejar la imagen' : aunque ? 'portada también donde NO hay video' : 'portada solo donde hay video'
  L.push(`Alcance: ${slugs ? 'categorías ' + listaCorta(slugs) : 'todas las categorías'} (${plan0.consideradas}), ${argv.includes('--solo') ? valor('--solo') : 'hero y menu'}${respetarPropios ? ', respetando las que ya son tuyas' : ''}`, `Modo: ${modo}`)
  for (const n of notas) L.push(n)
  for (const f of faltantes) L.push(`AVISO: no encontré la categoría «${f.faltante}»${f.sugerencias.length ? ' (parecidos: ' + f.sugerencias.join(', ') + ')' : ''}. Se sigue con las demás.`)
  L.push('')
  if (archivo) {
    L.push(`Archivo de tu PC: ${path.basename(archivo.ruta)}  (${mb(archivo.bytes)} MB)`, `    se subiría a tu Cloudinary en la carpeta "${carpeta}" con el nombre "${archivo.nombre}"`)
    if (archivo.bytes > AVISO_MB * 1000000) L.push(`    AVISO: pesa más de ${AVISO_MB} MB: una portada tiene que cargar rápido, conviene achicarla.`)
    if (formato) L.push(`    se guardará en la base la dirección de la misma imagen convertida a ${formato}${esAvif(archivo.ruta) ? ' (el original .avif queda subido igual)' : ''}`)
    else if (esAvif(archivo.ruta)) L.push('    ' + AVISO_AVIF)
  } else {
    L.push(`Imagen elegida: ${imagen}`)
    if (formato) L.push(`    (convertida a ${formato} a partir de: ${valor('--imagen')})`)
    else if (esAvif(imagen)) L.push('    ' + AVISO_AVIF)
    if (comprobarOn) { const c = await comprobar(imagen, fetchImpl); L.push(lineasComprobacion(c)); if (!c.ok && aplicar) { L.push('', 'NO SE CAMBIÓ NADA: la imagen elegida no responde bien. Abrila en el navegador, corregí la dirección y volvé a intentar (o usá --sin-comprobar si estás seguro).'); log('\n' + L.join('\n') + '\n'); return { error: 'imagen_no_responde' } } } else L.push('    comprobación omitida')
  }
  L.push('', plan0.cambios.length === 0 ? 'No hay nada para cambiar en la base con esas opciones.' + (aunque || quitarVideo || unaSola ? '' : ' (Por defecto solo se cambia la portada de lo que es un video; con --aunque-no-haya-video también donde no lo hay.)') : `SE CAMBIARÍAN ${plan0.cambios.length} campos en ${res0.categorias} categorías:`)
  for (const l of lineasResumen(res0, plan0)) L.push(l)
  if (!aplicar) { if (plan0.cambios.length || archivo) L.push('', 'NO SE CAMBIÓ NADA. Para ' + (archivo ? 'subir la imagen y aplicar el cambio' : 'aplicarlo') + ', agregá --aplicar al mismo comando.'); log('\n' + L.join('\n') + '\n'); return { aplicado: false, cambios: plan0.cambios.length, categorias: res0.categorias, archivo: !!archivo } }
  if (archivo && plan0.cambios.length === 0) { L.push('', 'NO SE SUBIÓ NADA NI SE CAMBIÓ NADA: con esas opciones no hay nada para cambiar. Revisá --slug, --solo y las opciones de modo.'); log('\n' + L.join('\n') + '\n'); return { error: 'nada_que_cambiar' } }

  if (archivo) {
    let cloud = io.cloudinary
    if (!cloud) { cloud = require('cloudinary').v2; cloud.config({ cloud_name: nube, api_key: apiKey, api_secret: apiSecret }) }
    L.push('', `Subiendo ${path.basename(archivo.ruta)} (${mb(archivo.bytes)} MB) a Cloudinary`)
    let sub
    try { sub = await cloud.uploader.upload(archivo.ruta, { resource_type: 'image', folder: carpeta, public_id: archivo.nombre, overwrite: false, unique_filename: false, use_filename: false, timeout: 600000 }) }
    catch (e) { L.push('', 'NO SE CAMBIÓ NADA: falló la subida a Cloudinary: ' + limpiarError(e, [apiSecret, apiKey]), '  Revisá CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en tu .env, y tu conexión.'); log('\n' + L.join('\n') + '\n'); return { error: 'subida_fallida' } }
    if (!sub || !sub.secure_url || (sub.resource_type && sub.resource_type !== 'image')) { L.push('', 'NO SE CAMBIÓ NADA: Cloudinary no devolvió una imagen válida.'); log('\n' + L.join('\n') + '\n'); return { error: 'subida_invalida' } }
    imagen = formato ? conFormato(sub.secure_url, formato) : sub.secure_url
    L.push(`    ${sub.existing ? 'Ya estaba subida: se usa la que existe' : 'Subida'}: ${sub.secure_url}`)
    if (formato) L.push(`    se usa la dirección convertida a ${formato}: ${imagen}`)
    if (comprobarOn) { const c = await comprobar(imagen, fetchImpl); L.push(lineasComprobacion(c)); if (!c.ok) { L.push('', 'NO SE CAMBIÓ NADA EN LA BASE: la imagen se subió pero todavía no responde bien. Esperá un minuto y repetí con:  --imagen "' + imagen + '"'); log('\n' + L.join('\n') + '\n'); return { error: 'imagen_no_responde', url: imagen } } }
  }
  const plan = planear(categorias, { imagen, slugs, grupos, respetarPropios, nube, aunque, quitarVideo, unaSola }), res = resumirV2(plan.cambios, imagen)
  if (plan.cambios.length === 0) { L.push('', 'No hay nada para cambiar en la base: todo ya está como se pidió o no hay videos.'); log('\n' + L.join('\n') + '\n'); return { aplicado: true, cambios: 0, url: imagen } }
  const respaldo = nombreRespaldo(dir)
  fs.writeFileSync(respaldo, JSON.stringify({ fecha: new Date().toISOString(), imagen, cambios: plan.cambios.map(({ delegado, modelo, id, slug, campo, antes }) => ({ delegado, modelo, id, slug, campo, antes })) }, null, 1))
  try { const filas = await guardar(prisma, plan.cambios, c => c.despues); L.push('', `LISTO. Se cambiaron ${plan.cambios.length} campos en ${filas} categorías.`, `Imagen usada: ${imagen}`, `Respaldo: ${path.relative(process.cwd(), respaldo)}`, `Para deshacer:  node prisma/cambiar-portadas-categorias-v3.js --restaurar ${path.relative(process.cwd(), respaldo)}`); log('\n' + L.join('\n') + '\n'); return { aplicado: true, cambios: plan.cambios.length, categorias: filas, respaldo, url: imagen } }
  catch (e) { fs.rmSync(respaldo, { force: true }); L.push('', 'NO SE CAMBIÓ NADA EN LA BASE: falló al guardar (' + e.message + '). Se deshizo todo.', `La imagen quedó subida en Cloudinary; para reintentar sin subirla de nuevo:  --imagen "${imagen}"`); log('\n' + L.join('\n') + '\n'); return { error: 'fallo', url: imagen } }
}

module.exports = { run, conFormato, esAvif, cambiosDeCategoria, resumirV2, planear, planearPropagacion, camposDePortada, claseDePortada, validarImagen, revisarArchivo, resolverSlug, descendientes, limpiarError, cargarEnvCloudinary }

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  run(prisma, process.argv.slice(2)).catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
}
