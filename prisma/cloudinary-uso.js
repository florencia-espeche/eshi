// CLOUDINARY: USO DEL PLAN SIN ENTRAR A LA CONSOLA. ES DE SOLO LECTURA: no sube, no borra y no cambia nada.
//
// Usa las claves que ya tenés en el .env (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET) y le pregunta a la API de Cloudinary:
//   - cuántos créditos usaste y cuál es tu límite (lo que informa Cloudinary),
//   - el consumo de los últimos 30 días, DÍA POR DÍA (el plan gratuito mide con una ventana móvil de 30 días): ancho de banda, transformaciones y almacenamiento,
//   - los archivos más pesados de tu biblioteca (videos e imágenes).
// Uso, parado en la carpeta del sitio:
//   node prisma/cloudinary-uso.js
//   node prisma/cloudinary-uso.js --dias 14      (cuántos días mirar, entre 1 y 60; por defecto 30)
//   node prisma/cloudinary-uso.js --sin-archivos  (no lista los archivos más pesados)
// Hace unas 40 consultas a la API de administración, que admite 500 por hora. Nunca muestra tus claves.

const fs = require('fs')
const path = require('path')

const GB = 1024 ** 3, MB = 1024 ** 2
const num = (n, d = 1) => Number(n || 0).toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d })
const gb = (b) => num((b || 0) / GB, 2)
const mb = (b) => num((b || 0) / MB, 1)
const ent = (n) => Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 0 })

function cargarEnv(dir) {
  for (const f of ['.env.local', '.env']) {
    const archivo = path.join(dir, f); if (!fs.existsSync(archivo)) continue
    for (const linea of fs.readFileSync(archivo, 'utf8').split(/\r?\n/)) {
      if (/^\s*#/.test(linea)) continue
      const m = /^\s*(CLOUDINARY_[A-Z_]+)\s*=\s*(.*)$/.exec(linea)
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/\s+#.*$/, '').trim().replace(/^["']|["']$/g, '').trim()
    }
  }
}
/** Los errores del SDK de Cloudinary llegan como objeto ({ error: { message } }): se convierten en texto y se tapan las claves. */
function limpiarError(e, secretos) {
  let m = (e && (e.error && e.error.message)) || (e && e.message) || (typeof e === 'string' ? e : '') || 'error desconocido'
  for (const s of secretos) if (s && s.length > 3) m = String(m).split(s).join('***')
  return String(m)
}
const iso = (d) => d.toISOString().slice(0, 10)
const dma = (d) => `${String(d.getUTCDate()).padStart(2, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${d.getUTCFullYear()}`
const ultimosDias = (n, hoy) => Array.from({ length: n }, (_, k) => new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate() - k)))

/** Un día de la API → números simples (todo lo que falte cuenta como cero, porque Cloudinary puede agregar o quitar campos) */
function resumirDia(r) {
  r = r || {}
  const g = (o) => (o && typeof o === 'object' ? o : {})
  return {
    anchoBytes: Number(g(r.bandwidth).usage) || 0, anchoCred: Number(g(r.bandwidth).credits_usage) || 0,
    transf: Number(g(r.transformations).usage) || 0, transfCred: Number(g(r.transformations).credits_usage) || 0,
    almBytes: Number(g(r.storage).usage) || 0, almCred: Number(g(r.storage).credits_usage) || 0,
    otrosCred: (Number(g(r.impressions).credits_usage) || 0) + (Number(g(r.seconds_delivered).credits_usage) || 0),
  }
}
/** Suma de la ventana: ancho de banda + transformaciones (+ otros) de todos los días, más el MÁXIMO de almacenamiento (es un tamaño, no se suma) */
function agregar(dias) {
  const t = { anchoBytes: 0, anchoCred: 0, transf: 0, transfCred: 0, almBytes: 0, almCred: 0, otrosCred: 0 }
  for (const d of dias) { t.anchoBytes += d.anchoBytes; t.anchoCred += d.anchoCred; t.transf += d.transf; t.transfCred += d.transfCred; t.otrosCred += d.otrosCred; t.almBytes = Math.max(t.almBytes, d.almBytes); t.almCred = Math.max(t.almCred, d.almCred) }
  t.total = t.anchoCred + t.transfCred + t.otrosCred + t.almCred
  return t
}

