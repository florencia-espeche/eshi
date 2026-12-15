// CREA UN PRODUCTO NUEVO en una categoría: el producto, sus variantes (colores y talles), sus imágenes por color y su video, subiendo los archivos de tu PC a tu Cloudinary.
//
// OBLIGATORIAS:
//   --nombre "Nombre del producto"       --categoria slug       --precio 1200   (se acepta 1200,50 o 1200.50)
// OPCIONALES DEL PRODUCTO:
//   --slug mi-producto            por defecto sale del nombre (sin acentos, en minúsculas y con guiones). Tiene que ser único.
//   --descripcion "texto"         por defecto se usa el nombre (la base exige una descripción)
//   --nombre-es "Nombre"  --descripcion-es "texto"     versión en español (el sitio usa estos si existen)
//   --precio-anterior 1500        precio tachado (tiene que ser mayor que --precio)
//   --genero WOMEN|MEN|KIDS|UNISEX   (también mujer, hombre, ninos). Si no lo indicás, queda el valor por defecto de la base.
//   --destacado   --nuevo         marcan el producto como destacado / nuevo
// COLORES Y TALLES (cada color y talle genera variantes):
//   --colores "Black,Ivory,Red"   los colores; el primero es color1, el segundo color2, etc. (hasta 9). Se guardan con el nombre del catálogo del sitio (negro pasa a Black).
//   --talles "S,M,L"              opcional: se crea una variante por cada color y talle
//   --stock 10                    stock de cada variante (por defecto 10)
//   --sku-prefijo ABC             prefijo de los códigos SKU (por defecto, las iniciales del slug)
// IMÁGENES POR COLOR (opcional):
//   --color1 "ruta" --color2 "ruta" --color3 "ruta"   un archivo de tu PC (o una URL de TU Cloudinary) para cada color. Repetí la opción para varias imágenes del mismo color.
//   --entregar-como jpg|png|webp   guarda la dirección de la misma imagen convertida (útil con .avif)
// VIDEO (opcional):
//   --video-archivo "ruta"  sube un video de tu PC   |   --video "URL"  usa uno que YA está en tu Cloudinary
//   --portada-archivo "ruta" | --portada "URL"   portada del video (por defecto, el primer fotograma del propio video)
//   --video-en "1,3"   en qué colores va el video (números o nombres, separados por coma); por defecto, en todos
//   --video-primero    el video va antes que las imágenes en la galería (por defecto, después)
// OTRAS:
//   --carpeta "eshi/productos"   carpeta de Cloudinary (por defecto eshi/productos para imágenes y eshi/videos para videos)
//   --sin-comprobar   no consulta si lo subido carga
//   --aplicar         sube y crea de verdad (sin esto es una VISTA PREVIA: no sube ni crea nada)
//   --restaurar "respaldo"   deshace: BORRA el producto creado (con sus variantes e imágenes). Respaldo: prisma/respaldo-producto-nuevo-AAAAMMDDHHMMSS.json
//
// Las imágenes y el video se guardan SIN cloudinaryPublicId a propósito, para que el panel de administración no destruya un archivo compartido al editar.
// Si tu sitio local usa la base de Neon, esto modifica PRODUCCIÓN. Por eso hay vista previa y respaldo.

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const IMG_EXT = /\.(jpe?g|png|webp|avif)$/i
const VID_EXT = /\.(mp4|webm|mov|m4v)$/i
const MAX_IMG_MB = 10, MAX_VID_MB = 100, AVISO_IMG_MB = 1, AVISO_VID_MB = 15
const FORMATOS_ENTREGA = ['jpg', 'jpeg', 'png', 'webp']
const GENEROS = { WOMEN: 'WOMEN', MEN: 'MEN', KIDS: 'KIDS', UNISEX: 'UNISEX', MUJER: 'WOMEN', HOMBRE: 'MEN', NINOS: 'KIDS', NINO: 'KIDS', NINAS: 'KIDS' }
const NUM = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const BOOLEANAS = new Set(['--destacado', '--nuevo', '--video-primero', '--sin-comprobar', '--aplicar'])
const CON_VALOR = new Set(['--nombre', '--categoria', '--precio', '--slug', '--descripcion', '--nombre-es', '--descripcion-es', '--precio-anterior', '--genero', '--colores', '--talles', '--stock', '--sku-prefijo', '--entregar-como', '--video-archivo', '--video', '--portada-archivo', '--portada', '--video-en', '--carpeta', '--restaurar', ...NUM.map(n => '--color' + n)])

