// SUBE un video de TU PC a tu Cloudinary y lo usa en TODAS las categorías (o en las que elijas), registrándolo en la base de datos.
//
// Qué hace, en este orden:  1) sube el archivo a tu Cloudinary   2) comprueba que el video carga   3) guarda un respaldo   4) cambia los campos en la base.
// Qué toca en la base (y solo esto): Category.heroVideo1, heroVideo2 y menuCard1Src a menuCard4Src, cuando su valor es la dirección de un VIDEO
// (de cualquier origen: w3schools, Dior, otro sitio, tu Cloudinary o una ruta local que empiece con /). No toca fotos, posters, textos, la portada ni los productos.
//
// Uso, parado en la carpeta del sitio (las rutas y direcciones van ENTRE COMILLAS DOBLES RECTAS):
//   node prisma/subir-video-y-cambiar-categorias-v3.js --archivo "C:\ruta\mi-video.mp4"             VISTA PREVIA: no sube nada ni cambia nada
//   node prisma/subir-video-y-cambiar-categorias-v3.js --archivo "C:\ruta\mi-video.mp4" --aplicar   sube, comprueba, respalda y cambia
//   node prisma/subir-video-y-cambiar-categorias-v3.js --video "https://res.cloudinary.com/TU_NUBE/video/upload/..."   usa un video que YA está en tu Cloudinary (sin subir)
//   node prisma/subir-video-y-cambiar-categorias-v3.js --listar                                      muestra qué videos hay hoy (no cambia nada)
//   node prisma/subir-video-y-cambiar-categorias-v3.js --restaurar prisma/respaldo-videos-categorias-AAAAMMDDHHMMSS.json    deshace el cambio en la base
// Opciones (se pueden combinar): --solo hero | --solo menu | --slug a,b,c | --respetar-propios | --sin-comprobar | --carpeta "eshi/videos"
//
// NOVEDAD DE LA VERSIÓN 3: HIJAS. Las categorías forman un árbol (por ejemplo women > women-ready-to-wear > women-shirts).
//   --incluir-hijas      a cada categoría de --slug le suma TODAS sus hijas, nietas y siguientes
//   --solo-directas      junto con --incluir-hijas: solo las hijas directas (un nivel), no las nietas
//   --propagar-de slug   COPIA los videos que esa categoría YA TIENE a todas sus descendientes, campo por campo (heroVideo1 a heroVideo1, etc.).
//                        No sube nada ni necesita --video. No se combina con --archivo, --video, --slug ni --incluir-hijas. Acepta --solo, --solo-directas y --respetar-propios.
//   Ejemplo:  node prisma/subir-video-y-cambiar-categorias-v3.js --propagar-de women-ready-to-wear          (vista previa)
//             node prisma/subir-video-y-cambiar-categorias-v3.js --propagar-de women-ready-to-wear --aplicar
//   Solo se reemplazan los campos de las hijas que YA tienen un video: no se agregan videos donde hoy no hay.
//
// Hace falta en tu .env: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET (las mismas que usa tu panel de administración). No se muestran nunca.
// Si tu sitio local usa la base de Neon, esto modifica PRODUCCIÓN (y por lo tanto lo que ve la app). Por eso hay vista previa y respaldo.
// Subir el mismo archivo dos veces no lo duplica: el nombre en Cloudinary incluye una huella del contenido.

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const HERO = ['heroVideo1', 'heroVideo2']
const MENU = ['menuCard1Src', 'menuCard2Src', 'menuCard3Src', 'menuCard4Src']
const VIDEO_EXT = /\.(mp4|webm|mov|m4v|m3u8)(?=[?#]|$)/i
const ARCHIVO_EXT = /\.(mp4|webm|mov|m4v)$/i
const RUTA_LOCAL_VIDEO = /^\/[^\s]+\.(mp4|webm|mov|m4v|m3u8)(\?\S*)?$/i
const AVISO_MB = 15
const MAX_MB = 100
const MIN_KB = 50
const CARPETA = 'eshi/videos'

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
function acortar(url) { const p = partes(url); if (!p) return url; const seg = p.ruta.split('/').filter(Boolean); return p.host + '/' + (seg.length > 2 ? seg.slice(-2).join('/') : seg.join('/')) }
const mb = (b) => (b / 1000000).toFixed(1)
const ETIQUETA = { tu: 'de TU Cloudinary', local: 'ruta local del sitio (la app no la muestra)', externo: 'de otro sitio' }

function validarVideo(url, nube) {
  if (!url || /^--/.test(url)) return 'Falta la dirección del video (--video "URL").'
  const p = partes(url)
  if (!p) return '--video: no es una dirección válida.'
  if (!/^https:\/\//i.test(url)) return '--video: tiene que empezar con https://'
  if (!esMio(url, nube)) return `--video: tiene que ser un video de TU Cloudinary (res.cloudinary.com/${nube || '<tu nube>'}/video/upload/<archivo>). Esa dirección es de otro sitio u otra cuenta.`
  if (!/\/video\/upload\//.test(p.ruta)) return '--video: tiene que ser un VIDEO (la dirección tiene que incluir /video/upload/), no una imagen.'
  return null
}

/** Interpreta lo que escribiste en --slug. Acepta el slug exacto (puede llevar barras, como gifts/for-her) o una ruta o dirección pegada de la página
 *  (por ejemplo en/collections/new-for-her o https://eshi.com.ar/es/collections/new-for-her?x=1), de la que se saca el slug.
 *  Devuelve { slug, nota } si lo encontró, o { faltante, sugerencias } si no. */
function resolverSlug(entrada, existentes) {
  const crudo = String(entrada || '').trim()
  const sinDominio = crudo.replace(/^https?:\/\/[^/]+/i, '').split(/[?#]/)[0]
  const sinBarras = sinDominio.replace(/^\/+|\/+$/g, '')
  const candidatos = []
  const agregar = (c) => { if (c && !candidatos.includes(c)) candidatos.push(c) }
  agregar(crudo); agregar(sinBarras)
  agregar(sinBarras.replace(/^(es|en)\/collections\//i, ''))
  agregar(sinBarras.replace(/^collections\//i, ''))
  agregar(sinBarras.replace(/^(es|en)\//i, '').replace(/^collections\//i, ''))
  for (const c of candidatos) if (existentes.includes(c)) return c === crudo ? { slug: c } : { slug: c, nota: `Interpreté «${crudo}» como la categoría «${c}».` }
  const ultimo = (sinBarras.split('/').filter(Boolean).pop() || crudo).toLowerCase()
  const parecidos = existentes.filter(e => ultimo && (e.toLowerCase().includes(ultimo) || ultimo.includes(e.toLowerCase()))).slice(0, 6)
  return { faltante: crudo, sugerencias: parecidos }
}

/** Completa CLOUDINARY_* desde .env.local y .env (sin pisar lo que ya esté cargado). Nunca imprime los valores. */
function cargarEnvCloudinary(dir) {
  for (const f of ['.env.local', '.env']) {
    const archivo = path.join(dir, f)
    if (!fs.existsSync(archivo)) continue
    for (const linea of fs.readFileSync(archivo, 'utf8').split(/\r?\n/)) {
      if (/^\s*#/.test(linea)) continue
      const m = /^\s*(CLOUDINARY_[A-Z_]+)\s*=\s*(.*)$/.exec(linea)
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/\s+#.*$/, '').trim().replace(/^["']|["']$/g, '').trim()
    }
  }
}

function nombreCloudinary(archivo, hash8) {
  const base = path.basename(archivo).replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'video'
  return `${base}-${hash8}`
}
function huella(archivo) { return crypto.createHash('sha1').update(fs.readFileSync(archivo)).digest('hex').slice(0, 8) }

/** Revisa el archivo de tu PC. Devuelve { error } o { ruta, bytes, hash8, nombre } */
function revisarArchivo(ruta, maxMB) {
  if (!ruta || /^--/.test(ruta)) return { error: 'Falta la ruta del archivo (--archivo "C:\\ruta\\video.mp4").' }
  if (!fs.existsSync(ruta)) return { error: `No encuentro el archivo: ${ruta}\n  Revisá la ruta y que esté entre comillas dobles rectas.` }
  const st = fs.statSync(ruta)
  if (!st.isFile()) return { error: `Eso no es un archivo: ${ruta}` }
  if (!ARCHIVO_EXT.test(ruta)) return { error: 'El archivo tiene que ser un video: .mp4, .webm, .mov o .m4v (lo recomendable es .mp4).' }
  if (st.size === 0) return { error: 'El archivo está vacío (0 bytes).' }
  if (st.size > maxMB * 1000000) return { error: `El archivo pesa ${mb(st.size)} MB y el máximo para subirlo es ${maxMB} MB. Comprimilo antes (HandBrake, preset Fast 720p30, con Web Optimized).` }
  const hash8 = huella(ruta)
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
  if (c.ok && c.tipo && !/^video\//i.test(c.tipo)) l += '\n    AVISO: el tipo no es de video'
  if (c.ok && c.bytes > AVISO_MB * 1000000) l += `\n    AVISO: pesa más de ${AVISO_MB} MB: es mucho para un video que se reproduce solo`
  return l
}

async function leerCategorias(prisma) {
  const select = { id: true, slug: true, parentId: true }; for (const c of [...HERO, ...MENU]) select[c] = true
  return prisma.category.findMany({ select })
}
function planear(categorias, { video, campos, slugs, respetarPropios, nube }) {
  const cambios = []; let conservados = 0, yaEstan = 0
  const elegidas = slugs ? categorias.filter(c => slugs.includes(c.slug)) : categorias
  for (const cat of elegidas) for (const campo of campos) {
    const clase = claseDeVideo(cat[campo], nube); if (!clase) continue
    if (cat[campo].trim() === video) { yaEstan++; continue }
    if (respetarPropios && clase === 'tu') { conservados++; continue }
    cambios.push({ delegado: 'category', modelo: 'Category', id: cat.id, slug: cat.slug, campo, antes: cat[campo], clase, despues: video })
  }
  return { cambios, conservados, yaEstan, faltantes: slugs ? slugs.filter(s => !categorias.some(c => c.slug === s)) : [], consideradas: elegidas.length }
}
/** Descendientes de las categorías raíz (por id). nivel 1 = hijas directas, 2 = nietas, etc. Evita ciclos. */
function descendientes(categorias, idsRaiz, soloDirectas) {
  const hijos = new Map()
  for (const c of categorias) if (c.parentId) { if (!hijos.has(c.parentId)) hijos.set(c.parentId, []); hijos.get(c.parentId).push(c) }
  const visto = new Set(idsRaiz), lista = []
  let frontera = idsRaiz.map(id => ({ id, nivel: 0 }))
  while (frontera.length) {
    const sig = []
    for (const { id, nivel } of frontera) {
      if (soloDirectas && nivel >= 1) continue
      for (const h of hijos.get(id) || []) { if (visto.has(h.id)) continue; visto.add(h.id); lista.push({ cat: h, nivel: nivel + 1 }); sig.push({ id: h.id, nivel: nivel + 1 }) }
    }
    frontera = sig
  }
  return lista
}
function listaCorta(slugs, max = 12) { return slugs.slice(0, max).join(', ') + (slugs.length > max ? ` y ${slugs.length - max} más` : '') }

/** Copia, campo por campo, los videos de la categoría origen a las destino que YA tienen un video en ese campo. */
function planearPropagacion(origen, destinos, campos, respetarPropios, nube) {
  const cambios = [], valoresOrigen = {}; let conservados = 0, yaEstan = 0
  for (const campo of campos) {
    if (!claseDeVideo(origen[campo], nube)) continue
    valoresOrigen[campo] = origen[campo].trim()
    for (const d of destinos) {
      const claseHija = claseDeVideo(d[campo], nube); if (!claseHija) continue
      if (d[campo].trim() === valoresOrigen[campo]) { yaEstan++; continue }
      if (respetarPropios && claseHija === 'tu') { conservados++; continue }
      cambios.push({ delegado: 'category', modelo: 'Category', id: d.id, slug: d.slug, campo, antes: d[campo], clase: claseHija, despues: valoresOrigen[campo] })
    }
  }
  return { cambios, valoresOrigen, conservados, yaEstan }
}

function resumir(cambios) {
  const porCampo = {}, porClase = {}, porVideo = {}, cats = new Set()
  for (const c of cambios) { porCampo[c.campo] = (porCampo[c.campo] || 0) + 1; porClase[c.clase] = (porClase[c.clase] || 0) + 1; porVideo[c.antes.trim()] = (porVideo[c.antes.trim()] || 0) + 1; cats.add(c.id) }
  return { porCampo, porClase, porVideo, categorias: cats.size }
}
async function misVideos(prisma, categorias, nube) {
  const usos = {}
  const sumar = (v, donde) => { if (claseDeVideo(v, nube) === 'tu') (usos[v.trim()] = usos[v.trim()] || new Set()).add(donde) }
  for (const cat of categorias) for (const c of [...HERO, ...MENU]) sumar(cat[c], 'Category.' + c)
  try { if (prisma.homeSection) for (const f of await prisma.homeSection.findMany({ select: { mediaUrl: true } })) sumar(f.mediaUrl, 'HomeSection.mediaUrl') } catch (_) {}
  try { if (prisma.productImage) for (const f of await prisma.productImage.findMany({ select: { videoUrl: true } })) sumar(f.videoUrl, 'ProductImage.videoUrl') } catch (_) {}
  return usos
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
  let f = path.join(dir, `respaldo-videos-categorias-${sello}.json`)
  for (let k = 2; fs.existsSync(f); k++) f = path.join(dir, `respaldo-videos-categorias-${sello}_${k}.json`)
  return f
}
/** Mensaje de error de Cloudinary SIN credenciales */
function limpiarError(e, secretos) {
  let m = String((e && (e.message || e.error?.message)) || e || 'error desconocido')
  for (const s of secretos) if (s && s.length > 3) m = m.split(s).join('***')
  return m
}

async function run(prisma, argv, io = {}) {
  const log = io.log || console.log
  const dir = io.dir || __dirname
  const fetchImpl = io.fetch || (typeof fetch === 'function' ? fetch : null)
  if (io.nube === undefined) cargarEnvCloudinary(io.cwd || process.cwd())
  const nube = (io.nube !== undefined ? io.nube : process.env.CLOUDINARY_CLOUD_NAME || '').trim()
  const apiKey = (io.apiKey !== undefined ? io.apiKey : process.env.CLOUDINARY_API_KEY || '').trim()
  const apiSecret = (io.apiSecret !== undefined ? io.apiSecret : process.env.CLOUDINARY_API_SECRET || '').trim()
  const valor = (op) => { const i = argv.indexOf(op); return i >= 0 ? argv[i + 1] : undefined }
  const aplicar = argv.includes('--aplicar')

  // ── Deshacer ──
  if (argv.includes('--restaurar')) {
    const archivo = valor('--restaurar')
    if (!archivo || !fs.existsSync(archivo)) { log('No encuentro el archivo de respaldo: ' + (archivo || '(falta indicarlo)')); return { error: 'sin_archivo' } }
    const r = JSON.parse(fs.readFileSync(archivo, 'utf8'))
    try { const filas = await guardar(prisma, r.cambios, c => c.antes); log(`LISTO. Se restauraron ${r.cambios.length} campos en ${filas} categorías, como estaban antes. (El video subido a Cloudinary no se borra.)`); return { restaurado: true, campos: r.cambios.length } }
    catch (e) { log('NO SE PUDO restaurar (no se cambió nada): ' + e.message); return { error: 'fallo' } }
  }
  if (!nube) { log('NO SE CAMBIÓ NADA. Falta CLOUDINARY_CLOUD_NAME en tu .env: hace falta para saber cuáles videos son tuyos.'); return { error: 'sin_nube' } }
  const categorias = await leerCategorias(prisma)

  // ── Listar ──
  if (argv.includes('--listar')) {
    const todos = {}, porClase = { tu: 0, local: 0, externo: 0 }
    for (const cat of categorias) for (const c of [...HERO, ...MENU]) { const k = claseDeVideo(cat[c], nube); if (k) { porClase[k]++; todos[cat[c].trim()] = (todos[cat[c].trim()] || 0) + 1 } }
    const mios = Object.entries(await misVideos(prisma, categorias, nube))
    const L = ['VIDEOS DE LAS CATEGORÍAS (solo lectura: no se cambió nada)', `Tu Cloudinary: ${nube}`, `Categorías: ${categorias.length}`, '']
    L.push(`Campos con video hoy: ${porClase.tu + porClase.local + porClase.externo}   (de TU Cloudinary: ${porClase.tu}, de otro sitio: ${porClase.externo}, ruta local: ${porClase.local})`, 'Los más usados:')
    const top = Object.entries(todos).sort((a, b) => b[1] - a[1]).slice(0, 12)
    if (!top.length) L.push('  (ninguno)')
    for (const [u, n] of top) L.push(`  - ${acortar(u)}   (x${n})`)
    L.push('', `Videos TUYOS que hay en la base (${mios.length}):`)
    if (!mios.length) L.push('  (ninguno)')
    for (const [u, donde] of mios.slice(0, 20)) L.push('  - ' + u + '   usado en: ' + [...donde].join(', '))
    L.push('', 'Siguiente paso: --archivo "C:\\ruta\\mi-video.mp4" para subir uno de tu PC, o --video "URL" para usar uno que ya está en tu Cloudinary.')
    log('\n' + L.join('\n') + '\n'); return { listado: true, ...porClase }
  }

  // ── Propagar de una categoría a sus hijas ──
  if (argv.includes('--propagar-de')) {
    const choques = ['--archivo', '--video', '--slug', '--incluir-hijas'].filter(o => argv.includes(o))
    if (choques.length) { log('NO SE CAMBIÓ NADA. --propagar-de copia los videos que YA tiene una categoría a sus hijas; no se combina con ' + choques.join(', ') + '.'); return { error: 'combinacion_invalida' } }
    const entrada = valor('--propagar-de')
    if (!entrada || /^--/.test(entrada)) { log('NO SE CAMBIÓ NADA. Falta el slug de la categoría de la que se copia:  --propagar-de women-ready-to-wear'); return { error: 'sin_origen' } }
    const rr = resolverSlug(entrada, categorias.map(c => c.slug))
    if (!rr.slug) {
      const l = [`NO SE CAMBIÓ NADA. No encontré la categoría «${rr.faltante}».`]
      if (rr.sugerencias.length) l.push(`  Parecidos: ${rr.sugerencias.join(', ')}`)
      l.push('  El slug es el nombre corto de la categoría, sin idioma ni /collections/ (por ejemplo women-ready-to-wear).')
      log('\n' + l.join('\n') + '\n'); return { error: 'slug_no_existe' }
    }
    let camposP = [...HERO, ...MENU]
    if (argv.includes('--solo')) { const sv = valor('--solo'); if (sv === 'hero') camposP = HERO; else if (sv === 'menu') camposP = MENU; else { log('NO SE CAMBIÓ NADA. --solo tiene que ser  hero  o  menu.'); return { error: 'solo_invalido' } } }
    const origen = categorias.find(c => c.slug === rr.slug)
    const soloDirectasP = argv.includes('--solo-directas'), respetarP = argv.includes('--respetar-propios')
    const desc = descendientes(categorias, [origen.id], soloDirectasP)
    const destinos = desc.map(d => d.cat)
    const planP = planearPropagacion(origen, destinos, camposP, respetarP, nube)
    const resP = resumir(planP.cambios)
    const L = [aplicar ? 'PROPAGAR LOS VIDEOS DE UNA CATEGORÍA A SUS HIJAS' : 'PROPAGAR LOS VIDEOS DE UNA CATEGORÍA A SUS HIJAS (VISTA PREVIA: no se cambió nada)', `Tu Cloudinary: ${nube}`]
    if (rr.nota) L.push(rr.nota)
    L.push(`Categoría de origen: ${origen.slug}`)
    const conVideo = Object.entries(planP.valoresOrigen)
    L.push(`Videos que tiene hoy (se copian campo por campo): ${conVideo.length}`)
    if (!conVideo.length) L.push('  (ninguno: esa categoría no tiene videos en los campos elegidos, no hay nada para copiar)')
    for (const [campo, v] of conVideo) L.push(`  ${campo.padEnd(14)} ${acortar(v)}`)
    const n1 = desc.filter(d => d.nivel === 1).length, nMas = desc.length - n1
    L.push('', `Categorías que reciben (${soloDirectasP ? 'solo hijas directas' : 'hijas, nietas y siguientes'}): ${destinos.length}${nMas ? ` (${n1} directas y ${nMas} de niveles más abajo)` : ''}`)
    if (!destinos.length) L.push('  (esa categoría no tiene hijas)')
    else L.push('  ' + listaCorta(destinos.map(d => d.slug)))
    L.push('', planP.cambios.length === 0 ? 'No hay nada para cambiar con esas opciones.' : `SE CAMBIARÍAN ${planP.cambios.length} campos en ${resP.categorias} categorías:`)
    for (const [k, n] of Object.entries(resP.porCampo).sort()) L.push(`  ${k.padEnd(16)} ${String(n).padStart(4)}`)
    if (planP.cambios.length) { L.push('  según el origen del video que se reemplaza:'); for (const [k, n] of Object.entries(resP.porClase)) L.push(`    ${String(n).padStart(4)}  ${ETIQUETA[k]}`) }
    if (planP.yaEstan) L.push(`  Ya tenían ese video: ${planP.yaEstan} campos (no se tocan).`)
    if (planP.conservados) L.push(`  Se conservan ${planP.conservados} videos tuyos por --respetar-propios.`)
    if (conVideo.length && destinos.length) L.push('  Solo se reemplazan campos de las hijas que YA tienen un video: no se agregan videos donde hoy no hay.')
    if (!aplicar || planP.cambios.length === 0) {
      if (!aplicar && planP.cambios.length) L.push('', 'NO SE CAMBIÓ NADA. Para aplicarlo, agregá --aplicar al mismo comando.')
      log('\n' + L.join('\n') + '\n'); return { aplicado: false, cambios: planP.cambios.length, categorias: resP.categorias, destinos: destinos.length }
    }
    const respaldoP = nombreRespaldo(dir)
    fs.writeFileSync(respaldoP, JSON.stringify({ fecha: new Date().toISOString(), propagadoDe: origen.slug, cambios: planP.cambios.map(({ delegado, modelo, id, slug, campo, antes }) => ({ delegado, modelo, id, slug, campo, antes })) }, null, 1))
    try {
      const filas = await guardar(prisma, planP.cambios, c => c.despues)
      L.push('', `LISTO. Se cambiaron ${planP.cambios.length} campos en ${filas} categorías.`, `Respaldo: ${path.relative(process.cwd(), respaldoP)}`, `Para deshacer:  node prisma/subir-video-y-cambiar-categorias-v3.js --restaurar ${path.relative(process.cwd(), respaldoP)}`)
      log('\n' + L.join('\n') + '\n'); return { aplicado: true, cambios: planP.cambios.length, categorias: filas, respaldo: respaldoP }
    } catch (e) { fs.rmSync(respaldoP, { force: true }); L.push('', 'NO SE CAMBIÓ NADA: falló al guardar (' + e.message + '). Se deshizo todo.'); log('\n' + L.join('\n') + '\n'); return { error: 'fallo' } }
  }

  // ── Opciones ──
  const tieneArchivo = argv.includes('--archivo'), tieneVideo = argv.includes('--video')
  if (tieneArchivo && tieneVideo) { log('NO SE CAMBIÓ NADA. Usá --archivo (sube uno de tu PC) o --video (uno que ya está en Cloudinary), pero no los dos.'); return { error: 'ambos' } }
  if (!tieneArchivo && !tieneVideo) { log('NO SE CAMBIÓ NADA. Indicá el video:  --archivo "C:\\ruta\\mi-video.mp4"  (sube uno de tu PC)  o  --video "URL"  (uno que ya está en tu Cloudinary).'); return { error: 'sin_video' } }
  let campos = [...HERO, ...MENU]
  if (argv.includes('--solo')) { const s = valor('--solo'); if (s === 'hero') campos = HERO; else if (s === 'menu') campos = MENU; else { log('NO SE CAMBIÓ NADA. --solo tiene que ser  hero  o  menu.'); return { error: 'solo_invalido' } } }
  let slugs = null; const notasSlug = [], faltantesSlug = []
  if (argv.includes('--slug')) {
    const v = valor('--slug')
    if (!v || /^--/.test(v)) { log('NO SE CAMBIÓ NADA. Falta la lista de categorías en  --slug a,b,c'); return { error: 'slug_invalido' } }
    const existentes = categorias.map(c => c.slug)
    slugs = []
    for (const entrada of v.split(',').map(x => x.trim()).filter(Boolean)) {
      const r = resolverSlug(entrada, existentes)
      if (r.slug) { if (!slugs.includes(r.slug)) slugs.push(r.slug); if (r.nota) notasSlug.push(r.nota) } else faltantesSlug.push(r)
    }
    if (slugs.length && argv.includes('--incluir-hijas')) {
      const raices = categorias.filter(c => slugs.includes(c.slug)).map(c => c.id)
      const hijas = descendientes(categorias, raices, argv.includes('--solo-directas')).map(d => d.cat.slug)
      const nuevas = hijas.filter(h => !slugs.includes(h))
      if (nuevas.length) { notasSlug.push(`Con --incluir-hijas se suman ${nuevas.length} categorías ${argv.includes('--solo-directas') ? 'hijas directas' : 'hijas, nietas y siguientes'}: ${listaCorta(nuevas)}`); slugs.push(...nuevas) }
      else notasSlug.push('Con --incluir-hijas: esas categorías no tienen hijas, se aplica solo a ellas.')
    }
    if (slugs.length === 0) {
      const l = ['NO SE CAMBIÓ NADA (y no se subió nada). No encontré ninguna categoría con ' + (faltantesSlug.length > 1 ? 'esos slug' : 'ese slug') + ': ' + faltantesSlug.map(f => '«' + f.faltante + '»').join(', ')]
      for (const f of faltantesSlug) if (f.sugerencias.length) l.push(`  Parecidos a «${f.faltante}»: ${f.sugerencias.join(', ')}`)
      l.push('  El slug es el nombre corto de la categoría, sin idioma ni /collections/ (por ejemplo new-for-her). Para ver cuáles hay:  node prisma/ver-dior-otros-lugares.js  o mirá la columna slug de Category en Prisma Studio.')
      log('\n' + l.join('\n') + '\n'); return { error: 'slug_no_existe' }
    }
  }
  if (argv.includes('--solo-directas') && !argv.includes('--incluir-hijas')) { log('NO SE CAMBIÓ NADA. --solo-directas solo tiene sentido junto con --incluir-hijas (o con --propagar-de).'); return { error: 'solo_directas_sin_hijas' } }
  const respetarPropios = argv.includes('--respetar-propios')
  const carpeta = argv.includes('--carpeta') ? (valor('--carpeta') || '') : CARPETA
  if (!carpeta || /^--/.test(carpeta) || /[^A-Za-z0-9_\-\/]/.test(carpeta)) { log('NO SE CAMBIÓ NADA. --carpeta solo admite letras, números, guion, guion bajo y barra (por ejemplo eshi/videos).'); return { error: 'carpeta_invalida' } }

  let video, archivo = null
  if (tieneVideo) {
    const motivo = validarVideo(valor('--video'), nube); if (motivo) { log('NO SE CAMBIÓ NADA. ' + motivo); return { error: 'video_invalido' } }
    video = valor('--video')
  } else {
    archivo = revisarArchivo(valor('--archivo'), io.maxMB || MAX_MB)
    if (archivo.error) { log('NO SE CAMBIÓ NADA. ' + archivo.error); return { error: 'archivo_invalido' } }
    if (aplicar && (!apiKey || !apiSecret)) { log('NO SE CAMBIÓ NADA. Para subir el video hacen falta CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en tu .env (las mismas que usa tu panel de administración).'); return { error: 'sin_credenciales' } }
    video = `https://res.cloudinary.com/${nube}/video/upload/<se-conoce-al-subir>`
  }

  // ── Informe del plan ──
  const comprobarOn = !argv.includes('--sin-comprobar') && !!fetchImpl
  const plan0 = planear(categorias, { video, campos, slugs, respetarPropios, nube })
  const L = [aplicar ? 'SUBIR VIDEO Y CAMBIAR LAS CATEGORÍAS' : 'SUBIR VIDEO Y CAMBIAR LAS CATEGORÍAS (VISTA PREVIA: no se subió ni se cambió nada)', `Tu Cloudinary: ${nube}`]
  L.push(`Alcance: ${slugs ? 'categorías ' + slugs.join(', ') : 'todas las categorías'} (${plan0.consideradas}), campos ${argv.includes('--solo') ? valor('--solo') : 'hero y menu'}${respetarPropios ? ', respetando los videos que ya son tuyos' : ''}`)
  for (const n of notasSlug) L.push(n)
  for (const f of faltantesSlug) L.push(`AVISO: no encontré la categoría «${f.faltante}»${f.sugerencias.length ? ' (parecidos: ' + f.sugerencias.join(', ') + ')' : ''}. Se sigue con las demás.`)
  L.push('')
  if (archivo) {
    L.push(`Archivo de tu PC: ${path.basename(archivo.ruta)}  (${mb(archivo.bytes)} MB)`)
    L.push(`    se subiría a tu Cloudinary en la carpeta "${carpeta}" con el nombre "${archivo.nombre}"`)
    if (archivo.bytes < MIN_KB * 1000) L.push(`    AVISO: pesa menos de ${MIN_KB} KB: es muy poco para un video. Comprobá que el archivo sea el correcto y que se reproduzca.`)
    if (archivo.bytes > AVISO_MB * 1000000) L.push(`    AVISO: pesa más de ${AVISO_MB} MB: es mucho para un video que se reproduce solo. Conviene comprimirlo.`)
  } else {
    L.push(`Video elegido: ${video}`)
    if (comprobarOn) { const c = await comprobar(video, fetchImpl); L.push(lineasComprobacion(c)); if (!c.ok && aplicar) { L.push('', 'NO SE CAMBIÓ NADA: el video elegido no responde bien. Abrilo en el navegador, corregí la dirección y volvé a intentar (o usá --sin-comprobar si estás seguro).'); log('\n' + L.join('\n') + '\n'); return { error: 'video_no_responde' } } }
    else L.push('    comprobación omitida')
  }
  const res0 = resumir(plan0.cambios)
  L.push('', plan0.cambios.length === 0 ? 'No hay nada para cambiar en la base con esas opciones.' : `SE CAMBIARÍAN ${plan0.cambios.length} campos en ${res0.categorias} categorías:`)
  for (const [k, n] of Object.entries(res0.porCampo).sort()) L.push(`  ${k.padEnd(16)} ${String(n).padStart(4)}`)
  if (plan0.cambios.length) {
    L.push('  según el origen del video que se reemplaza:'); for (const [k, n] of Object.entries(res0.porClase)) L.push(`    ${String(n).padStart(4)}  ${ETIQUETA[k]}`)
    L.push('  videos que dejan de usarse:'); for (const [u, n] of Object.entries(res0.porVideo).sort((a, b) => b[1] - a[1]).slice(0, 12)) L.push(`    - ${acortar(u)}  (x${n})`)
  }
  if (plan0.yaEstan) L.push(`  Ya tenían ese video: ${plan0.yaEstan} campos (no se tocan).`)
  if (plan0.conservados) L.push(`  Se conservan ${plan0.conservados} videos tuyos por --respetar-propios.`)

  if (aplicar && archivo && plan0.cambios.length === 0) {
    L.push('', 'NO SE SUBIÓ NADA NI SE CAMBIÓ NADA: con esas opciones no hay ningún campo con video para reemplazar en la base. Revisá --slug, --solo y --respetar-propios.')
    log('\n' + L.join('\n') + '\n'); return { error: 'nada_que_cambiar' }
  }
  if (!aplicar) {
    if (plan0.cambios.length || archivo) L.push('', 'NO SE CAMBIÓ NADA. Para ' + (archivo ? 'subir el video y aplicar el cambio' : 'aplicarlo') + ', agregá --aplicar al mismo comando.')
    log('\n' + L.join('\n') + '\n'); return { aplicado: false, cambios: plan0.cambios.length, categorias: res0.categorias, archivo: !!archivo }
  }

  // ── Aplicar: 1) subir ──
  if (archivo) {
    let cloud = io.cloudinary
    if (!cloud) { cloud = require('cloudinary').v2; cloud.config({ cloud_name: nube, api_key: apiKey, api_secret: apiSecret }) }
    L.push('', `Subiendo ${path.basename(archivo.ruta)} (${mb(archivo.bytes)} MB) a Cloudinary`)
    let sub
    try { sub = await cloud.uploader.upload(archivo.ruta, { resource_type: 'video', folder: carpeta, public_id: archivo.nombre, overwrite: false, unique_filename: false, use_filename: false, timeout: 600000 }) }
    catch (e) { L.push('', 'NO SE CAMBIÓ NADA: falló la subida a Cloudinary: ' + limpiarError(e, [apiSecret, apiKey]), '  Revisá CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en tu .env, y tu conexión.'); log('\n' + L.join('\n') + '\n'); return { error: 'subida_fallida' } }
    if (!sub || !sub.secure_url || (sub.resource_type && sub.resource_type !== 'video')) { L.push('', 'NO SE CAMBIÓ NADA: Cloudinary no devolvió un video válido.'); log('\n' + L.join('\n') + '\n'); return { error: 'subida_invalida' } }
    video = sub.secure_url
    L.push(`    ${sub.existing ? 'Ya estaba subido: se usa el que existe' : 'Subido'}: ${video}`)
    if (comprobarOn) {
      const c = await comprobar(video, fetchImpl); L.push(lineasComprobacion(c))
      if (!c.ok) { L.push('', 'NO SE CAMBIÓ NADA EN LA BASE: el video se subió pero todavía no responde bien. Esperá un minuto y repetí con:  --video "' + video + '"'); log('\n' + L.join('\n') + '\n'); return { error: 'video_no_responde', url: video } }
    }
  }

  // ── Aplicar: 2) base de datos ──
  const plan = planear(categorias, { video, campos, slugs, respetarPropios, nube })
  const res = resumir(plan.cambios)
  if (plan.cambios.length === 0) { L.push('', 'No hay campos para cambiar en la base: todos ya tienen ese video o no hay videos que reemplazar.'); log('\n' + L.join('\n') + '\n'); return { aplicado: true, cambios: 0, url: video } }
  const respaldo = nombreRespaldo(dir)
  fs.writeFileSync(respaldo, JSON.stringify({ fecha: new Date().toISOString(), video, cambios: plan.cambios.map(({ delegado, modelo, id, slug, campo, antes }) => ({ delegado, modelo, id, slug, campo, antes })) }, null, 1))
  try {
    const filas = await guardar(prisma, plan.cambios, c => c.despues)
    L.push('', `LISTO. Se cambiaron ${plan.cambios.length} campos en ${filas} categorías.`, `Video usado: ${video}`, `Respaldo: ${path.relative(process.cwd(), respaldo)}`, `Para deshacer:  node prisma/subir-video-y-cambiar-categorias-v3.js --restaurar ${path.relative(process.cwd(), respaldo)}`)
    log('\n' + L.join('\n') + '\n'); return { aplicado: true, cambios: plan.cambios.length, categorias: filas, respaldo, url: video }
  } catch (e) {
    fs.rmSync(respaldo, { force: true })
    L.push('', 'NO SE CAMBIÓ NADA EN LA BASE: falló al guardar (' + e.message + '). Se deshizo todo.', `El video quedó subido en Cloudinary; para reintentar sin subirlo de nuevo:  --video "${video}"`)
    log('\n' + L.join('\n') + '\n'); return { error: 'fallo', url: video }
  }
}

module.exports = { run, planear, resolverSlug, descendientes, planearPropagacion, claseDeVideo, validarVideo, revisarArchivo, nombreCloudinary, cargarEnvCloudinary, limpiarError, HERO, MENU }

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  run(prisma, process.argv.slice(2))
    .catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 })
    .finally(() => prisma.$disconnect())
}
