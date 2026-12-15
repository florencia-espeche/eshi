// COPIA un producto existente, con todas sus propiedades, a una categoría y, si querés, a sus categorías hijas: crea UNA copia en cada categoría de destino.
//
// Uso, parado en la carpeta del sitio:
//   node prisma/copiar-producto.js --producto lady-dior-bag-medium-black --categoria gifts --incluir-hijas          VISTA PREVIA: no crea nada
//   node prisma/copiar-producto.js --producto lady-dior-bag-medium-black --categoria gifts --incluir-hijas --aplicar   crea las copias
//   node prisma/copiar-producto.js --restaurar prisma/respaldo-copias-AAAAMMDDHHMMSS.json                              deshace: BORRA esas copias
// Opciones:
//   --producto slug[,slug2]       producto(s) a copiar (también se entiende la ruta de la página: en/product/slug)
//   --categoria slug[,slug2]      categoría(s) de destino (también se entiende la ruta de la página: en/collections/gifts)
//   --incluir-hijas               además, todas sus categorías hijas, nietas y siguientes
//   --solo-directas               con --incluir-hijas: solo las hijas directas (un nivel), que es lo que muestra la página de la categoría
//   --sin-raiz                    con --incluir-hijas: copia solo en las hijas, no en la categoría que elegiste
//   --ignorar-categorias a,b      NO copia en esas categorías NI en sus descendientes (hace falta --incluir-hijas)
//   --stock N                     stock de cada variante de las copias (por defecto, el mismo que el original)
//   --sin-relaciones              no copia la lista de «productos relacionados»
//   --limite N                    copia como máximo en N categorías (por orden de slug): para probar de a poco
//   --detalle                     en la vista previa, lista TODAS las copias (por defecto, las primeras 12)
//   --aplicar                     crea las copias de verdad
//   --restaurar "respaldo"        borra las copias que creó una ejecución anterior (se usa solo)
//
// QUÉ SE COPIA: nombre, descripción, versión en español, precio, precio anterior, género, destacado, nuevo, los 6 campos de acordeón (detalles, envío y pago, en los dos idiomas),
//   todas las variantes (color, talle, stock y precio propio), todas las imágenes y videos (con su color, su posición y su texto alternativo) y la lista de productos relacionados.
// QUÉ NO SE COPIA: las reseñas, los favoritos y los pedidos, que pertenecen al producto original.
// DATOS ÚNICOS: cada copia recibe un slug nuevo (slug-original + slug de la categoría) y SKU nuevos (SKU original + código de la categoría). Si la copia ya existe, se saltea: se puede repetir sin duplicar.
// IMÁGENES Y VIDEOS: las copias usan los MISMOS archivos de Cloudinary que el original (no se duplican). Las filas de las copias no llevan identificador de Cloudinary a propósito, para que borrar una copia
//   desde el panel de administración no destruya los archivos del original.
// Si tu sitio local usa la base de Neon, esto modifica PRODUCCIÓN. Por eso hay vista previa, respaldo y --restaurar.

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const BOOLEANAS = new Set(['--incluir-hijas', '--solo-directas', '--sin-raiz', '--sin-relaciones', '--detalle', '--aplicar'])
const CON_VALOR = new Set(['--producto', '--categoria', '--ignorar-categorias', '--stock', '--limite', '--restaurar'])
const listaCorta = (l, max = 12) => l.slice(0, max).join(', ') + (l.length > max ? ` y ${l.length - max} más` : '')