function informe({ nube, actual, dias, fallidos, archivos, nDias }) {
  const L = [`CLOUDINARY: USO DEL PLAN (solo lectura, no se cambió nada)`, `Nube: ${nube}   Plan: ${actual && actual.plan ? actual.plan : '(no informado)'}   Datos al: ${actual && actual.last_updated ? actual.last_updated : '(no informado)'}`, '']
  const c = (actual && actual.credits) || {}
  if (c.limit) L.push(`LO QUE INFORMA CLOUDINARY: ${num(c.usage, 2)} créditos usados de ${num(c.limit, 0)}${c.used_percent !== undefined ? ` (${num(c.used_percent, 1)} %)` : ''}`, '')
  const ok = dias.filter(d => d.resumen)
  const t = agregar(ok.map(d => d.resumen))
  const limite = c.limit || 25
  L.push(`ÚLTIMOS ${nDias} DÍAS, DÍA POR DÍA (el plan gratuito mide con una ventana móvil de 30 días):`)
  L.push(`  Ancho de banda (lo que se descarga: videos e imágenes):  ${gb(t.anchoBytes)} GB  ->  ${num(t.anchoCred, 2)} créditos`)
  L.push(`  Transformaciones:                                         ${ent(t.transf)}  ->  ${num(t.transfCred, 2)} créditos`)
  L.push(`  Almacenamiento (se toma el máximo, no se suma):          ${gb(t.almBytes)} GB  ->  ${num(t.almCred, 2)} créditos`)
  if (t.otrosCred) L.push(`  Otros (impresiones o segundos de video):                  ${num(t.otrosCred, 2)} créditos`)
  L.push(`  TOTAL CALCULADO: ${num(t.total, 2)} créditos de ${num(limite, 0)} (${num((t.total / limite) * 100, 1)} %)`)
  if (fallidos.length) L.push(`  AVISO: no se pudieron leer ${fallidos.length} día(s) (${fallidos.slice(0, 5).join(', ')}${fallidos.length > 5 ? ' y más' : ''}): el total puede ser mayor.`)
  const partes = [['ANCHO DE BANDA', t.anchoCred], ['TRANSFORMACIONES', t.transfCred], ['ALMACENAMIENTO', t.almCred], ['OTROS', t.otrosCred]].sort((a, b) => b[1] - a[1])
  if (t.total > 0) L.push('', `QUÉ GASTA MÁS: ${partes[0][0]} (${num((partes[0][1] / t.total) * 100, 0)} % del total).`)
  if (t.total > 0 && partes[0][0] === 'ANCHO DE BANDA') L.push('  Es lo que se descarga: los videos y las imágenes que ven el sitio y la app. Lo bajan la caché de la app (versión nueva), los videos más livianos y menos visitas repetidas.')
  if (t.total > 0 && partes[0][0] === 'TRANSFORMACIONES') L.push('  Son las versiones que Cloudinary genera al vuelo (tamaños y formatos distintos). Se reduce usando pocos tamaños fijos.')
  if (t.total > 0 && partes[0][0] === 'ALMACENAMIENTO') L.push('  Es lo que tenés guardado. Se reduce borrando archivos que ya no usás.')
  const top = [...ok].sort((a, b) => b.resumen.anchoBytes - a.resumen.anchoBytes).slice(0, 5).filter(d => d.resumen.anchoBytes > 0)
  if (top.length) { L.push('', 'LOS 5 DÍAS CON MÁS DESCARGA:'); for (const d of top) L.push(`  ${d.fecha}   ${mb(d.resumen.anchoBytes).padStart(9)} MB   ${num(d.resumen.anchoCred, 2)} créditos`) }
  if (ok.length) { L.push('', 'DESCARGA POR DÍA (MB):'); const max = Math.max(...ok.map(d => d.resumen.anchoBytes), 1); for (const d of [...ok].reverse()) L.push(`  ${d.fecha}  ${mb(d.resumen.anchoBytes).padStart(9)}  ${'#'.repeat(Math.round((d.resumen.anchoBytes / max) * 30))}`) }
  if (archivos) {
    L.push('', 'ARCHIVOS MÁS PESADOS DE TU BIBLIOTECA:')
    for (const [tipo, etiqueta] of [['video', 'Videos'], ['image', 'Imágenes']]) {
      const a = archivos[tipo]; if (!a) continue
      L.push(`  ${etiqueta}: ${ent(a.cantidad)} archivos, ${mb(a.bytes)} MB en total${a.truncado ? ' (lista parcial: hay más de los que se leen de una vez)' : ''}`)
      for (const r of a.top) L.push(`      ${mb(r.bytes).padStart(8)} MB   ${r.public_id}.${r.format || ''}`)
      if (a.error) L.push(`      (no se pudo leer la lista: ${a.error})`)
    }
  }
  return L.join('\n')
}

