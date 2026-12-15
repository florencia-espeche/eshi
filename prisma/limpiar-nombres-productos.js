// Quita el texto "Dior" de los nombres de los productos (campos name y nameEs).
//
// Uso, parado en la carpeta del sitio:
//   node prisma/limpiar-nombres-productos.js                    MUESTRA qué cambiaría ("antes → después"). No cambia nada.
//   node prisma/limpiar-nombres-productos.js --aplicar          guarda los cambios (antes hace un respaldo)
//   node prisma/limpiar-nombres-productos.js --restaurar ARCHIVO   vuelve los nombres a como estaban, desde un respaldo
//
// Para la base de producción (Neon), se corre igual pero con la DATABASE_URL de Neon cargada en la terminal.
//
// Reglas:
//  - Se saca la palabra entera "Dior" (mayúsculas o minúsculas), también "Christian Dior", "Dior's" y los "by / de / from / of"
//    que la acompañan ("Saddle Bag by Dior" → "Saddle Bag"). Se limpian los espacios, guiones y paréntesis que quedan sueltos.
//  - Si "dior" está DENTRO de otra palabra ("Dioriviera", "Diorly") no se toca, igual que hace scripts/brand-to-placeholder.ts.
//  - Si el nombre quedaría vacío, no se toca y se avisa.
//  - No se cambia el slug (la dirección web del producto) ni la descripción: solo el nombre.
//  - Se puede correr más de una vez: lo que ya está limpio no se vuelve a tocar.

const fs = require('fs')
const path = require('path')

