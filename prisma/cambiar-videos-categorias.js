// CAMBIA TODOS LOS VIDEOS DE LAS CATEGORÍAS por UN video tuyo de Cloudinary.
//
// Qué toca (y solo esto): Category.heroVideo1, heroVideo2 y menuCard1Src a menuCard4Src.
// Cambia un campo cuando su valor es la dirección de un VIDEO (de cualquier origen: w3schools, Dior, otro sitio, tu Cloudinary o una ruta local que empiece con /).
// No toca fotos, posters, textos ni nada más, y no toca la portada (HomeSection).
//
// Uso, parado en la carpeta del sitio (la dirección va ENTRE COMILLAS DOBLES RECTAS, porque puede llevar comas):
//   node prisma/cambiar-videos-categorias.js --listar                              muestra qué videos hay hoy en las categorías y cuáles son TUYOS (no cambia nada)
//   node prisma/cambiar-videos-categorias.js --video "URL"                         VISTA PREVIA: no cambia nada
//   node prisma/cambiar-videos-categorias.js --video "URL" --aplicar               aplica (antes guarda un respaldo)
//   node prisma/cambiar-videos-categorias.js --restaurar prisma/respaldo-videos-categorias-AAAAMMDDHHMMSS.json    deshace
// Opciones (se pueden combinar):
//   --solo hero        solo heroVideo1 y heroVideo2 (los de la página de la categoría)
//   --solo menu        solo menuCard1Src a menuCard4Src (los del menú)
//   --slug a,b,c       solo las categorías con esos slug (separados por comas, sin espacios)
//   --respetar-propios no cambia los videos que ya son de TU Cloudinary (por defecto SÍ se cambian: pediste cambiar todos)
//   --sin-comprobar    no consulta si el video de reemplazo carga
//
// Si tu sitio local usa la base de Neon, esto modifica PRODUCCIÓN (y por lo tanto lo que ve la app). Por eso hay vista previa y respaldo.
// Hace falta CLOUDINARY_CLOUD_NAME en tu .env: el video elegido tiene que ser de TU cuenta (res.cloudinary.com/<tu nube>/video/upload/<archivo>).

const fs = require('fs')
const path = require('path')

