// VIDEOS E IMÁGENES DE PRODUCTOS: sube archivos de tu PC a tu Cloudinary y los registra en los productos (tabla ProductImage).
//
// NOVEDADES DE LA VERSIÓN 2
//   - La vista previa AVISA cuando el producto ya tiene video (o imágenes) en esos colores y que se CONSERVAN: lo nuevo se agrega al lado, no lo reemplaza.
//     Para reemplazar hay que agregar --reemplazar.
//   - Con --reemplazar, lo nuevo ocupa el LUGAR de lo que reemplaza en la galería (si el video viejo era el tercero, el nuevo queda tercero), en lugar de ir al final.
//   - Si hay más archivos nuevos que filas reemplazadas, se saltean las posiciones que ya están ocupadas para no repetir posición.
//
// Cómo guarda tu sitio los medios de un producto: cada imagen es una fila de ProductImage con su color (texto) y su posición. Un VIDEO es una fila de imagen con
// videoUrl: su url es la PORTADA del video. La galería del producto muestra solo las filas cuyo color es IGUAL, letra por letra, al color elegido, ordenadas por posición.
// «Color 1, 2, 3» de un producto = los colores de sus variantes, en el mismo orden que usa el sitio (alfabético). La vista previa muestra el nombre real de cada uno.
//
// ELEGIR PRODUCTOS (obligatorio uno de los dos):
//   --producto slug[,slug2]       uno o varios productos por slug (también se entiende la ruta de la página: en/product/slug)
//   --categoria slug[,slug2]      todos los productos de esas categorías
//        --incluir-hijas             y los de todas sus categorías hijas, nietas y siguientes
//        --ignorar-categorias a,b    salta esas categorías Y TODAS sus descendientes (hace falta --incluir-hijas)
//   --limite N                    solo los primeros N productos, por orden de slug (para probar de a poco)
// ELEGIR QUÉ GRABAR (obligatorio uno de los dos):
//   VIDEO:     --video-archivo "ruta"  sube un video de tu PC  |  --video "URL"  usa uno que YA está en tu Cloudinary
//              --portada-archivo "ruta" | --portada "URL"   portada del video (por defecto: el primer fotograma del propio video)
//              --color N|Nombre   (repetible) en qué colores va el video; por defecto, en TODOS los colores del producto
//   IMÁGENES:  --color1 "ruta" --color2 "ruta" --color3 "ruta" (hasta --color9). Cada opción se puede repetir para varias imágenes del mismo color.
//              Cada valor es un archivo de tu PC o una URL de una imagen que YA está en tu Cloudinary.
//              --colores "A,B,C"  (solo con --producto) fija qué colores son color1, color2, color3 (nombres exactos de sus variantes)
//              --entregar-como jpg|png|webp   guarda la dirección de la misma imagen convertida (útil con .avif)
// OTRAS:
//   --primera      las filas nuevas van ANTES de las que ya hay (por defecto, después)
//   --reemplazar   borra las filas del mismo tipo en esos colores (imágenes: las que no son video; video: las que son video) y las nuevas ocupan su lugar. Los archivos de Cloudinary NO se borran.
//   --carpeta "eshi/productos"   carpeta de Cloudinary donde se sube (por defecto eshi/productos para imágenes y eshi/videos para videos)
//   --sin-comprobar   no consulta si lo subido carga
//   --aplicar         sube y cambia de verdad (sin esto es una VISTA PREVIA: no sube ni cambia nada)
//   --listar          con los productos elegidos, muestra sus colores (en orden) y cuántas imágenes y videos tiene cada color. No cambia nada.
//   --restaurar "respaldo"   deshace: borra las filas creadas y vuelve a crear las borradas. Respaldo: prisma/respaldo-productos-AAAAMMDDHHMMSS.json
//
// Las filas que crea este script NO llevan cloudinaryPublicId a propósito: varios productos pueden compartir un mismo archivo, y si la fila lo llevara, al editar un producto en el
// panel de administración se destruiría el archivo en Cloudinary y se romperían los demás productos.
// Si tu sitio local usa la base de Neon, esto modifica PRODUCCIÓN. Por eso hay vista previa y respaldo.

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const IMG_EXT = /\.(jpe?g|png|webp|avif)$/i
const VID_EXT = /\.(mp4|webm|mov|m4v)$/i
const MAX_IMG_MB = 10, MAX_VID_MB = 100, AVISO_IMG_MB = 1, AVISO_VID_MB = 15
const FORMATOS_ENTREGA = ['jpg', 'jpeg', 'png', 'webp']
const NUM_COLORES = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const BOOLEANAS = new Set(['--incluir-hijas', '--primera', '--reemplazar', '--sin-comprobar', '--aplicar', '--listar'])
const CON_VALOR = new Set(['--producto', '--categoria', '--ignorar-categorias', '--limite', '--video-archivo', '--video', '--portada-archivo', '--portada', '--color', '--colores', '--entregar-como', '--carpeta', '--restaurar', ...NUM_COLORES.map(n => '--color' + n)])