// "Dior" como palabra entera, con un posible "Christian" delante, "'s" detrás y un "by/de/from/of" antes
const MARCA = /(?:(?<![\p{L}\p{N}])(?:by|de|from|of)\s+)?(?<![\p{L}\p{N}])(?:christian[\s\-–—]+)?dior(?:['’]s)?(?![\p{L}\p{N}])/giu
const SEP = '\\s\\-–—|:;,./&+·'

function limpiarNombre(nombre) {
  if (typeof nombre !== 'string' || !/dior/i.test(nombre)) return nombre
  let s = nombre.replace(MARCA, ' ')
  if (s === nombre) return nombre                                        // "dior" dentro de otra palabra: no se toca
  for (let i = 0; i < 4; i++) {                                           // paréntesis o comillas que quedaron vacíos (de adentro hacia afuera)
    const t = s.replace(/\(\s*\)|\[\s*\]|"\s*"|“\s*”|‘\s*’/g, ' ')
    if (t === s) break
    s = t
  }
  s = s.replace(/\s*([-–—|])\s*(?:[-–—|]\s*)+/g, ' $1 ')                 // separadores repetidos
  s = s.replace(new RegExp('^[' + SEP + ']+|[' + SEP + ']+$', 'g'), '')  // separadores sueltos al principio o al final
  s = s.replace(/\s{2,}/g, ' ').replace(/\s+([,;:.)\]])/g, '$1').replace(/([(\[])\s+/g, '$1').trim()
  return s || nombre                                                     // si quedó vacío, se deja como estaba
}

const quedaVacio = (n) => typeof n === 'string' && /dior/i.test(n) && n.replace(MARCA, ' ').replace(new RegExp('[' + SEP + '()\\[\\]"“”‘’\']+', 'g'), '').trim() === ''

async function run(prisma, argv, io = {}) {
  const log = io.log || console.log
  const dirRespaldo = io.dirRespaldo || __dirname
  const aplicar = argv.includes('--aplicar')
  const iRest = argv.indexOf('--restaurar')

  // ── Restaurar desde un respaldo ──────────────────────────────────────────
  if (iRest >= 0) {
    const archivo = argv[iRest + 1]
    if (!archivo || !fs.existsSync(archivo)) { log('No encuentro el archivo de respaldo: ' + (archivo || '(falta indicarlo)')); return { error: true } }
    const filas = JSON.parse(fs.readFileSync(archivo, 'utf8'))
    let ok = 0, faltan = 0
    for (const f of filas) {
      try { await prisma.product.update({ where: { id: f.id }, data: { name: f.name, nameEs: f.nameEs }, select: { id: true } }); ok++ }
      catch (e) { faltan++ }
    }
    log(`Restaurados: ${ok} productos${faltan ? ` · no se encontraron (borrados desde entonces): ${faltan}` : ''}`)
    return { restaurados: ok, faltan }
  }

  // ── Calcular los cambios ─────────────────────────────────────────────────
  const productos = await prisma.product.findMany({ select: { id: true, slug: true, name: true, nameEs: true }, orderBy: { slug: 'asc' } })
  const cambios = [], revisar = [], vacios = []
  for (const p of productos) {
    const name = limpiarNombre(p.name), nameEs = limpiarNombre(p.nameEs)
    if (quedaVacio(p.name) || quedaVacio(p.nameEs)) vacios.push(p)
    if (name !== p.name || nameEs !== p.nameEs) cambios.push({ ...p, nuevoName: name, nuevoNameEs: nameEs })
    else if (/dior/i.test(p.name || '') || /dior/i.test(p.nameEs || '')) revisar.push(p)   // sigue habiendo "dior" pero dentro de otra palabra
  }

  log(`Productos revisados: ${productos.length}`)
  log(`Nombres que cambian: ${cambios.length}\n`)
  for (const c of cambios) {
    if (c.nuevoName !== c.name) log(`  [${c.slug}]  nombre:     "${c.name}"  →  "${c.nuevoName}"`)
    if (c.nuevoNameEs !== c.nameEs) log(`  [${c.slug}]  en español: "${c.nameEs}"  →  "${c.nuevoNameEs}"`)
  }
  if (revisar.length) { log(`\nNo se tocan (la marca está dentro de otra palabra), por si querés revisarlos a mano:`); revisar.forEach(p => log(`  [${p.slug}]  "${p.name}"${p.nameEs ? `  /  "${p.nameEs}"` : ''}`)) }
  if (vacios.length) { log(`\nNo se tocan (el nombre quedaría vacío), hay que renombrarlos a mano:`); vacios.forEach(p => log(`  [${p.slug}]  "${p.name}"${p.nameEs ? `  /  "${p.nameEs}"` : ''}`)) }

  if (!aplicar) {
    log(cambios.length ? `\nNO SE CAMBIÓ NADA. Si los cambios están bien, ejecutá de nuevo con  --aplicar` : `\nNo hay nada que limpiar.`)
    return { cambios: cambios.length, aplicado: false, revisar: revisar.length, vacios: vacios.length }
  }
  if (!cambios.length) { log('\nNo hay nada que limpiar.'); return { cambios: 0, aplicado: false, revisar: revisar.length, vacios: vacios.length } }

  // ── Aplicar: primero el respaldo, después los cambios (todos juntos o ninguno) ──
  const sello = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
  const respaldo = path.join(dirRespaldo, `respaldo-nombres-${sello}.json`)
  fs.writeFileSync(respaldo, JSON.stringify(cambios.map(c => ({ id: c.id, slug: c.slug, name: c.name, nameEs: c.nameEs })), null, 2))
  await prisma.$transaction(cambios.map(c =>
    prisma.product.update({ where: { id: c.id }, data: { name: c.nuevoName, nameEs: c.nuevoNameEs }, select: { id: true } })))
  log(`\nLISTO. Se limpiaron ${cambios.length} productos.`)
  log(`Respaldo de los nombres anteriores: ${path.relative(process.cwd(), respaldo)}`)
  log(`Para deshacer:  node prisma/limpiar-nombres-productos.js --restaurar ${path.relative(process.cwd(), respaldo)}`)
  return { cambios: cambios.length, aplicado: true, respaldo, revisar: revisar.length, vacios: vacios.length }
}

module.exports = { limpiarNombre, run }

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  run(prisma, process.argv.slice(2))
    .catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 })
    .finally(() => prisma.$disconnect())
}