const HERO = ['heroVideo1', 'heroVideo2']
const MENU = ['menuCard1Src', 'menuCard2Src', 'menuCard3Src', 'menuCard4Src']
const VIDEO_EXT = /\.(mp4|webm|mov|m4v|m3u8)(?=[?#]|$)/i
const RUTA_LOCAL_VIDEO = /^\/[^\s]+\.(mp4|webm|mov|m4v|m3u8)(\?\S*)?$/i
const AVISO_MB = 15

function partes(url) { try { const u = new URL(url); return { host: u.hostname.toLowerCase(), ruta: u.pathname } } catch (_) { return null } }
function esUnaDireccion(v) { return typeof v === 'string' && /^https?:\/\/\S+$/.test(v.trim()) }
function esMio(url, nube) { const p = partes(url); return !!p && p.host === 'res.cloudinary.com' && !!nube && p.ruta.split('/')[1] === nube }
/** 'tu' | 'local' | 'externo' si el valor es un video; null si no lo es */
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

async function leerCategorias(prisma) {
  const select = { id: true, slug: true }; for (const c of [...HERO, ...MENU]) select[c] = true
  return prisma.category.findMany({ select })
}

function planear(categorias, { video, campos, slugs, respetarPropios, nube }) {
  const cambios = [], conservados = { tu: 0 }, yaEstan = { n: 0 }
  const elegidas = slugs ? categorias.filter(c => slugs.includes(c.slug)) : categorias
  for (const cat of elegidas) {
    for (const campo of campos) {
      const clase = claseDeVideo(cat[campo], nube)
      if (!clase) continue
      if (cat[campo].trim() === video) { yaEstan.n++; continue }
      if (respetarPropios && clase === 'tu') { conservados.tu++; continue }
      cambios.push({ delegado: 'category', modelo: 'Category', id: cat.id, slug: cat.slug, campo, antes: cat[campo], clase, despues: video })
    }
  }
  const faltantes = slugs ? slugs.filter(s => !categorias.some(c => c.slug === s)) : []
  return { cambios, conservados: conservados.tu, yaEstan: yaEstan.n, faltantes, consideradas: elegidas.length }
}

function resumir(cambios) {
  const porCampo = {}, porClase = {}, porVideo = {}, categorias = new Set()
  for (const c of cambios) { porCampo[c.campo] = (porCampo[c.campo] || 0) + 1; porClase[c.clase] = (porClase[c.clase] || 0) + 1; porVideo[c.antes.trim()] = (porVideo[c.antes.trim()] || 0) + 1; categorias.add(c.id) }
  return { porCampo, porClase, porVideo, categorias: categorias.size }
}

async function misVideos(prisma, categorias, nube) {
  const usos = {}
  const sumar = (v, donde) => { if (claseDeVideo(v, nube) === 'tu') (usos[v.trim()] = usos[v.trim()] || new Set()).add(donde) }
  for (const cat of categorias) for (const c of [...HERO, ...MENU]) sumar(cat[c], 'Category.' + c)
  try { if (prisma.homeSection) for (const f of await prisma.homeSection.findMany({ select: { mediaUrl: true } })) sumar(f.mediaUrl, 'HomeSection.mediaUrl') } catch (_) {}
  try { if (prisma.productImage) for (const f of await prisma.productImage.findMany({ select: { videoUrl: true } })) sumar(f.videoUrl, 'ProductImage.videoUrl') } catch (_) {}
  return usos
}

async function guardar(prisma, cambios, campoValor) {
  const porFila = new Map()
  for (const c of cambios) { if (!porFila.has(c.id)) porFila.set(c.id, { id: c.id, data: {} }); porFila.get(c.id).data[c.campo] = campoValor(c) }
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

async function run(prisma, argv, io = {}) {
  const log = io.log || console.log
  const dir = io.dir || __dirname
  const fetchImpl = io.fetch || (typeof fetch === 'function' ? fetch : null)
  const nube = (io.nube !== undefined ? io.nube : process.env.CLOUDINARY_CLOUD_NAME || '').trim()
  const valor = (op) => { const i = argv.indexOf(op); return i >= 0 ? argv[i + 1] : undefined }
  const aplicar = argv.includes('--aplicar')

  // ── Deshacer ──
  if (argv.includes('--restaurar')) {
    const archivo = valor('--restaurar')
    if (!archivo || !fs.existsSync(archivo)) { log('No encuentro el archivo de respaldo: ' + (archivo || '(falta indicarlo)')); return { error: 'sin_archivo' } }
    const r = JSON.parse(fs.readFileSync(archivo, 'utf8'))
    try { const filas = await guardar(prisma, r.cambios, c => c.antes); log(`LISTO. Se restauraron ${r.cambios.length} campos en ${filas} categorías, como estaban antes.`); return { restaurado: true, campos: r.cambios.length } }
    catch (e) { log('NO SE PUDO restaurar (no se cambió nada): ' + e.message); return { error: 'fallo' } }
  }
  if (!nube) { log('NO SE CAMBIÓ NADA. Falta CLOUDINARY_CLOUD_NAME en tu entorno (.env): hace falta para saber cuáles videos son tuyos.'); return { error: 'sin_nube' } }

  const categorias = await leerCategorias(prisma)

  // ── Listar ──
  if (argv.includes('--listar')) {
    const todos = {}, porClase = { tu: 0, local: 0, externo: 0 }
    for (const cat of categorias) for (const c of [...HERO, ...MENU]) { const k = claseDeVideo(cat[c], nube); if (k) { porClase[k]++; todos[cat[c].trim()] = (todos[cat[c].trim()] || 0) + 1 } }
    const mios = Object.entries(await misVideos(prisma, categorias, nube))
    const L = ['VIDEOS DE LAS CATEGORÍAS (solo lectura: no se cambió nada)', `Tu Cloudinary: ${nube}`, `Categorías: ${categorias.length}`, '']
    L.push(`Campos con video hoy: ${porClase.tu + porClase.local + porClase.externo}   (de TU Cloudinary: ${porClase.tu}, de otro sitio: ${porClase.externo}, ruta local: ${porClase.local})`)
    L.push('Los más usados:')
    const top = Object.entries(todos).sort((a, b) => b[1] - a[1]).slice(0, 12)
    if (top.length === 0) L.push('  (ninguno)')
    for (const [u, n] of top) L.push(`  - ${acortar(u)}   (x${n})`)
    L.push('', `Videos TUYOS que hay en la base (${mios.length}), para elegir el que va a quedar:`)
    if (mios.length === 0) L.push('  (ninguno: subí uno desde el panel de administración o desde Cloudinary)')
    for (const [u, donde] of mios.slice(0, 20)) L.push('  - ' + u + '   usado en: ' + [...donde].join(', '))
    L.push('', 'Siguiente paso: la vista previa con  --video "URL"  (la dirección de TU video, entre comillas).')
    log('\n' + L.join('\n') + '\n')
    return { listado: true, ...porClase }
  }

  // ── Opciones ──
  const motivo = validarVideo(valor('--video'), nube)
  if (!argv.includes('--video') || motivo) { const m = !argv.includes('--video') ? 'Indicá el video con  --video "URL"  (un video de TU Cloudinary, entre comillas).' : motivo; log('NO SE CAMBIÓ NADA. ' + m); return { error: argv.includes('--video') ? 'video_invalido' : 'sin_video' } }
  const video = valor('--video')
  let campos = [...HERO, ...MENU]
  if (argv.includes('--solo')) {
    const s = valor('--solo')
    if (s === 'hero') campos = HERO; else if (s === 'menu') campos = MENU
    else { log('NO SE CAMBIÓ NADA. --solo tiene que ser  hero  o  menu.'); return { error: 'solo_invalido' } }
  }
  let slugs = null
  if (argv.includes('--slug')) {
    const v = valor('--slug')
    if (!v || /^--/.test(v)) { log('NO SE CAMBIÓ NADA. Falta la lista de categorías en  --slug a,b,c'); return { error: 'slug_invalido' } }
    slugs = v.split(',').map(x => x.trim()).filter(Boolean)
  }
  const respetarPropios = argv.includes('--respetar-propios')

  const plan = planear(categorias, { video, campos, slugs, respetarPropios, nube })
  const res = resumir(plan.cambios)
  const L = [aplicar ? 'CAMBIO DE VIDEOS DE LAS CATEGORÍAS' : 'CAMBIO DE VIDEOS DE LAS CATEGORÍAS (VISTA PREVIA: no se cambió nada)', `Tu Cloudinary: ${nube}`]
  L.push(`Alcance: ${slugs ? 'categorías ' + slugs.join(', ') : 'todas las categorías'} (${plan.consideradas}), campos ${argv.includes('--solo') ? valor('--solo') : 'hero y menu'}${respetarPropios ? ', respetando los videos que ya son tuyos' : ''}`)
  if (plan.faltantes.length) L.push(`AVISO: no existe(n) estas categorías: ${plan.faltantes.join(', ')}`)
  L.push('')
  const verif = comprobarOn(argv) && fetchImpl ? await comprobar(video, fetchImpl) : null
  let linea = `Video elegido: ${video}`
  if (verif) {
    linea += verif.ok ? `\n    comprobación: responde ${verif.estado}, tipo ${verif.tipo || '(sin dato)'}${verif.bytes ? ', ' + mb(verif.bytes) + ' MB' : ''}` : `\n    comprobación: NO RESPONDE BIEN (${verif.estado || verif.error || 'sin respuesta'})`
    if (verif.ok && verif.tipo && !/^video\//i.test(verif.tipo)) linea += '\n    AVISO: el tipo no es de video'
    if (verif.ok && verif.bytes > AVISO_MB * 1000000) linea += `\n    AVISO: pesa más de ${AVISO_MB} MB: es mucho para un video que se reproduce solo`
  } else linea += '\n    comprobación omitida'
  L.push(linea, '')
  L.push(plan.cambios.length === 0 ? 'No hay nada para cambiar con esas opciones.' : `SE CAMBIARÍAN ${plan.cambios.length} campos en ${res.categorias} categorías:`)
  for (const [k, n] of Object.entries(res.porCampo).sort()) L.push(`  ${k.padEnd(16)} ${String(n).padStart(4)}`)
  if (plan.cambios.length) {
    L.push('  según el origen del video que se reemplaza:')
    for (const [k, n] of Object.entries(res.porClase)) L.push(`    ${String(n).padStart(4)}  ${ETIQUETA[k]}`)
    L.push('  videos que dejan de usarse:')
    for (const [u, n] of Object.entries(res.porVideo).sort((a, b) => b[1] - a[1]).slice(0, 12)) L.push(`    - ${acortar(u)}  (x${n})`)
  }
  if (plan.yaEstan) L.push(`  Ya tenían ese video: ${plan.yaEstan} campos (no se tocan).`)
  if (plan.conservados) L.push(`  Se conservan ${plan.conservados} videos tuyos por --respetar-propios.`)

  if (!aplicar || plan.cambios.length === 0) {
    if (!aplicar && plan.cambios.length) L.push('', 'NO SE CAMBIÓ NADA. Para aplicarlo, agregá --aplicar al mismo comando.')
    log('\n' + L.join('\n') + '\n')
    return { aplicado: false, cambios: plan.cambios.length, categorias: res.categorias }
  }
  if (verif && !verif.ok) { L.push('', 'NO SE CAMBIÓ NADA: el video elegido no responde bien. Abrilo en el navegador, corregí la dirección y volvé a intentar (o usá --sin-comprobar si estás seguro).'); log('\n' + L.join('\n') + '\n'); return { error: 'video_no_responde' } }

  const respaldo = nombreRespaldo(dir)
  fs.writeFileSync(respaldo, JSON.stringify({ fecha: new Date().toISOString(), video, cambios: plan.cambios.map(({ delegado, modelo, id, slug, campo, antes }) => ({ delegado, modelo, id, slug, campo, antes })) }, null, 1))
  try { const filas = await guardar(prisma, plan.cambios, c => c.despues); L.push('', `LISTO. Se cambiaron ${plan.cambios.length} campos en ${filas} categorías.`, `Respaldo: ${path.relative(process.cwd(), respaldo)}`, `Para deshacer:  node prisma/cambiar-videos-categorias.js --restaurar ${path.relative(process.cwd(), respaldo)}`); log('\n' + L.join('\n') + '\n'); return { aplicado: true, cambios: plan.cambios.length, categorias: filas, respaldo } }
  catch (e) { fs.rmSync(respaldo, { force: true }); L.push('', 'NO SE CAMBIÓ NADA: falló al guardar (' + e.message + '). Se deshizo todo.'); log('\n' + L.join('\n') + '\n'); return { error: 'fallo' } }
}
function comprobarOn(argv) { return !argv.includes('--sin-comprobar') }

module.exports = { run, planear, claseDeVideo, validarVideo, HERO, MENU }

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  run(prisma, process.argv.slice(2))
    .catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 })
    .finally(() => prisma.$disconnect())
}