async function listarArchivos(cloudinary, tipo, secretos, maxPaginas = 4) {
  const res = { cantidad: 0, bytes: 0, top: [], truncado: false }
  let cursor, todos = []
  try {
    for (let p = 0; p < maxPaginas; p++) {
      const r = await cloudinary.api.resources({ resource_type: tipo, type: 'upload', max_results: 500, ...(cursor ? { next_cursor: cursor } : {}) })
      todos = todos.concat((r && r.resources) || [])
      cursor = r && r.next_cursor
      if (!cursor) break
      if (p === maxPaginas - 1) res.truncado = true
    }
  } catch (e) { res.error = limpiarError(e, secretos) }
  res.cantidad = todos.length; res.bytes = todos.reduce((n, r) => n + (Number(r.bytes) || 0), 0)
  res.top = [...todos].sort((a, b) => (Number(b.bytes) || 0) - (Number(a.bytes) || 0)).slice(0, 10).map(r => ({ public_id: r.public_id, format: r.format, bytes: Number(r.bytes) || 0 }))
  return res
}

async function run(io = {}) {
  const log = io.log || console.log, argv = io.argv || []
  if (io.nube === undefined) cargarEnv(io.cwd || process.cwd())
  const nube = (io.nube !== undefined ? io.nube : process.env.CLOUDINARY_CLOUD_NAME || '').trim()
  const apiKey = (io.apiKey !== undefined ? io.apiKey : process.env.CLOUDINARY_API_KEY || '').trim()
  const apiSecret = (io.apiSecret !== undefined ? io.apiSecret : process.env.CLOUDINARY_API_SECRET || '').trim()
  const secretos = [apiKey, apiSecret]
  const salir = (m, error) => { log(m); return { error } }
  let nDias = 30
  const i = argv.indexOf('--dias')
  if (i >= 0) { nDias = Number(argv[i + 1]); if (!Number.isInteger(nDias) || nDias < 1 || nDias > 60) return salir('--dias tiene que ser un número entero entre 1 y 60.', 'dias') }
  for (const a of argv) if (a.startsWith('--') && !['--dias', '--sin-archivos'].includes(a)) return salir(`No conozco la opción ${a}.`, 'opcion')
  if (!nube || !apiKey || !apiSecret) return salir('Faltan CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY o CLOUDINARY_API_SECRET en tu .env.', 'sin_credenciales')
  let cloudinary = io.cloudinary
  if (!cloudinary) { cloudinary = require('cloudinary').v2; cloudinary.config({ cloud_name: nube, api_key: apiKey, api_secret: apiSecret, secure: true }) }

  let actual
  try { actual = await cloudinary.api.usage() }
  catch (e) { return salir(`No se pudo consultar a Cloudinary: ${limpiarError(e, secretos)}\n  Revisá las tres variables CLOUDINARY_ de tu .env. Si dice que se pasó el límite, la consulta también puede estar bloqueada.`, 'api') }

  // día por día; la API de usage acepta la fecha como yyyy-mm-dd y, según la versión, como dd-mm-yyyy: se prueba una y, si la rechaza, la otra
  const hoy = io.hoy || new Date()
  let formato = iso
  const dias = [], fallidos = []
  for (const d of ultimosDias(nDias, hoy)) {
    let r, ultimoError
    for (const f of [formato, formato === iso ? dma : iso]) {
      try { r = await cloudinary.api.usage({ date: f(d) }); formato = f; ultimoError = null; break } catch (e) { ultimoError = e }
    }
    if (r) dias.push({ fecha: iso(d), resumen: resumirDia(r) })
    else { fallidos.push(iso(d)); dias.push({ fecha: iso(d), resumen: null, error: limpiarError(ultimoError, secretos) }) }
  }
  if (fallidos.length === nDias) return salir(`No se pudo leer el detalle por día: ${dias[0].error}`, 'dias_api')

  let archivos = null
  if (!argv.includes('--sin-archivos')) { archivos = {}; for (const tipo of ['video', 'image']) archivos[tipo] = await listarArchivos(cloudinary, tipo, secretos) }
  log('\n' + informe({ nube, actual, dias, fallidos, archivos, nDias }) + '\n')
  return { ok: true, actual, dias, fallidos, archivos, total: agregar(dias.filter(d => d.resumen).map(d => d.resumen)).total }
}

module.exports = { run, resumirDia, agregar, informe, limpiarError }

if (require.main === module) run({ argv: process.argv.slice(2) }).then(r => { if (r && r.error) process.exitCode = 1 }).catch(e => { console.error('ERROR:', e && e.message ? e.message : e); process.exitCode = 1 })