function leerOpciones(argv) {
  const o = { valores: {}, bool: new Set() }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) return { error: `Sobra este texto: «${a}». Si es una ruta con espacios, ponela ENTRE COMILLAS DOBLES RECTAS.` }
    if (BOOLEANAS.has(a)) { o.bool.add(a); continue }
    if (!CON_VALOR.has(a)) return { error: `No conozco la opción ${a}. Revisá cómo está escrita.` }
    const v = argv[i + 1]
    if (v === undefined || v.startsWith('--')) return { error: `Falta el valor de ${a}.` }
    ;(o.valores[a] = o.valores[a] || []).push(v); i++
  }
  return { o }
}
/** Distancia de edición (cuántas letras hay que cambiar, agregar o quitar para pasar de un texto al otro) */
function distancia(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m
  let previa = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) { const actual = [i]; for (let j = 1; j <= n; j++) actual[j] = Math.min(previa[j] + 1, actual[j - 1] + 1, previa[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); previa = actual }
  return previa[n]
}
function resolverSlug(entrada, existentes, prefijos) {
  const crudo = String(entrada || '').trim()
  const sinBarras = crudo.replace(/^https?:\/\/[^/]+/i, '').split(/[?#]/)[0].replace(/^\/+|\/+$/g, '')
  const cand = []; const ag = (c) => { if (c && !cand.includes(c)) cand.push(c) }
  ag(crudo); ag(sinBarras)
  for (const p of prefijos) { ag(sinBarras.replace(new RegExp('^(es|en)\\/' + p + '\\/', 'i'), '')); ag(sinBarras.replace(new RegExp('^' + p + '\\/', 'i'), '')) }
  for (const c of cand) if (existentes.includes(c)) return c === crudo ? { slug: c } : { slug: c, nota: `Interpreté «${crudo}» como «${c}».` }
  const ultimo = (sinBarras.split('/').filter(Boolean).pop() || crudo).toLowerCase()
  // sugerencias: los que contienen lo escrito, los contenidos en lo escrito y los que se parecen aunque haya un error de tipeo (distancia de edición chica)
  const tolerancia = Math.max(2, Math.floor(ultimo.length * 0.2))
  const parecidos = existentes.filter(e => ultimo && (e.toLowerCase().includes(ultimo) || ultimo.includes(e.toLowerCase()) || distancia(e.toLowerCase(), ultimo) <= tolerancia))
  parecidos.sort((a, b) => (Number(b.toLowerCase().includes(ultimo)) - Number(a.toLowerCase().includes(ultimo))) || (distancia(a.toLowerCase(), ultimo) - distancia(b.toLowerCase(), ultimo)))
  return { faltante: crudo, sugerencias: parecidos.slice(0, 6) }
}
function descendientes(categorias, idsRaiz) {
  const hijos = new Map()
  for (const c of categorias) if (c.parentId) { if (!hijos.has(c.parentId)) hijos.set(c.parentId, []); hijos.get(c.parentId).push(c) }
  const visto = new Set(idsRaiz), lista = []; let frontera = [...idsRaiz]
  while (frontera.length) { const sig = []; for (const id of frontera) for (const h of hijos.get(id) || []) { if (visto.has(h.id)) continue; visto.add(h.id); lista.push(h); sig.push(h.id) } frontera = sig }
  return lista
}
/** Código corto de una categoría para los SKU: iniciales de todas las palabras menos la última + las 3 primeras letras de la última (gifts-for-her = GFHER) */
function codigoCategoria(slug) {
  const p = String(slug).split('-').filter(Boolean)
  if (!p.length) return 'X'
  const c = p.length === 1 ? p[0].slice(0, 4) : p.slice(0, -1).map(x => x[0]).join('') + p[p.length - 1].slice(0, 3)
  return c.toUpperCase().replace(/[^A-Z0-9]/g, '') || 'X'
}
function nombreRespaldo(dir) {
  const sello = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
  let f = path.join(dir, `respaldo-copias-${sello}.json`)
  for (let k = 2; fs.existsSync(f); k++) f = path.join(dir, `respaldo-copias-${sello}_${k}.json`)
  return f
}
const TIPO_RESPALDO = 'copias-de-productos'
const SUFIJOS_SKU = ['', '-2', '-3', '-4', '-5', '-6']

async function restaurar(prisma, archivo, log) {
  if (!fs.existsSync(archivo)) { log('No encuentro el archivo de respaldo: ' + archivo); return { error: 'sin_archivo' } }
  let r; try { r = JSON.parse(fs.readFileSync(archivo, 'utf8')) } catch (e) { log('El archivo de respaldo no se pudo leer: ' + e.message); return { error: 'respaldo_ilegible' } }
  if (r.tipo !== TIPO_RESPALDO || !Array.isArray(r.copias)) { log('Ese archivo no es un respaldo de copias de productos (lo crea este mismo script).'); return { error: 'respaldo_invalido' } }
  const ids = r.copias.map(c => c.id)
  const existen = ids.length ? await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, slug: true } }) : []
  if (!existen.length) { log('\nNo hay nada para borrar: ninguna de las copias de ese respaldo existe ya.\n'); return { restaurado: true, borradas: 0 } }
  try { await prisma.$transaction([prisma.product.deleteMany({ where: { id: { in: existen.map(x => x.id) } } })]) }
  catch (e) { log(`NO SE PUDO deshacer (no se cambió nada): ${e.message}\n  Lo más probable es que alguna copia ya tenga pedidos: la base no permite borrar un producto con pedidos.`); return { error: 'fallo' } }
  log(`\nLISTO. Se borraron ${existen.length} copia(s) con sus variantes, imágenes y relaciones: ${listaCorta(existen.map(x => x.slug))}.\n  (Los archivos de Cloudinary no se tocan, y el producto original queda como estaba.)\n`)
  return { restaurado: true, borradas: existen.length }
}