const mb = (b) => (b / 1000000).toFixed(1)
const noVacio = (v) => typeof v === 'string' && v.trim() !== ''
function partes(url) { try { const u = new URL(url); return { host: u.hostname.toLowerCase(), ruta: u.pathname } } catch (_) { return null } }
function esMio(url, nube) { const p = partes(url); return !!p && p.host === 'res.cloudinary.com' && !!nube && p.ruta.split('/')[1] === nube }
function listaCorta(l, max = 10) { return l.slice(0, max).join(', ') + (l.length > max ? ` y ${l.length - max} más` : '') }
function limpiarError(e, secretos) { let m = String((e && (e.message || e.error?.message)) || e || 'error desconocido'); for (const s of secretos) if (s && s.length > 3) m = m.split(s).join('***'); return m }
function conFormato(url, fmt) { try { const u = new URL(url); const m = /\.(jpe?g|png|webp|avif|gif)$/i.exec(u.pathname); if (!m) return url; u.pathname = u.pathname.slice(0, m.index) + '.' + fmt; return u.toString() } catch (_) { return url } }
/** Portada de un video de Cloudinary: el primer fotograma, como imagen JPG (se pide cambiando la extensión y agregando el desplazamiento de inicio so_0) */
function portadaDeVideo(urlVideo) { try { const u = new URL(urlVideo); if (!/\/video\/upload\//.test(u.pathname)) return null; u.pathname = u.pathname.replace('/video/upload/', '/video/upload/so_0/').replace(/\.[A-Za-z0-9]+$/, '.jpg'); return u.toString() } catch (_) { return null } }
function nombreCloudinary(archivo, hash8) { const base = path.basename(archivo).replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'medio'; return `${base}-${hash8}` }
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

/** Lee las opciones. Rechaza las desconocidas y las que sobran (por ejemplo una ruta con espacios sin comillas). */
function leerOpciones(argv) {
  const o = { valores: {}, bool: new Set() }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) return { error: `Sobra este texto: «${a}». Si es una ruta con espacios, ponela ENTRE COMILLAS DOBLES RECTAS (por ejemplo "C:\\mis fotos\\a.jpg").` }
    if (BOOLEANAS.has(a)) { o.bool.add(a); continue }
    if (!CON_VALOR.has(a)) return { error: `No conozco la opción ${a}. Revisá cómo está escrita.` }
    const v = argv[i + 1]
    if (v === undefined || v.startsWith('--')) return { error: `Falta el valor de ${a}.` }
    ;(o.valores[a] = o.valores[a] || []).push(v); i++
  }
  return { o }
}

/** Interpreta un slug: exacto o con la ruta de la página (es|en)/product(s)/slug. */
function resolverSlug(entrada, existentes, prefijos) {
  const crudo = String(entrada || '').trim()
  const sinBarras = crudo.replace(/^https?:\/\/[^/]+/i, '').split(/[?#]/)[0].replace(/^\/+|\/+$/g, '')
  const cand = []; const ag = (c) => { if (c && !cand.includes(c)) cand.push(c) }
  ag(crudo); ag(sinBarras)
  for (const p of prefijos) { ag(sinBarras.replace(new RegExp('^(es|en)\\/' + p + '\\/', 'i'), '')); ag(sinBarras.replace(new RegExp('^' + p + '\\/', 'i'), '')) }
  for (const c of cand) if (existentes.includes(c)) return c === crudo ? { slug: c } : { slug: c, nota: `Interpreté «${crudo}» como «${c}».` }
  const ultimo = (sinBarras.split('/').filter(Boolean).pop() || crudo).toLowerCase()
  const parecidos = existentes.filter(e => ultimo && (e.toLowerCase().includes(ultimo) || ultimo.includes(e.toLowerCase())))
  parecidos.sort((a, b) => (Number(b.toLowerCase().includes(ultimo)) - Number(a.toLowerCase().includes(ultimo))) || (Math.abs(a.length - ultimo.length) - Math.abs(b.length - ultimo.length)))
  return { faltante: crudo, sugerencias: parecidos.slice(0, 6) }
}
function descendientes(categorias, idsRaiz) {
  const hijos = new Map()
  for (const c of categorias) if (c.parentId) { if (!hijos.has(c.parentId)) hijos.set(c.parentId, []); hijos.get(c.parentId).push(c) }
  const visto = new Set(idsRaiz), lista = []; let frontera = [...idsRaiz]
  while (frontera.length) { const sig = []; for (const id of frontera) for (const h of hijos.get(id) || []) { if (visto.has(h.id)) continue; visto.add(h.id); lista.push(h); sig.push(h.id) } frontera = sig }
  return lista
}

/** Colores de un producto: los de sus variantes, sin repetir, en el orden recibido (la consulta usa el mismo orden que el sitio). Sin colores: un único espacio sin color. */
function coloresDe(producto) {
  const l = [...new Set((producto.variants || []).map(v => v.color).filter(Boolean))]
  return l.length ? { colores: l, sinColores: false } : { colores: [null], sinColores: true }
}
const nombreColor = (c) => (c === null ? '(sin color)' : c)
const mismoColor = (a, b) => (a ?? null) === (b ?? null)

/** Plan de un producto: filas a crear y a borrar */
function planearProducto(producto, contenido, o) {
  const coincide = contenido.coincide || ((a, b) => a === b)
  const { colores, sinColores } = coloresDe(producto)
  const crear = [], borrar = [], mapa = [], saltados = [], yaEstan = [], conservan = []
  const objetivos = []   // { indice (1-based), color, urls[] }
  if (contenido.tipo === 'imagenes') {
    const nombres = o.coloresFijos
    for (const n of contenido.indices) {
      const color = nombres ? nombres[n - 1] : colores[n - 1]
      if (nombres ? nombres[n - 1] === undefined : colores[n - 1] === undefined) { saltados.push(`color${n}`); continue }
      objetivos.push({ indice: n, color, urls: contenido.urlsPorIndice[n] })
    }
  } else {
    const elegidos = contenido.coloresVideo   // null = todos
    colores.forEach((c, i) => {
      if (elegidos && !elegidos.some(e => (typeof e === 'number' ? e === i + 1 : e === c))) return
      objetivos.push({ indice: i + 1, color: c, urls: [contenido.videoUrl] })
    })
    if (elegidos) for (const e of elegidos) if (typeof e === 'number' ? e > colores.length : !colores.includes(e)) saltados.push(typeof e === 'number' ? `color${e}` : e)
  }
  for (const ob of objetivos) {
    const existentes = (producto.images || []).filter(i => mismoColor(i.color, ob.color))
    const delTipo = existentes.filter(i => contenido.tipo === 'video' ? !!i.videoUrl : !i.videoUrl)
    const clave = (i) => (contenido.tipo === 'video' ? i.videoUrl : i.url)
    const aBorrar = o.reemplazar ? delTipo.filter(i => !ob.urls.some(u => coincide(u, clave(i)))) : []
    const quedan = existentes.filter(i => !aBorrar.includes(i))
    const nuevas = ob.urls.filter(u => !delTipo.some(i => coincide(u, clave(i))))
    for (const u of ob.urls) if (delTipo.some(i => coincide(u, clave(i)))) yaEstan.push(`${nombreColor(ob.color)}`)
    // lo que YA hay del mismo tipo y NO se reemplaza queda al lado de lo nuevo (sirve para avisarlo en la vista previa)
    const conservadas = o.reemplazar ? 0 : delTipo.filter(i => !ob.urls.some(u => coincide(u, clave(i)))).length
    if (nuevas.length && conservadas) conservan.push({ color: ob.color, cantidad: conservadas })
    const posiciones = quedan.map(i => i.position)
    // dónde van las filas nuevas: --primera = antes de todo; --reemplazar = en el lugar de lo que reemplazan; si no, al final
    const inicio = o.primera ? (posiciones.length ? Math.min(...posiciones) : 0) - nuevas.length
      : (o.reemplazar && aBorrar.length) ? Math.min(...aBorrar.map(i => i.position))
      : (posiciones.length ? Math.max(...posiciones) + 1 : 0)
    const ocupadas = new Set(posiciones); let pos = inicio
    for (const u of nuevas) { while (ocupadas.has(pos)) pos++; ocupadas.add(pos); crear.push({ productId: producto.id, url: contenido.tipo === 'video' ? contenido.portadaUrl : u, alt: null, position: pos, color: ob.color, cloudinaryPublicId: null, videoUrl: contenido.tipo === 'video' ? u : null }); pos++ }
    for (const i of aBorrar) borrar.push(i)
    mapa.push({ indice: ob.indice, color: ob.color, crear: nuevas.length, borrar: aBorrar.length })
  }
  return { producto, crear, borrar, mapa, saltados, yaEstan, sinColores, colores, conservan }
}

function nombreRespaldo(dir) {
  const sello = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
  let f = path.join(dir, `respaldo-productos-${sello}.json`)
  for (let k = 2; fs.existsSync(f); k++) f = path.join(dir, `respaldo-productos-${sello}_${k}.json`)
  return f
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

/** Revisa un archivo de tu PC. */
function revisarArchivo(ruta, tipo, maxMB) {
  if (!fs.existsSync(ruta)) return { error: `No encuentro el archivo: ${ruta}` }
  const st = fs.statSync(ruta)
  if (!st.isFile()) return { error: `Eso no es un archivo: ${ruta}` }
  if (tipo === 'video' ? !VID_EXT.test(ruta) : !IMG_EXT.test(ruta)) return { error: `El archivo tiene que ser ${tipo === 'video' ? 'un video: .mp4, .webm, .mov o .m4v' : 'una imagen: .jpg, .jpeg, .png, .webp o .avif'}: ${path.basename(ruta)}` }
  if (st.size < (tipo === 'video' ? 50 : 1) * 1000) return { error: `El archivo pesa solo ${st.size} bytes, no parece válido: ${path.basename(ruta)}` }
  if (st.size > maxMB * 1000000) return { error: `${path.basename(ruta)} pesa ${mb(st.size)} MB y el máximo es ${maxMB} MB.` }
  const hash8 = crypto.createHash('sha1').update(fs.readFileSync(ruta)).digest('hex').slice(0, 8)
  return { ruta, tipo, bytes: st.size, hash8, nombre: nombreCloudinary(ruta, hash8) }
}

async function leerProductos(prisma, where, limite) {
  const args = { where, select: { id: true, slug: true, name: true, categoryId: true, variants: { select: { color: true }, orderBy: [{ color: 'asc' }, { size: 'asc' }] }, images: { select: { id: true, productId: true, url: true, alt: true, position: true, color: true, cloudinaryPublicId: true, videoUrl: true }, orderBy: { position: 'asc' } } }, orderBy: { slug: 'asc' } }
  if (limite) args.take = limite
  return prisma.product.findMany(args)
}

async function run(prisma, argv, io = {}) {
  const log = io.log || console.log, dir = io.dir || __dirname
  const fetchImpl = io.fetch || (typeof fetch === 'function' ? fetch : null)
  if (io.nube === undefined) cargarEnvCloudinary(io.cwd || process.cwd())
  const nube = (io.nube !== undefined ? io.nube : process.env.CLOUDINARY_CLOUD_NAME || '').trim()
  const apiKey = (io.apiKey !== undefined ? io.apiKey : process.env.CLOUDINARY_API_KEY || '').trim()
  const apiSecret = (io.apiSecret !== undefined ? io.apiSecret : process.env.CLOUDINARY_API_SECRET || '').trim()
  const salir = (msg, error) => { log('NO SE CAMBIÓ NADA. ' + msg); return { error } }

  const leido = leerOpciones(argv)
  if (leido.error) return salir(leido.error, 'opcion_invalida')
  const { o: op } = leido
  const val = (k) => (op.valores[k] || [])[0]
  const aplicar = op.bool.has('--aplicar')

  // ── Restaurar ──
  if (op.valores['--restaurar']) {
    const archivo = val('--restaurar')
    if (!fs.existsSync(archivo)) { log('No encuentro el archivo de respaldo: ' + archivo); return { error: 'sin_archivo' } }
    const r = JSON.parse(fs.readFileSync(archivo, 'utf8'))
    try {
      await prisma.$transaction([prisma.productImage.deleteMany({ where: { id: { in: r.creadas || [] } } }), prisma.productImage.createMany({ data: r.borradas || [], skipDuplicates: true })])
      log(`LISTO. Se borraron ${(r.creadas || []).length} filas creadas y se volvieron a crear ${(r.borradas || []).length} filas borradas. (Los archivos subidos a Cloudinary no se borran.)`)
      return { restaurado: true, creadas: (r.creadas || []).length, borradas: (r.borradas || []).length }
    } catch (e) { log('NO SE PUDO restaurar (no se cambió nada): ' + e.message); return { error: 'fallo' } }
  }

  // ── Validaciones de opciones (todas antes de tocar nada) ──
  if (!nube) return salir('Falta CLOUDINARY_CLOUD_NAME en tu .env.', 'sin_nube')
  const tieneProducto = !!op.valores['--producto'], tieneCategoria = !!op.valores['--categoria']
  if (tieneProducto === tieneCategoria) return salir('Elegí los productos con  --producto slug  o con  --categoria slug  (uno de los dos).', 'seleccion')
  const incluirHijas = op.bool.has('--incluir-hijas')
  if (op.valores['--ignorar-categorias'] && !(tieneCategoria && incluirHijas)) return salir('--ignorar-categorias solo se usa con --categoria y --incluir-hijas.', 'ignorar_sin_hijas')
  if (incluirHijas && !tieneCategoria) return salir('--incluir-hijas solo se usa con --categoria.', 'hijas_sin_categoria')
  let limite = null
  if (op.valores['--limite']) { limite = Number(val('--limite')); if (!Number.isInteger(limite) || limite < 1) return salir('--limite tiene que ser un número entero mayor que 0.', 'limite') }
  const indices = NUM_COLORES.filter(n => op.valores['--color' + n])
  const tieneVideo = !!(op.valores['--video-archivo'] || op.valores['--video'])
  if (tieneVideo && indices.length) return salir('Elegí video (--video-archivo o --video) O imágenes por color (--color1, --color2, --color3), no los dos en el mismo comando.', 'mezcla')
  if (op.valores['--video-archivo'] && op.valores['--video']) return salir('Usá --video-archivo (sube uno de tu PC) o --video (uno que ya está en Cloudinary), no los dos.', 'ambos')
  if (op.valores['--portada-archivo'] && op.valores['--portada']) return salir('Usá --portada-archivo o --portada, no las dos.', 'ambos')
  if (!op.bool.has('--listar') && !tieneVideo && !indices.length) return salir('Indicá qué grabar: un video (--video-archivo "ruta" o --video "URL") o imágenes por color (--color1 "ruta" --color2 "ruta" --color3 "ruta"). Para ver los colores de los productos usá --listar.', 'sin_contenido')
  if (!tieneVideo && (op.valores['--portada-archivo'] || op.valores['--portada'] || op.valores['--color'])) return salir('--portada, --portada-archivo y --color solo se usan con un video.', 'solo_video')
  if (tieneVideo && (op.valores['--colores'] || op.valores['--entregar-como'])) return salir('--colores y --entregar-como solo se usan con imágenes por color.', 'solo_imagenes')
  if (op.valores['--colores'] && !tieneProducto) return salir('--colores solo se usa con --producto (cada producto tiene sus propios colores).', 'colores_sin_producto')
  let formato = null
  if (op.valores['--entregar-como']) { const f = val('--entregar-como').toLowerCase(); if (!FORMATOS_ENTREGA.includes(f)) return salir('--entregar-como tiene que ser jpg, png o webp.', 'formato'); formato = f === 'jpeg' ? 'jpg' : f }
  const carpetaImg = op.valores['--carpeta'] ? val('--carpeta') : 'eshi/productos', carpetaVid = op.valores['--carpeta'] ? val('--carpeta') : 'eshi/videos'
  if (/[^A-Za-z0-9_\-\/]/.test(carpetaImg)) return salir('--carpeta solo admite letras, números, guion, guion bajo y barra.', 'carpeta')
  let coloresVideo = null
  if (op.valores['--color']) coloresVideo = op.valores['--color'].map(v => (/^\d+$/.test(v) ? Number(v) : v))

  // ── Contenido: archivos de tu PC (se revisan acá) y direcciones que ya están en Cloudinary ──
  const archivos = []   // { ruta, tipo, ... }  únicos por ruta
  const pedirArchivo = (ruta, tipo) => { let a = archivos.find(x => x.ruta === ruta && x.tipo === tipo); if (!a) { const r = revisarArchivo(ruta, tipo, tipo === 'video' ? MAX_VID_MB : MAX_IMG_MB); if (r.error) return { error: r.error }; a = r; archivos.push(a) } return { a } }
  const contenido = { tipo: tieneVideo ? 'video' : 'imagenes', indices }
  const marcas = {}   // marcador provisional -> archivo
  let n = 0
  const marcador = (a) => { const m = `<subida-${a.nombre}>`; marcas[m] = a; return m }
  if (contenido.tipo === 'imagenes') {
    contenido.urlsPorIndice = {}
    for (const i of indices) {
      contenido.urlsPorIndice[i] = []
      for (const v of op.valores['--color' + i]) {
        if (/^https?:\/\//i.test(v)) {
          if (!esMio(v, nube) || !/\/image\/upload\//.test(partes(v)?.ruta || '')) return salir(`--color${i}: la dirección tiene que ser una imagen de TU Cloudinary (res.cloudinary.com/${nube}/image/upload/<archivo>). ${v}`, 'direccion_invalida')
          contenido.urlsPorIndice[i].push(formato ? conFormato(v, formato) : v)
        } else { const r = pedirArchivo(v, 'imagen'); if (r.error) return salir(`--color${i}: ${r.error}`, 'archivo_invalido'); contenido.urlsPorIndice[i].push(marcador(r.a)) }
      }
    }
  } else {
    if (op.valores['--video']) { const v = val('--video'); if (!esMio(v, nube) || !/\/video\/upload\//.test(partes(v)?.ruta || '')) return salir('--video tiene que ser un video de TU Cloudinary (res.cloudinary.com/' + nube + '/video/upload/<archivo>).', 'direccion_invalida'); contenido.videoUrl = v }
    else { const r = pedirArchivo(val('--video-archivo'), 'video'); if (r.error) return salir('--video-archivo: ' + r.error, 'archivo_invalido'); contenido.videoUrl = marcador(r.a) }
    contenido.coloresVideo = coloresVideo
    if (op.valores['--portada']) { const v = val('--portada'); if (!esMio(v, nube) || !/\/image\/upload\//.test(partes(v)?.ruta || '')) return salir('--portada tiene que ser una imagen de TU Cloudinary (res.cloudinary.com/' + nube + '/image/upload/<archivo>).', 'direccion_invalida'); contenido.portadaUrl = v }
    else if (op.valores['--portada-archivo']) { const r = pedirArchivo(val('--portada-archivo'), 'imagen'); if (r.error) return salir('--portada-archivo: ' + r.error, 'archivo_invalido'); contenido.portadaUrl = marcador(r.a) }
    else contenido.portadaUrl = '<primer-fotograma-del-video>'
  }
  // Antes de subir no se conoce la dirección real (Cloudinary agrega un número de versión). Un archivo YA subido se reconoce por su carpeta y su nombre con huella del contenido.
  contenido.coincide = (nueva, existente) => {
    if (nueva === existente) return true
    const a = marcas[nueva]; if (!a || typeof existente !== 'string') return false
    return existente.includes(`/${a.tipo === 'video' ? carpetaVid : carpetaImg}/${a.nombre}.`)
  }
  if (aplicar && archivos.length && (!apiKey || !apiSecret)) return salir('Para subir archivos hacen falta CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en tu .env.', 'sin_credenciales')

  // ── Elegir productos ──
  const notas = [], avisos = []
  let where, descripcion
  if (tieneProducto) {
    const todos = (await prisma.product.findMany({ select: { slug: true } })).map(p => p.slug)
    const slugs = []
    for (const e of val('--producto').split(',').map(x => x.trim()).filter(Boolean)) {
      const r = resolverSlug(e, todos, ['product', 'products'])
      if (r.slug) { if (!slugs.includes(r.slug)) slugs.push(r.slug); if (r.nota) notas.push(r.nota) }
      else { const l = [`No encontré el producto «${r.faltante}».`]; if (r.sugerencias.length) l.push(`  Parecidos: ${r.sugerencias.join(', ')}`); return salir(l.join('\n'), 'producto_no_existe') }
    }
    where = { slug: { in: slugs } }; descripcion = `producto${slugs.length > 1 ? 's' : ''} ${listaCorta(slugs)}`
  } else {
    const cats = await prisma.category.findMany({ select: { id: true, slug: true, parentId: true } })
    const existentes = cats.map(c => c.slug), raices = []
    for (const e of val('--categoria').split(',').map(x => x.trim()).filter(Boolean)) {
      const r = resolverSlug(e, existentes, ['collections'])
      if (r.slug) { const c = cats.find(x => x.slug === r.slug); if (!raices.includes(c)) raices.push(c); if (r.nota) notas.push(r.nota) }
      else { const l = [`No encontré la categoría «${r.faltante}».`]; if (r.sugerencias.length) l.push(`  Parecidos: ${r.sugerencias.join(', ')}`); return salir(l.join('\n'), 'categoria_no_existe') }
    }
    let ids = new Set(raices.map(c => c.id)); descripcion = `categoría ${listaCorta(raices.map(c => c.slug))}`
    if (incluirHijas) {
      for (const h of descendientes(cats, raices.map(c => c.id))) ids.add(h.id)
      descripcion += ' y todas sus hijas'
      if (op.valores['--ignorar-categorias']) {
        const ign = []
        for (const e of val('--ignorar-categorias').split(',').map(x => x.trim()).filter(Boolean)) {
          const r = resolverSlug(e, existentes, ['collections'])
          if (!r.slug) { const l = [`--ignorar-categorias: no encontré la categoría «${r.faltante}».`]; if (r.sugerencias.length) l.push(`  Parecidos: ${r.sugerencias.join(', ')}`); return salir(l.join('\n'), 'categoria_no_existe') }
          const c = cats.find(x => x.slug === r.slug)
          if (raices.includes(c)) return salir(`--ignorar-categorias: «${c.slug}» es una de las categorías que elegiste como raíz; no se puede ignorar.`, 'ignorar_raiz')
          if (!ids.has(c.id)) { avisos.push(`AVISO: «${c.slug}» no está dentro de las categorías elegidas, así que ignorarla no cambia nada.`); continue }
          ign.push(c)
          for (const x of [c, ...descendientes(cats, [c.id])]) ids.delete(x.id)
        }
        if (ign.length) descripcion += `, ignorando ${listaCorta(ign.map(c => c.slug))} y sus hijas`
      }
    }
    where = { categoryId: { in: [...ids] } }
  }
  const productos = await leerProductos(prisma, where, limite)
  if (limite) descripcion += ` (límite: ${limite})`

  // ── Listar ──
  if (op.bool.has('--listar')) {
    const L = ['PRODUCTOS Y SUS COLORES (solo lectura: no se cambió nada)', `Selección: ${descripcion}`, `Productos: ${productos.length}`, '']
    for (const p of productos.slice(0, 25)) {
      const { colores, sinColores } = coloresDe(p)
      L.push(`${p.slug}${sinColores ? '   (sin colores en sus variantes)' : ''}`)
      colores.forEach((c, i) => { const filas = p.images.filter(x => mismoColor(x.color, c)); L.push(`    color${i + 1} = ${nombreColor(c)}   imágenes: ${filas.filter(x => !x.videoUrl).length}, videos: ${filas.filter(x => x.videoUrl).length}`) })
    }
    if (productos.length > 25) L.push(`y ${productos.length - 25} productos más`)
    L.push('', 'El orden de los colores es el que usa el sitio (alfabético). color1, color2 y color3 de los comandos se refieren a ese orden.')
    log('\n' + L.join('\n') + '\n'); return { listado: true, productos: productos.length }
  }
  if (productos.length === 0) return salir('No hay productos con esa selección.', 'sin_productos')

  // ── Colores fijados a mano (solo un producto) ──
  let coloresFijos = null
  if (op.valores['--colores']) {
    coloresFijos = val('--colores').split(',').map(x => x.trim()).filter(Boolean)
    for (const p of productos) { const disp = coloresDe(p).colores; const mal = coloresFijos.filter(c => !disp.includes(c)); if (mal.length) return salir(`--colores: el producto ${p.slug} no tiene el/los color(es) ${mal.map(m => '«' + m + '»').join(', ')}. Sus colores son: ${disp.map(nombreColor).join(', ')}. Tienen que coincidir letra por letra.`, 'color_inexistente') }
  }
  const opciones = { primera: op.bool.has('--primera'), reemplazar: op.bool.has('--reemplazar'), coloresFijos }

  // ── Plan con marcadores (todavía no se subió nada) ──
  const informe = (planes, extra = []) => {
    const L = []
    const tot = { crear: 0, borrar: 0 }; const porIndice = {}; const saltados = {}; let sinColores = 0, ya = 0
    for (const pl of planes) { tot.crear += pl.crear.length; tot.borrar += pl.borrar.length; ya += pl.yaEstan.length; if (pl.sinColores) sinColores++; for (const m of pl.mapa) { porIndice[m.indice] = (porIndice[m.indice] || 0) + m.crear } for (const s of pl.saltados) saltados[s] = (saltados[s] || 0) + 1 }
    L.push(`Cómo se asignan los colores (los de las variantes, en el orden del sitio):`)
    for (const pl of planes.slice(0, 8)) L.push(`  ${pl.producto.slug}: ${pl.colores.map((c, i) => `color${i + 1} = ${nombreColor(c)}`).join(', ')}`)
    if (planes.length > 8) L.push(`  y ${planes.length - 8} productos más`)
    L.push('', tot.crear + tot.borrar === 0 ? 'No hay nada para cambiar con esas opciones.' : `SE CREARÍAN ${tot.crear} filas${tot.borrar ? ` y se BORRARÍAN ${tot.borrar}` : ''} en ${planes.filter(p => p.crear.length || p.borrar.length).length} productos:`)
    for (const [i, c] of Object.entries(porIndice).sort()) L.push(`  ${contenido.tipo === 'video' ? 'video en el color ' + i : 'color' + i}   ${String(c).padStart(5)} filas`)
    if (tot.borrar) L.push(`  filas que se borran por --reemplazar: ${tot.borrar} (los archivos de Cloudinary NO se borran)`)
    if (ya) L.push(`  Ya estaban: ${ya} (no se tocan).`)
    for (const [k, c] of Object.entries(saltados)) L.push(`  Sin ${k}: ${c} productos no tienen ese color, se saltean.`)
    if (sinColores) L.push(`  ${sinColores} productos no tienen colores en sus variantes: se usa un único espacio sin color (solo color1).`)
    const conCons = planes.filter(p => p.conservan.length)
    if (conCons.length) {
      const plural = conCons.length > 1
      L.push('', `AVISO: ${conCons.length} producto${plural ? 's' : ''} YA tiene${plural ? 'n' : ''} ${contenido.tipo === 'video' ? 'un video' : 'imágenes'} en esos colores y se CONSERVA${plural ? 'N' : ''}: lo nuevo se agrega al lado, NO lo reemplaza. Para reemplazarlo, agregá --reemplazar.`)
      for (const pl of conCons.slice(0, 8)) L.push(`  ${pl.producto.slug}: ${pl.conservan.map(c => `${nombreColor(c.color)} (${c.cantidad})`).join(', ')}`)
      if (conCons.length > 8) L.push(`  y ${conCons.length - 8} productos más`)
    }
    return { L, tot }
  }
  const planes0 = productos.map(p => planearProducto(p, contenido, opciones))
  const L = [aplicar ? 'GRABAR MEDIOS EN PRODUCTOS' : 'GRABAR MEDIOS EN PRODUCTOS (VISTA PREVIA: no se subió ni se cambió nada)', `Tu Cloudinary: ${nube}`, `Productos: ${productos.length}  (${descripcion})`]
  for (const x of notas) L.push(x); for (const x of avisos) L.push(x)
  L.push('')
  if (archivos.length) {
    L.push(`Archivos de tu PC que se subirían (${archivos.length}):`)
    for (const a of archivos) { L.push(`  ${a.tipo === 'video' ? 'video ' : 'imagen'}  ${path.basename(a.ruta)}  (${mb(a.bytes)} MB)  ->  ${a.tipo === 'video' ? carpetaVid : carpetaImg}/${a.nombre}`); const lim = a.tipo === 'video' ? AVISO_VID_MB : AVISO_IMG_MB; if (a.bytes > lim * 1000000) L.push(`    AVISO: pesa más de ${lim} MB, conviene achicarlo.`) }
    L.push('')
  }
  if (contenido.tipo === 'video') L.push(`Portada del video: ${contenido.portadaUrl === '<primer-fotograma-del-video>' ? 'el primer fotograma del propio video' : contenido.portadaUrl}`, '')
  if (formato) L.push(`Las imágenes se guardan convertidas a ${formato}.`, '')
  const inf0 = informe(planes0); for (const l of inf0.L) L.push(l)
  if (!aplicar) { if (inf0.tot.crear + inf0.tot.borrar) L.push('', 'NO SE CAMBIÓ NADA. Para ' + (archivos.length ? 'subir los archivos y aplicar el cambio' : 'aplicarlo') + ', agregá --aplicar al mismo comando.'); log('\n' + L.join('\n') + '\n'); return { aplicado: false, crear: inf0.tot.crear, borrar: inf0.tot.borrar, productos: productos.length } }
  if (inf0.tot.crear + inf0.tot.borrar === 0) { L.push('', 'NO SE SUBIÓ NADA NI SE CAMBIÓ NADA: con esas opciones no hay nada para cambiar.'); log('\n' + L.join('\n') + '\n'); return { error: 'nada_que_cambiar' } }

  // ── Subir los archivos (una sola vez cada uno) y reemplazar los marcadores ──
  const reales = {}
  if (archivos.length) {
    let cloud = io.cloudinary
    if (!cloud) { cloud = require('cloudinary').v2; cloud.config({ cloud_name: nube, api_key: apiKey, api_secret: apiSecret }) }
    L.push('', 'Subiendo a Cloudinary')
    for (const a of archivos) {
      let sub
      try { sub = await cloud.uploader.upload(a.ruta, { resource_type: a.tipo === 'video' ? 'video' : 'image', folder: a.tipo === 'video' ? carpetaVid : carpetaImg, public_id: a.nombre, overwrite: false, unique_filename: false, use_filename: false, timeout: 600000 }) }
      catch (e) { L.push('', `NO SE CAMBIÓ NADA: falló la subida de ${path.basename(a.ruta)}: ` + limpiarError(e, [apiSecret, apiKey]), '  Revisá las variables de Cloudinary en tu .env y tu conexión. Lo que ya se subió quedó en tu Media Library, pero no se registró en ningún producto.'); log('\n' + L.join('\n') + '\n'); return { error: 'subida_fallida' } }
      if (!sub || !sub.secure_url || (sub.resource_type && sub.resource_type !== (a.tipo === 'video' ? 'video' : 'image'))) { L.push('', `NO SE CAMBIÓ NADA: Cloudinary no devolvió un ${a.tipo} válido para ${path.basename(a.ruta)}.`); log('\n' + L.join('\n') + '\n'); return { error: 'subida_invalida' } }
      reales[`<subida-${a.nombre}>`] = a.tipo === 'imagen' && formato ? conFormato(sub.secure_url, formato) : sub.secure_url
      L.push(`  ${path.basename(a.ruta)}: ${sub.existing ? 'ya estaba subido, se usa el que existe' : 'subido'}  ${sub.secure_url}`)
      if (a.tipo === 'imagen' && formato) L.push(`      se usa la dirección convertida a ${formato}: ${reales[`<subida-${a.nombre}>`]}`)
    }
  }
  const real = (u) => (reales[u] ?? u)
  if (contenido.tipo === 'imagenes') for (const i of indices) contenido.urlsPorIndice[i] = contenido.urlsPorIndice[i].map(real)
  else { contenido.videoUrl = real(contenido.videoUrl); contenido.portadaUrl = contenido.portadaUrl === '<primer-fotograma-del-video>' ? portadaDeVideo(contenido.videoUrl) : real(contenido.portadaUrl) }
  if (contenido.tipo === 'video' && !contenido.portadaUrl) { L.push('', 'NO SE CAMBIÓ NADA: no pude armar la portada a partir del video. Indicá una con --portada-archivo "ruta" o --portada "URL".'); log('\n' + L.join('\n') + '\n'); return { error: 'sin_portada' } }

  // ── Comprobar que lo subido carga ──
  if (!op.bool.has('--sin-comprobar') && fetchImpl) {
    const verificar = contenido.tipo === 'imagenes' ? Object.values(contenido.urlsPorIndice).flat().map(u => [u, 'image']) : [[contenido.videoUrl, 'video'], [contenido.portadaUrl, 'image']]
    for (const [u, tipo] of [...new Map(verificar.map(x => [x[0], x])).values()]) {
      const c = await comprobar(u, fetchImpl)
      const ok = c.ok && (!c.tipo || new RegExp('^' + tipo + '/', 'i').test(c.tipo))
      L.push(`  comprobación ${tipo === 'video' ? 'del video' : 'de la imagen'}: ${c.ok ? `responde ${c.estado}, tipo ${c.tipo || '(sin dato)'}${c.bytes ? ', ' + mb(c.bytes) + ' MB' : ''}` : `NO RESPONDE BIEN (${c.estado || c.error || 'sin respuesta'})`}`)
      if (!ok) { L.push('', `NO SE CAMBIÓ NADA EN LOS PRODUCTOS: ${u} no responde como ${tipo}. Esperá un minuto y repetí (lo ya subido no se vuelve a subir), o usá --sin-comprobar si estás seguro.`); log('\n' + L.join('\n') + '\n'); return { error: 'no_responde', url: u } }
    }
  }

  // ── Plan final con las direcciones reales y aplicación ──
  const planes = productos.map(p => planearProducto(p, contenido, opciones))
  const inf = informe(planes)
  const crear = planes.flatMap(p => p.crear).map(f => ({ id: crypto.randomUUID(), ...f })), borrar = planes.flatMap(p => p.borrar)
  if (crear.length + borrar.length === 0) { L.push('', 'No hay nada para cambiar en la base: todo ya está como se pidió.'); log('\n' + L.join('\n') + '\n'); return { aplicado: true, crear: 0, borrar: 0 } }
  const respaldo = nombreRespaldo(dir)
  fs.writeFileSync(respaldo, JSON.stringify({ fecha: new Date().toISOString(), contenido: contenido.tipo, creadas: crear.map(f => f.id), borradas: borrar }, null, 1))
  try {
    await prisma.$transaction([prisma.productImage.deleteMany({ where: { id: { in: borrar.map(b => b.id) } } }), prisma.productImage.createMany({ data: crear })])
    L.push('', `LISTO. Se crearon ${crear.length} filas${borrar.length ? ` y se borraron ${borrar.length}` : ''} en ${planes.filter(p => p.crear.length || p.borrar.length).length} productos.`, `Respaldo: ${path.relative(process.cwd(), respaldo)}`, `Para deshacer:  node prisma/productos-medios-v2.js --restaurar ${path.relative(process.cwd(), respaldo)}`)
    log('\n' + L.join('\n') + '\n'); return { aplicado: true, crear: crear.length, borrar: borrar.length, respaldo, productos: planes.filter(p => p.crear.length || p.borrar.length).length }
  } catch (e) {
    fs.rmSync(respaldo, { force: true })
    L.push('', 'NO SE CAMBIÓ NADA EN LOS PRODUCTOS: falló al guardar (' + e.message + '). Se deshizo todo.', 'Lo subido quedó en Cloudinary. Para reintentar sin subirlo de nuevo, usá las direcciones de arriba con --video "URL" y --portada "URL", o --color1 "URL".')
    log('\n' + L.join('\n') + '\n'); return { error: 'fallo' }
  }
}

module.exports = { run, leerOpciones, coloresDe, planearProducto, portadaDeVideo, conFormato, resolverSlug, descendientes }

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  run(prisma, process.argv.slice(2)).catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
}