const mb = (b) => (b / 1000000).toFixed(1)
const noVacio = (v) => typeof v === 'string' && v.trim() !== ''
function partes(url) { try { const u = new URL(url); return { host: u.hostname.toLowerCase(), ruta: u.pathname } } catch (_) { return null } }
function esMio(url, nube) { const p = partes(url); return !!p && p.host === 'res.cloudinary.com' && !!nube && p.ruta.split('/')[1] === nube }
function limpiarError(e, secretos) { let m = String((e && (e.message || e.error?.message)) || e || 'error desconocido'); for (const s of secretos) if (s && s.length > 3) m = m.split(s).join('***'); return m }
function conFormato(url, fmt) { try { const u = new URL(url); const m = /\.(jpe?g|png|webp|avif|gif)$/i.exec(u.pathname); if (!m) return url; u.pathname = u.pathname.slice(0, m.index) + '.' + fmt; return u.toString() } catch (_) { return url } }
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

/** Texto a slug: sin acentos, minúsculas, letras y números separados por guiones */
function slugify(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '') }
const normalizarColor = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/** Catálogo de colores del sitio (src/lib/colors.ts): mismo método de búsqueda que usa el sitio. Devuelve null si no se encuentra el archivo. */
function cargarCatalogo(dir) {
  const f = path.join(dir, 'src', 'lib', 'colors.ts')
  if (!fs.existsSync(f)) return null
  const t = fs.readFileSync(f, 'utf8'); const entradas = []
  for (const m of t.matchAll(/\{\s*en:\s*"([^"]+)"\s*,\s*es:\s*"([^"]+)"\s*,\s*hex:\s*"(#[0-9a-fA-F]+)"\s*\}/g)) entradas.push({ en: m[1], es: m[2], hex: m[3] })
  if (!entradas.length) return null
  let alias = {}; const ma = /const ALIASES:[^=]*=\s*(\{[^\n]*\})/.exec(t); if (ma) { try { alias = JSON.parse(ma[1]) } catch (_) {} }
  return { entradas, alias }
}
function buscarColor(nombre, catalogo) {
  if (!catalogo) return null
  const por = {}
  for (const c of catalogo.entradas) { por[normalizarColor(c.en)] = c; const k = normalizarColor(c.es); if (!(k in por)) por[k] = c }
  for (const [a, en] of Object.entries(catalogo.alias || {})) { const k = normalizarColor(a); if (!(k in por) && por[normalizarColor(en)]) por[k] = por[normalizarColor(en)] }
  return por[normalizarColor(nombre)] || null
}

function leerOpciones(argv) {
  const o = { valores: {}, bool: new Set() }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) return { error: `Sobra este texto: «${a}». Si es un nombre, una descripción o una ruta con espacios, ponelo ENTRE COMILLAS DOBLES RECTAS (por ejemplo --nombre "Bolso de cuero").` }
    if (BOOLEANAS.has(a)) { o.bool.add(a); continue }
    if (!CON_VALOR.has(a)) return { error: `No conozco la opción ${a}. Revisá cómo está escrita.` }
    const v = argv[i + 1]
    if (v === undefined || v.startsWith('--')) return { error: `Falta el valor de ${a}.` }
    ;(o.valores[a] = o.valores[a] || []).push(v); i++
  }
  return { o }
}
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
function nombreRespaldo(dir) {
  const sello = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
  let f = path.join(dir, `respaldo-producto-nuevo-${sello}.json`)
  for (let k = 2; fs.existsSync(f); k++) f = path.join(dir, `respaldo-producto-nuevo-${sello}_${k}.json`)
  return f
}
const codigo = (s, n) => normalizarColor(s).replace(/ /g, '').toUpperCase().slice(0, n)
/** Prefijo de SKU: las iniciales de hasta 3 palabras del slug (o las 3 primeras letras si es una sola palabra) */
function prefijoSku(slug) { const pal = slug.split('-').filter(Boolean); return (pal.length > 1 ? pal.slice(0, 3).map(p => p[0]).join('') : (pal[0] || 'P').slice(0, 3)).toUpperCase() }
/** SKU únicos: entre sí y contra los que ya existen */
function generarSkus(prefijo, variantes, existentes) {
  const usados = new Set(existentes), lista = []
  for (const v of variantes) {
    const base = `${prefijo}-${v.color ? codigo(v.color, 3) : 'UNI'}${v.size ? '-' + codigo(v.size, 6) : ''}`
    let sku = base, k = 2; while (usados.has(sku)) { sku = `${base}-${k}`; k++ }
    usados.add(sku); lista.push(sku)
  }
  return lista
}
const numero = (t) => { const n = Number(String(t).trim().replace(',', '.')); return Number.isFinite(n) ? n : NaN }