async function run(prisma, argv, io = {}) {
  const log = io.log || console.log, dir = io.dir || __dirname
  const salir = (msg, error) => { log('NO SE CREÓ NADA. ' + msg); return { error } }
  const leido = leerOpciones(argv); if (leido.error) return salir(leido.error, 'opcion_invalida')
  const op = leido.o, val = (k) => (op.valores[k] || [])[0], aplicar = op.bool.has('--aplicar')
  if (op.valores['--restaurar']) {
    if (Object.keys(op.valores).length > 1 || op.bool.size) { log('NO SE CAMBIÓ NADA. --restaurar se usa solo, sin otras opciones.'); return { error: 'restaurar_solo' } }
    return restaurar(prisma, val('--restaurar'), log)
  }

  // ── Validaciones ──
  if (!op.valores['--producto']) return salir('Indicá el producto a copiar con  --producto slug.', 'sin_producto')
  if (!op.valores['--categoria']) return salir('Indicá la categoría de destino con  --categoria slug.', 'sin_categoria')
  const incluirHijas = op.bool.has('--incluir-hijas')
  for (const [k, nombre] of [['--solo-directas', '--solo-directas'], ['--sin-raiz', '--sin-raiz']]) if (op.bool.has(k) && !incluirHijas) return salir(`${nombre} solo se usa junto con --incluir-hijas.`, 'requiere_hijas')
  if (op.valores['--ignorar-categorias'] && !incluirHijas) return salir('--ignorar-categorias solo se usa junto con --incluir-hijas.', 'ignorar_sin_hijas')
  let limite = null
  if (op.valores['--limite']) { limite = Number(val('--limite')); if (!Number.isInteger(limite) || limite < 1) return salir('--limite tiene que ser un número entero mayor que 0.', 'limite') }
  let stock = null
  if (op.valores['--stock']) { stock = Number(val('--stock')); if (!/^\d+$/.test(val('--stock')) || !Number.isInteger(stock) || stock < 0) return salir('--stock tiene que ser un número entero, 0 o más.', 'stock') }

  // ── Productos de origen ──
  const notas = [], avisos = []
  const todosSlugs = (await prisma.product.findMany({ select: { slug: true } })).map(p => p.slug)
  const slugsOrigen = []
  for (const e of val('--producto').split(',').map(x => x.trim()).filter(Boolean)) {
    const r = resolverSlug(e, todosSlugs, ['product', 'products'])
    if (r.slug) { if (!slugsOrigen.includes(r.slug)) slugsOrigen.push(r.slug); if (r.nota) notas.push(r.nota) }
    else { const l = [`No encontré el producto «${r.faltante}».`]; if (r.sugerencias.length) l.push(`  Parecidos: ${r.sugerencias.join(', ')}`); return salir(l.join('\n'), 'producto_no_existe') }
  }

  // ── Categorías de destino ──
  const cats = await prisma.category.findMany({ select: { id: true, slug: true, parentId: true } })
  const existentes = cats.map(c => c.slug), raices = []
  for (const e of val('--categoria').split(',').map(x => x.trim()).filter(Boolean)) {
    const r = resolverSlug(e, existentes, ['collections'])
    if (r.slug) { const c = cats.find(x => x.slug === r.slug); if (!raices.includes(c)) raices.push(c); if (r.nota) notas.push(r.nota) }
    else { const l = [`No encontré la categoría «${r.faltante}».`]; if (r.sugerencias.length) l.push(`  Parecidas: ${r.sugerencias.join(', ')}`); return salir(l.join('\n'), 'categoria_no_existe') }
  }
  const destino = new Map(raices.map(c => [c.id, c])); let descripcion = `categoría ${listaCorta(raices.map(c => c.slug))}`
  if (incluirHijas) {
    const directas = cats.filter(c => raices.some(r => r.id === c.parentId))
    const hijas = op.bool.has('--solo-directas') ? directas : descendientes(cats, raices.map(c => c.id))
    for (const h of hijas) destino.set(h.id, h)
    descripcion += op.bool.has('--solo-directas') ? ' y sus hijas directas' : ' y todas sus hijas'
    if (op.bool.has('--sin-raiz')) { for (const r of raices) destino.delete(r.id); descripcion = `las hijas de ${listaCorta(raices.map(c => c.slug))}` + (op.bool.has('--solo-directas') ? ' (solo directas)' : '') }
    if (op.valores['--ignorar-categorias']) {
      const ign = []
      for (const e of val('--ignorar-categorias').split(',').map(x => x.trim()).filter(Boolean)) {
        const r = resolverSlug(e, existentes, ['collections'])
        if (!r.slug) { const l = [`--ignorar-categorias: no encontré la categoría «${r.faltante}».`]; if (r.sugerencias.length) l.push(`  Parecidas: ${r.sugerencias.join(', ')}`); return salir(l.join('\n'), 'categoria_no_existe') }
        const c = cats.find(x => x.slug === r.slug)
        if (raices.includes(c)) return salir(`--ignorar-categorias: «${c.slug}» es una de las categorías que elegiste como raíz; no se puede ignorar. Si no querés copiar en ella, usá --sin-raiz.`, 'ignorar_raiz')
        if (!destino.has(c.id)) { avisos.push(`AVISO: «${c.slug}» no está dentro de las categorías de destino, así que ignorarla no cambia nada.`); continue }
        ign.push(c); for (const x of [c, ...descendientes(cats, [c.id])]) destino.delete(x.id)
      }
      if (ign.length) descripcion += `, ignorando ${listaCorta(ign.map(c => c.slug))} y sus hijas`
    }
  }
  let destinos = [...destino.values()].sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
  if (limite) destinos = destinos.slice(0, limite)
  if (!destinos.length) return salir(`No hay categorías de destino con esas opciones (${descripcion}).`, 'sin_destinos')
  const slugDeCat = new Map(cats.map(c => [c.id, c.slug]))

  // ── Productos a copiar, con todo lo suyo ──
  const origenes = await prisma.product.findMany({ where: { slug: { in: slugsOrigen } }, include: { images: true, variants: true, relatedTo: true }, orderBy: { slug: 'asc' } })

  // ── Plan: una copia por producto y por categoría de destino ──
  const plan = []   // { origen, categoria, slug, motivo }
  for (const o of origenes) for (const c of destinos) plan.push({ origen: o, categoria: c, slug: `${o.slug}-${c.slug}`, motivo: o.categoryId === c.id ? 'original' : null })
  const slugsYa = new Set((await prisma.product.findMany({ where: { slug: { in: plan.filter(x => !x.motivo).map(x => x.slug) } }, select: { slug: true } })).map(x => x.slug))
  for (const x of plan) if (!x.motivo && slugsYa.has(x.slug)) x.motivo = 'existe'
  const nuevas = plan.filter(x => !x.motivo), omitidas = plan.filter(x => x.motivo)

  // ── SKU únicos: entre sí y contra los que ya existen ──
  const base = (v, x) => `${v.sku}-${codigoCategoria(x.categoria.slug)}`
  const candidatos = [...new Set(nuevas.flatMap(x => x.origen.variants.flatMap(v => SUFIJOS_SKU.map(s => base(v, x) + s))))]
  const skuEnBase = new Set(candidatos.length ? (await prisma.productVariant.findMany({ where: { sku: { in: candidatos } }, select: { sku: true } })).map(v => v.sku) : [])
  const usados = new Set(skuEnBase)
  for (const x of nuevas) {
    x.skus = []
    for (const v of x.origen.variants) {
      const sku = SUFIJOS_SKU.map(s => base(v, x) + s).find(c => !usados.has(c))
      if (!sku) return salir(`No pude armar un SKU libre para ${v.sku} en ${x.categoria.slug}: ya existen ${base(v, x)} y sus variantes -2 a -6.`, 'sin_sku')
      usados.add(sku); x.skus.push(sku)
    }
  }

  // ── Informe ──
  const L = [aplicar ? 'COPIAR PRODUCTO' : 'COPIAR PRODUCTO (VISTA PREVIA: no se creó nada)', `Destino: ${descripcion}${limite ? ` (límite: ${limite} categorías)` : ''}`]
  for (const x of notas) L.push(x); for (const x of avisos) L.push(x)
  L.push('')
  for (const o of origenes) {
    const conId = o.images.filter(i => i.cloudinaryPublicId).length
    L.push(`Origen: ${o.slug}  «${o.name}»   categoría actual: ${slugDeCat.get(o.categoryId) || '(sin categoría)'}`, `   ${o.variants.length} variantes, ${o.images.length} imágenes y videos (${o.images.filter(i => i.videoUrl).length} son videos), ${op.bool.has('--sin-relaciones') ? 'sin copiar los relacionados' : `${o.relatedTo.length} relacionados`}`)
    if (conId && nuevas.some(x => x.origen.id === o.id)) L.push(`   ATENCIÓN: ${conId} de sus ${o.images.length} imágenes fueron subidas desde el panel (tienen identificador de Cloudinary). Las copias usan esos mismos archivos: si borrás una de ellas desde el panel, en el ORIGINAL,`, '   Cloudinary destruye el archivo y las copias dejan de verla.')
  }
  L.push('', `Categorías de destino: ${destinos.length}`)
  const sobran = omitidas.filter(x => x.motivo === 'original'), yaHay = omitidas.filter(x => x.motivo === 'existe')
  if (sobran.length) L.push(`  Se saltean ${sobran.length} por ser la categoría ORIGINAL del producto: ${listaCorta(sobran.map(x => `${x.origen.slug} en ${x.categoria.slug}`))}.`)
  if (yaHay.length) L.push(`  Se saltean ${yaHay.length} porque la copia YA EXISTE (mismo slug): ${listaCorta(yaHay.map(x => x.slug))}.`)
  if (!nuevas.length) { L.push('', 'No hay nada para copiar con esas opciones.'); log('\n' + L.join('\n') + '\n'); return { aplicado: false, crear: 0, omitidos: omitidas.length } }
  const variantesTotal = nuevas.reduce((n, x) => n + x.origen.variants.length, 0), imagenesTotal = nuevas.reduce((n, x) => n + x.origen.images.length, 0), relTotal = op.bool.has('--sin-relaciones') ? 0 : nuevas.reduce((n, x) => n + x.origen.relatedTo.length, 0)
  L.push('', `SE CREARÍAN ${nuevas.length} copia(s), con ${variantesTotal} variantes, ${imagenesTotal} imágenes y videos y ${relTotal} relaciones en total${stock !== null ? `. Stock de cada variante: ${stock}` : '. Cada variante conserva el stock del original'}.`)
  const ver = op.bool.has('--detalle') ? nuevas : nuevas.slice(0, 12)
  for (const x of ver) L.push(`  ${x.slug}   en ${x.categoria.slug}   SKU: ${listaCorta(x.skus, 6) || '(sin variantes)'}`)
  if (nuevas.length > ver.length) L.push(`  y ${nuevas.length - ver.length} copias más (con --detalle se listan todas)`)
  L.push('', 'QUÉ SE COPIA: todas las propiedades del producto, sus variantes, imágenes y videos' + (op.bool.has('--sin-relaciones') ? '.' : ' y su lista de relacionados.'), 'QUÉ NO: las reseñas, los favoritos y los pedidos (son del original). Las copias usan los mismos archivos de Cloudinary, sin duplicarlos.')
  if (!aplicar) { L.push('', 'NO SE CREÓ NADA. Para crear las copias, agregá --aplicar al mismo comando.'); log('\n' + L.join('\n') + '\n'); return { aplicado: false, crear: nuevas.length, omitidos: omitidas.length, variantes: variantesTotal, imagenes: imagenesTotal, relaciones: relTotal, copias: nuevas.map(x => ({ slug: x.slug, categoria: x.categoria.slug, origen: x.origen.slug, skus: x.skus })) } }

  // ── Crear (con respaldo previo y todo en una sola operación) ──
  const CAMPOS_PROPIOS = ['id', 'slug', 'categoryId', 'createdAt', 'updatedAt', 'images', 'variants', 'relatedTo']
  const operaciones = [], creadas = [], relaciones = []
  for (const x of nuevas) {
    const nuevoId = crypto.randomUUID()
    const campos = {}; for (const [k, v] of Object.entries(x.origen)) if (!CAMPOS_PROPIOS.includes(k)) campos[k] = v
    operaciones.push(prisma.product.create({ data: {
      ...campos, id: nuevoId, slug: x.slug, categoryId: x.categoria.id,
      variants: { create: x.origen.variants.map((v, i) => ({ id: crypto.randomUUID(), color: v.color, size: v.size, sku: x.skus[i], stock: stock !== null ? stock : v.stock, price: v.price })) },
      images: { create: x.origen.images.map(im => ({ id: crypto.randomUUID(), url: im.url, alt: im.alt, position: im.position, color: im.color, cloudinaryPublicId: null, videoUrl: im.videoUrl })) },
    } }))
    creadas.push({ id: nuevoId, slug: x.slug, categoria: x.categoria.slug, origen: x.origen.slug })
    if (!op.bool.has('--sin-relaciones')) for (const rel of x.origen.relatedTo) relaciones.push({ id: crypto.randomUUID(), fromId: nuevoId, toId: rel.toId, sortOrder: rel.sortOrder })
  }
  if (relaciones.length) operaciones.push(prisma.productRelation.createMany({ data: relaciones }))
  const respaldo = nombreRespaldo(dir)
  fs.writeFileSync(respaldo, JSON.stringify({ fecha: new Date().toISOString(), tipo: TIPO_RESPALDO, origen: origenes.map(o => o.slug), destino: descripcion, copias: creadas }, null, 1))
  try { await prisma.$transaction(operaciones) }
  catch (e) {
    fs.rmSync(respaldo, { force: true })
    L.push('', 'NO SE CREÓ NADA: falló al guardar (' + e.message + '). La operación es todo o nada, así que no quedó ninguna copia a medias.')
    log('\n' + L.join('\n') + '\n'); return { error: 'fallo' }
  }
  L.push('', `LISTO. Se crearon ${creadas.length} copia(s), con ${variantesTotal} variantes, ${imagenesTotal} imágenes y videos y ${relaciones.length} relaciones.`, `Respaldo: ${path.relative(process.cwd(), respaldo)}`, `Para deshacer (BORRA estas copias):  node prisma/copiar-producto.js --restaurar ${path.relative(process.cwd(), respaldo)}`)
  log('\n' + L.join('\n') + '\n')
  return { aplicado: true, creadas: creadas.length, respaldo, variantes: variantesTotal, imagenes: imagenesTotal, relaciones: relaciones.length, copias: creadas }
}

module.exports = { run, restaurar, leerOpciones, codigoCategoria, resolverSlug, descendientes }

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  run(prisma, process.argv.slice(2)).catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
}