async function run(prisma, argv, io = {}) {
  const log = io.log || console.log, dir = io.dir || __dirname, cwd = io.cwd || process.cwd()
  const fetchImpl = io.fetch || (typeof fetch === 'function' ? fetch : null)
  if (io.nube === undefined) cargarEnvCloudinary(cwd)
  const nube = (io.nube !== undefined ? io.nube : process.env.CLOUDINARY_CLOUD_NAME || '').trim()
  const apiKey = (io.apiKey !== undefined ? io.apiKey : process.env.CLOUDINARY_API_KEY || '').trim()
  const apiSecret = (io.apiSecret !== undefined ? io.apiSecret : process.env.CLOUDINARY_API_SECRET || '').trim()
  const salir = (msg, error) => { log('NO SE CAMBIÓ NADA. ' + msg); return { error } }
  const leido = leerOpciones(argv); if (leido.error) return salir(leido.error, 'opcion_invalida')
  const op = leido.o, val = (k) => (op.valores[k] || [])[0], aplicar = op.bool.has('--aplicar')

  // ── Restaurar: borra el producto creado (las imágenes y variantes se borran en cascada) ──
  if (op.valores['--restaurar']) {
    const archivo = val('--restaurar')
    if (!fs.existsSync(archivo)) { log('No encuentro el archivo de respaldo: ' + archivo); return { error: 'sin_archivo' } }
    const r = JSON.parse(fs.readFileSync(archivo, 'utf8'))
    try { await prisma.$transaction([prisma.product.deleteMany({ where: { id: r.productoId } })]); log(`LISTO. Se borró el producto «${r.slug}» con sus variantes e imágenes. (Los archivos subidos a Cloudinary no se borran.)`); return { restaurado: true, slug: r.slug } }
    catch (e) { log(`NO SE PUDO deshacer (no se cambió nada): ${e.message}\n  Lo más probable es que ya haya pedidos con ese producto: la base no permite borrar un producto con pedidos. Podés ocultarlo o editarlo desde el panel de administración.`); return { error: 'fallo' } }
  }

  // ── Validaciones (todas antes de tocar nada) ──
  if (!nube) return salir('Falta CLOUDINARY_CLOUD_NAME en tu .env.', 'sin_nube')
  for (const k of ['--nombre', '--categoria', '--precio']) if (!op.valores[k]) return salir(`Falta ${k}. Para crear un producto hacen falta  --nombre "Nombre del producto"  --categoria slug  --precio 1200.`, 'faltan_datos')
  const nombre = val('--nombre').trim(); if (!nombre || nombre.length > 200) return salir('--nombre no puede estar vacío ni pasar de 200 letras.', 'nombre')
  const precio = numero(val('--precio')); if (!(precio > 0)) return salir('--precio tiene que ser un número mayor que 0 (por ejemplo 1200 o 1200,50).', 'precio')
  let precioAnterior = null
  if (op.valores['--precio-anterior']) { precioAnterior = numero(val('--precio-anterior')); if (!(precioAnterior > precio)) return salir('--precio-anterior tiene que ser un número mayor que --precio.', 'precio_anterior') }
  const slug = op.valores['--slug'] ? val('--slug').trim() : slugify(nombre)
  if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return salir(op.valores['--slug'] ? '--slug solo admite minúsculas, números y guiones (por ejemplo bolso-de-cuero).' : `No pude armar un slug a partir del nombre «${nombre}». Indicá uno con --slug mi-producto.`, 'slug')
  let genero = null
  if (op.valores['--genero']) { genero = GENEROS[normalizarColor(val('--genero')).toUpperCase()]; if (!genero) return salir('--genero tiene que ser WOMEN, MEN, KIDS o UNISEX (también mujer, hombre, ninos).', 'genero') }
  const stock = op.valores['--stock'] ? numero(val('--stock')) : 10; if (!Number.isInteger(stock) || stock < 0) return salir('--stock tiene que ser un número entero, 0 o más.', 'stock')
  if (op.valores['--sku-prefijo'] && !/^[A-Za-z0-9]{1,6}$/.test(val('--sku-prefijo'))) return salir('--sku-prefijo solo admite letras y números (hasta 6).', 'sku_prefijo')
  let formato = null
  if (op.valores['--entregar-como']) { const f = val('--entregar-como').toLowerCase(); if (!FORMATOS_ENTREGA.includes(f)) return salir('--entregar-como tiene que ser jpg, png o webp.', 'formato'); formato = f === 'jpeg' ? 'jpg' : f }
  const carpetaImg = op.valores['--carpeta'] ? val('--carpeta') : 'eshi/productos', carpetaVid = op.valores['--carpeta'] ? val('--carpeta') : 'eshi/videos'
  if (/[^A-Za-z0-9_\-\/]/.test(carpetaImg)) return salir('--carpeta solo admite letras, números, guion, guion bajo y barra.', 'carpeta')
  if (op.valores['--video-archivo'] && op.valores['--video']) return salir('Usá --video-archivo (sube uno de tu PC) o --video (uno que ya está en Cloudinary), no los dos.', 'ambos')
  if (op.valores['--portada-archivo'] && op.valores['--portada']) return salir('Usá --portada-archivo o --portada, no las dos.', 'ambos')
  const tieneVideo = !!(op.valores['--video-archivo'] || op.valores['--video'])
  if (!tieneVideo && (op.valores['--portada-archivo'] || op.valores['--portada'] || op.valores['--video-en'] || op.bool.has('--video-primero'))) return salir('--portada, --portada-archivo, --video-en y --video-primero solo se usan con un video.', 'solo_video')

  // colores (nombre del catálogo del sitio) y talles
  const catalogo = io.catalogo !== undefined ? io.catalogo : cargarCatalogo(cwd)
  const notas = [], avisos = []
  let colores = [null]
  if (op.valores['--colores']) {
    const escritos = val('--colores').split(',').map(x => x.trim()).filter(Boolean)
    if (!escritos.length || escritos.length > 9) return salir('--colores tiene que llevar entre 1 y 9 colores separados por coma (por ejemplo "Black,Ivory,Red").', 'colores')
    colores = []
    for (const e of escritos) {
      const c = buscarColor(e, catalogo), nombreC = c ? c.en : e
      if (colores.some(x => normalizarColor(x) === normalizarColor(nombreC))) return salir(`--colores: el color «${nombreC}» está repetido.`, 'colores_repetidos')
      colores.push(nombreC)
      if (c && c.en !== e) notas.push(`El color «${e}» se guarda como «${c.en}» (el nombre del catálogo del sitio).`)
      if (!c && catalogo) avisos.push(`AVISO: «${e}» no está en el catálogo de colores del sitio: se guarda tal cual y el círculo de color se dibujará con el color más parecido, o en gris.`)
    }
    if (!catalogo) avisos.push('AVISO: no encontré src/lib/colors.ts, así que los colores se guardan como los escribiste. Usá los nombres en inglés del catálogo (Black, Ivory, Red).')
  }
  let talles = [null]
  if (op.valores['--talles']) {
    talles = val('--talles').split(',').map(x => x.trim()).filter(Boolean)
    if (!talles.length || talles.length > 20) return salir('--talles tiene que llevar entre 1 y 20 talles separados por coma (por ejemplo "S,M,L").', 'talles')
    if (new Set(talles.map(t => t.toLowerCase())).size !== talles.length) return salir('--talles tiene talles repetidos.', 'talles_repetidos')
  }

  // imágenes por color y video
  const indices = NUM.filter(n => op.valores['--color' + n])
  const nCol = colores.length
  for (const n of indices) if (n > nCol) return salir(`--color${n}: el producto solo tiene ${nCol} color${nCol > 1 ? 'es' : ''}${op.valores['--colores'] ? '' : ' (no indicaste --colores: sin colores hay un único espacio, color1)'}.`, 'color_fuera')
  const archivos = [], marcas = {}
  const pedirArchivo = (ruta, tipo) => { let a = archivos.find(x => x.ruta === ruta && x.tipo === tipo); if (!a) { const r = revisarArchivo(ruta, tipo, tipo === 'video' ? MAX_VID_MB : MAX_IMG_MB); if (r.error) return { error: r.error }; a = r; archivos.push(a) } return { a } }
  const marcador = (a) => { const m = `<subida-${a.nombre}>`; marcas[m] = a; return m }
  const urlsPorIndice = {}
  for (const i of indices) {
    urlsPorIndice[i] = []
    for (const v of op.valores['--color' + i]) {
      if (/^https?:\/\//i.test(v)) { if (!esMio(v, nube) || !/\/image\/upload\//.test(partes(v)?.ruta || '')) return salir(`--color${i}: la dirección tiene que ser una imagen de TU Cloudinary (res.cloudinary.com/${nube}/image/upload/<archivo>). ${v}`, 'direccion_invalida'); urlsPorIndice[i].push(formato ? conFormato(v, formato) : v) }
      else { const r = pedirArchivo(v, 'imagen'); if (r.error) return salir(`--color${i}: ${r.error}`, 'archivo_invalido'); urlsPorIndice[i].push(marcador(r.a)) }
    }
  }
  let videoUrl = null, portadaUrl = null, coloresVideo = null
  if (tieneVideo) {
    if (op.valores['--video']) { const v = val('--video'); if (!esMio(v, nube) || !/\/video\/upload\//.test(partes(v)?.ruta || '')) return salir(`--video tiene que ser un video de TU Cloudinary (res.cloudinary.com/${nube}/video/upload/<archivo>).`, 'direccion_invalida'); videoUrl = v }
    else { const r = pedirArchivo(val('--video-archivo'), 'video'); if (r.error) return salir('--video-archivo: ' + r.error, 'archivo_invalido'); videoUrl = marcador(r.a) }
    if (op.valores['--portada']) { const v = val('--portada'); if (!esMio(v, nube) || !/\/image\/upload\//.test(partes(v)?.ruta || '')) return salir(`--portada tiene que ser una imagen de TU Cloudinary (res.cloudinary.com/${nube}/image/upload/<archivo>).`, 'direccion_invalida'); portadaUrl = v }
    else if (op.valores['--portada-archivo']) { const r = pedirArchivo(val('--portada-archivo'), 'imagen'); if (r.error) return salir('--portada-archivo: ' + r.error, 'archivo_invalido'); portadaUrl = marcador(r.a) }
    else portadaUrl = '<primer-fotograma-del-video>'
    if (op.valores['--video-en']) {
      coloresVideo = []
      for (const t of val('--video-en').split(',').map(x => x.trim()).filter(Boolean)) {
        let idx = /^\d+$/.test(t) ? Number(t) : colores.findIndex(c => c !== null && normalizarColor(c) === normalizarColor((buscarColor(t, catalogo) || { en: t }).en)) + 1
        if (!idx || idx < 1 || idx > nCol) return salir(`--video-en: «${t}» no es un color del producto (colores: ${colores.map((c, i) => `${i + 1} = ${c === null ? '(sin color)' : c}`).join(', ')}).`, 'video_en')
        if (!coloresVideo.includes(idx)) coloresVideo.push(idx)
      }
    }
  }
  if (aplicar && archivos.length && (!apiKey || !apiSecret)) return salir('Para subir archivos hacen falta CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en tu .env.', 'sin_credenciales')

  // ── Base de datos: categoría, slug libre y SKU libres ──
  const cats = await prisma.category.findMany({ select: { id: true, slug: true, parentId: true } })
  const rc = resolverSlug(val('--categoria'), cats.map(c => c.slug), ['collections'])
  if (!rc.slug) { const l = [`No encontré la categoría «${rc.faltante}».`]; if (rc.sugerencias.length) l.push(`  Parecidas: ${rc.sugerencias.join(', ')}`); return salir(l.join('\n'), 'categoria_no_existe') }
  if (rc.nota) notas.push(rc.nota)
  const categoria = cats.find(c => c.slug === rc.slug)
  const ya = await prisma.product.findMany({ where: { slug: { in: [slug] } }, select: { slug: true } })
  if (ya.length) return salir(`Ya existe un producto con el slug «${slug}». Elegí otro con --slug (por ejemplo ${slug}-2). Si ese producto lo creaste recién con este script y querés rehacerlo, deshacelo primero con --restaurar.`, 'slug_existe')
  if (!op.valores['--slug'] && slug !== nombre) notas.push(`El slug del producto sale del nombre: «${slug}».`)
  const prefijo = (op.valores['--sku-prefijo'] ? val('--sku-prefijo') : prefijoSku(slug)).toUpperCase()
  const existentes = (await prisma.productVariant.findMany({ where: { sku: { startsWith: prefijo + '-' } }, select: { sku: true } })).map(v => v.sku)
  const variantesBase = []; for (const c of colores) for (const t of talles) variantesBase.push({ color: c, size: t })
  const skus = generarSkus(prefijo, variantesBase, existentes)
  const descripcionDada = op.valores['--descripcion'] ? val('--descripcion').trim() : ''
  if (!descripcionDada) avisos.push('AVISO: no indicaste --descripcion: la base exige una, así que se usa el nombre del producto. Podés cambiarla después en el panel de administración.')
  const sinImagen = colores.map((c, i) => ({ c, i: i + 1 })).filter(x => !urlsPorIndice[x.i])
  if (!indices.length) avisos.push('AVISO: no indicaste imágenes (--color1, --color2, --color3): la galería del producto quedará vacía hasta que las agregues.')
  else for (const x of sinImagen) avisos.push(`AVISO: color${x.i} (${x.c === null ? 'sin color' : x.c}) no tiene imágenes.`)

  // ── Construcción del producto (con marcadores donde todavía no se subió nada) ──
  const construir = (c) => {
    const productoId = c.productoId
    const filas = []
    colores.forEach((color, i) => {
      const urls = c.urlsPorIndice[i + 1] || []
      const videoAca = c.videoUrl && (!coloresVideo || coloresVideo.includes(i + 1))
      const base = videoAca && op.bool.has('--video-primero') ? 1 : 0
      urls.forEach((u, k) => filas.push({ id: crypto.randomUUID(), url: u, alt: nombre, position: base + k, color, cloudinaryPublicId: null, videoUrl: null }))
      if (videoAca) filas.push({ id: crypto.randomUUID(), url: c.portadaUrl, alt: nombre, position: op.bool.has('--video-primero') ? 0 : urls.length, color, cloudinaryPublicId: null, videoUrl: c.videoUrl })
    })
    const variantes = variantesBase.map((v, k) => ({ id: crypto.randomUUID(), color: v.color, size: v.size, sku: skus[k], stock, price: null }))
    const data = { id: productoId, name: nombre, slug, description: descripcionDada || nombre, price: precio, categoryId: categoria.id, ...(op.valores['--nombre-es'] ? { nameEs: val('--nombre-es').trim() } : {}), ...(op.valores['--descripcion-es'] ? { descriptionEs: val('--descripcion-es').trim() } : {}), ...(precioAnterior ? { compareAt: precioAnterior } : {}), ...(genero ? { gender: genero } : {}), ...(op.bool.has('--destacado') ? { featured: true } : {}), ...(op.bool.has('--nuevo') ? { isNew: true } : {}) }
    return { data, variantes, filas }
  }
  const contenido0 = { productoId: crypto.randomUUID(), urlsPorIndice, videoUrl, portadaUrl }
  const p0 = construir(contenido0)

  const L = [aplicar ? 'CREAR PRODUCTO' : 'CREAR PRODUCTO (VISTA PREVIA: no se subió ni se creó nada)', `Tu Cloudinary: ${nube}`, '']
  L.push(`Producto: «${nombre}»   slug: ${slug}   categoría: ${categoria.slug}`, `Precio: ${precio}${precioAnterior ? `   (antes: ${precioAnterior})` : ''}   género: ${genero || '(el valor por defecto de la base)'}   destacado: ${op.bool.has('--destacado') ? 'sí' : 'no'}   nuevo: ${op.bool.has('--nuevo') ? 'sí' : 'no'}`)
  if (op.valores['--nombre-es'] || op.valores['--descripcion-es']) L.push(`Versión en español: ${op.valores['--nombre-es'] ? '«' + val('--nombre-es').trim() + '»' : '(sin nombre en español)'}${op.valores['--descripcion-es'] ? ', con descripción' : ''}`)
  L.push(`Colores: ${colores.map((c, i) => `color${i + 1} = ${c === null ? '(sin color)' : c}`).join(', ')}`, `Talles: ${op.valores['--talles'] ? talles.join(', ') : '(sin talles)'}   Stock por variante: ${stock}`)
  for (const x of notas) L.push(x); for (const x of avisos) L.push(x)
  L.push('', `SE CREARÍA: 1 producto, ${p0.variantes.length} variantes y ${p0.filas.length} filas de imagen/video`)
  L.push(`  SKU: ${p0.variantes.slice(0, 12).map(v => v.sku).join(', ')}${p0.variantes.length > 12 ? ` y ${p0.variantes.length - 12} más` : ''}`)
  colores.forEach((c, i) => { const f = p0.filas.filter(x => x.color === c); L.push(`  color${i + 1} (${c === null ? 'sin color' : c}): ${f.filter(x => !x.videoUrl).length} imágenes, ${f.filter(x => x.videoUrl).length} video`) })
  if (tieneVideo) L.push(`  Video: ${coloresVideo ? 'en los colores ' + coloresVideo.join(', ') : 'en todos los colores'}, ${op.bool.has('--video-primero') ? 'antes de las imágenes' : 'después de las imágenes'}. Portada: ${portadaUrl === '<primer-fotograma-del-video>' ? 'el primer fotograma del propio video' : portadaUrl}`)
  if (formato) L.push(`  Las imágenes se guardan convertidas a ${formato}.`)
  if (archivos.length) { L.push('', `Archivos de tu PC que se subirían (${archivos.length}):`); for (const a of archivos) { L.push(`  ${a.tipo === 'video' ? 'video ' : 'imagen'}  ${path.basename(a.ruta)}  (${mb(a.bytes)} MB)  ->  ${a.tipo === 'video' ? carpetaVid : carpetaImg}/${a.nombre}`); const lim = a.tipo === 'video' ? AVISO_VID_MB : AVISO_IMG_MB; if (a.bytes > lim * 1000000) L.push(`    AVISO: pesa más de ${lim} MB, conviene achicarlo.`) } }
  if (!aplicar) { L.push('', 'NO SE CAMBIÓ NADA. Para ' + (archivos.length ? 'subir los archivos y crear el producto' : 'crear el producto') + ', agregá --aplicar al mismo comando.'); log('\n' + L.join('\n') + '\n'); return { aplicado: false, variantes: p0.variantes.length, filas: p0.filas.length, slug } }

  // ── Subir los archivos (una sola vez cada uno) ──
  const reales = {}
  if (archivos.length) {
    let cloud = io.cloudinary
    if (!cloud) { cloud = require('cloudinary').v2; cloud.config({ cloud_name: nube, api_key: apiKey, api_secret: apiSecret }) }
    L.push('', 'Subiendo a Cloudinary')
    for (const a of archivos) {
      let sub
      try { sub = await cloud.uploader.upload(a.ruta, { resource_type: a.tipo === 'video' ? 'video' : 'image', folder: a.tipo === 'video' ? carpetaVid : carpetaImg, public_id: a.nombre, overwrite: false, unique_filename: false, use_filename: false, timeout: 600000 }) }
      catch (e) { L.push('', `NO SE CAMBIÓ NADA: falló la subida de ${path.basename(a.ruta)}: ` + limpiarError(e, [apiSecret, apiKey]), '  Revisá las variables de Cloudinary en tu .env y tu conexión. Lo que ya se subió quedó en tu Media Library, pero no se creó ningún producto.'); log('\n' + L.join('\n') + '\n'); return { error: 'subida_fallida' } }
      if (!sub || !sub.secure_url || (sub.resource_type && sub.resource_type !== (a.tipo === 'video' ? 'video' : 'image'))) { L.push('', `NO SE CAMBIÓ NADA: Cloudinary no devolvió un ${a.tipo} válido para ${path.basename(a.ruta)}.`); log('\n' + L.join('\n') + '\n'); return { error: 'subida_invalida' } }
      reales[`<subida-${a.nombre}>`] = a.tipo === 'imagen' && formato ? conFormato(sub.secure_url, formato) : sub.secure_url
      L.push(`  ${path.basename(a.ruta)}: ${sub.existing ? 'ya estaba subido, se usa el que existe' : 'subido'}  ${sub.secure_url}`)
      if (a.tipo === 'imagen' && formato) L.push(`      se usa la dirección convertida a ${formato}: ${reales[`<subida-${a.nombre}>`]}`)
    }
  }
  const real = (u) => (reales[u] ?? u)
  const finales = { productoId: contenido0.productoId, urlsPorIndice: Object.fromEntries(Object.entries(urlsPorIndice).map(([k, v]) => [k, v.map(real)])), videoUrl: videoUrl ? real(videoUrl) : null, portadaUrl: null }
  if (videoUrl) finales.portadaUrl = portadaUrl === '<primer-fotograma-del-video>' ? portadaDeVideo(finales.videoUrl) : real(portadaUrl)
  if (videoUrl && !finales.portadaUrl) { L.push('', 'NO SE CAMBIÓ NADA: no pude armar la portada a partir del video. Indicá una con --portada-archivo "ruta" o --portada "URL".'); log('\n' + L.join('\n') + '\n'); return { error: 'sin_portada' } }
  if (!op.bool.has('--sin-comprobar') && fetchImpl) {
    const verificar = [...Object.values(finales.urlsPorIndice).flat().map(u => [u, 'image'])]; if (videoUrl) verificar.push([finales.videoUrl, 'video'], [finales.portadaUrl, 'image'])
    for (const [u, tipo] of [...new Map(verificar.map(x => [x[0], x])).values()]) {
      const c = await comprobar(u, fetchImpl), ok = c.ok && (!c.tipo || new RegExp('^' + tipo + '/', 'i').test(c.tipo))
      L.push(`  comprobación ${tipo === 'video' ? 'del video' : 'de la imagen'}: ${c.ok ? `responde ${c.estado}, tipo ${c.tipo || '(sin dato)'}${c.bytes ? ', ' + mb(c.bytes) + ' MB' : ''}` : `NO RESPONDE BIEN (${c.estado || c.error || 'sin respuesta'})`}`)
      if (!ok) { L.push('', `NO SE CAMBIÓ NADA: ${u} no responde como ${tipo}. Esperá un minuto y repetí (lo ya subido no se vuelve a subir), o usá --sin-comprobar si estás seguro.`); log('\n' + L.join('\n') + '\n'); return { error: 'no_responde', url: u } }
    }
  }

  // ── Crear (con respaldo previo y todo en una sola operación) ──
  const fin = construir(finales)
  const respaldo = nombreRespaldo(dir)
  fs.writeFileSync(respaldo, JSON.stringify({ fecha: new Date().toISOString(), productoId: fin.data.id, slug, nombre, categoria: categoria.slug, variantes: fin.variantes.map(v => v.id), imagenes: fin.filas.map(f => f.id) }, null, 1))
  try {
    await prisma.$transaction([prisma.product.create({ data: { ...fin.data, variants: { create: fin.variantes }, images: { create: fin.filas } } })])
    L.push('', `LISTO. Se creó el producto «${nombre}» (slug ${slug}) en ${categoria.slug}, con ${fin.variantes.length} variantes y ${fin.filas.length} filas de imagen/video.`, `Respaldo: ${path.relative(process.cwd(), respaldo)}`, `Para deshacer (BORRA el producto completo):  node prisma/crear-producto.js --restaurar ${path.relative(process.cwd(), respaldo)}`)
    log('\n' + L.join('\n') + '\n'); return { aplicado: true, slug, productoId: fin.data.id, variantes: fin.variantes.length, filas: fin.filas.length, respaldo }
  } catch (e) {
    fs.rmSync(respaldo, { force: true })
    L.push('', 'NO SE CREÓ EL PRODUCTO: falló al guardar (' + e.message + '). Se deshizo todo.', 'Lo subido quedó en Cloudinary. Para reintentar sin subirlo de nuevo, usá las direcciones de arriba con --color1 "URL", --video "URL" y --portada "URL".')
    log('\n' + L.join('\n') + '\n'); return { error: 'fallo' }
  }
}

module.exports = { run, slugify, prefijoSku, generarSkus, cargarCatalogo, buscarColor, normalizarColor, portadaDeVideo }

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  run(prisma, process.argv.slice(2)).catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
}
