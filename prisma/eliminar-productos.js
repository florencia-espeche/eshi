// ELIMINA los productos de una categoría y, si querés, de sus categorías hijas, salvo las categorías que indiques. ES DESTRUCTIVO: leé la vista previa.
//
// Uso, parado en la carpeta del sitio:
//   node prisma/eliminar-productos.js --categoria women-bags                                        VISTA PREVIA: no borra nada
//   node prisma/eliminar-productos.js --categoria women --incluir-hijas --ignorar-categorias women-shoes,women-denim
//   node prisma/eliminar-productos.js --categoria women-bags --aplicar --confirmar 12               BORRA (el número tiene que ser EXACTAMENTE el de la vista previa)
//   node prisma/eliminar-productos.js --restaurar prisma/respaldo-productos-eliminados-AAAAMMDDHHMMSS.json      deshace
// Opciones:
//   --categoria slug[,slug2]      categoría(s) cuyos productos se eliminan (también se entiende la ruta de la página: en/collections/women-bags)
//   --incluir-hijas               suma los productos de todas sus categorías hijas, nietas y siguientes
//   --ignorar-categorias a,b      NO toca esas categorías NI sus descendientes (hace falta --incluir-hijas)
//   --limite N                    elimina como máximo N productos (por orden de slug): para probar de a poco
//   --detalle                     en la vista previa, lista TODOS los productos (por defecto, los primeros 20)
//   --aplicar --confirmar N       borra de verdad; N = cantidad de productos que la vista previa dice que se eliminan
//   --restaurar "respaldo"        vuelve a crear los productos borrados con todo lo que se borró con ellos
//
// QUÉ SE BORRA CON CADA PRODUCTO (la base lo hace en cascada): sus imágenes y videos, sus variantes, las RESEÑAS de clientes, los FAVORITOS de usuarios y las relaciones de «productos relacionados».
// Todo eso se guarda en el respaldo antes de borrar.
// QUÉ NO SE TOCA: las categorías, los pedidos, los usuarios y los archivos de Cloudinary (el panel de administración sí los destruye al borrar un producto; este script no).
// PRODUCTOS CON PEDIDOS: la base NO permite borrarlos. Se saltean y se listan.
// Si tu sitio local usa la base de Neon, esto modifica PRODUCCIÓN.

const fs = require('fs')
const path = require('path')

const BOOLEANAS = new Set(['--incluir-hijas', '--detalle', '--aplicar'])
const CON_VALOR = new Set(['--categoria', '--ignorar-categorias', '--limite', '--confirmar', '--restaurar'])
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
function resolverSlug(entrada, existentes) {
  const crudo = String(entrada || '').trim()
  const sinBarras = crudo.replace(/^https?:\/\/[^/]+/i, '').split(/[?#]/)[0].replace(/^\/+|\/+$/g, '')
  const cand = []; const ag = (c) => { if (c && !cand.includes(c)) cand.push(c) }
  ag(crudo); ag(sinBarras); ag(sinBarras.replace(/^(es|en)\/collections\//i, '')); ag(sinBarras.replace(/^collections\//i, ''))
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
function nombreRespaldo(dir) {
  const sello = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
  let f = path.join(dir, `respaldo-productos-eliminados-${sello}.json`)
  for (let k = 2; fs.existsSync(f); k++) f = path.join(dir, `respaldo-productos-eliminados-${sello}_${k}.json`)
  return f
}

/** Restaura lo respaldado. Cuida lo que pudo cambiar desde el borrado: usuarios que ya no existen, productos con el mismo slug, SKU repetidos y productos relacionados que ya no están. */
async function restaurar(prisma, archivo, log) {
  if (!fs.existsSync(archivo)) { log('No encuentro el archivo de respaldo: ' + archivo); return { error: 'sin_archivo' } }
  let r; try { r = JSON.parse(fs.readFileSync(archivo, 'utf8')) } catch (e) { log('El archivo de respaldo no se pudo leer: ' + e.message); return { error: 'respaldo_ilegible' } }
  if (!Array.isArray(r.productos)) { log('Ese archivo no es un respaldo de productos eliminados.'); return { error: 'respaldo_invalido' } }
  const productos = r.productos, variantes = r.variantes || [], imagenes = r.imagenes || [], resenas = r.resenas || [], favoritos = r.favoritos || [], relaciones = r.relaciones || []
  const idsResp = productos.map(p => p.id)
  const porId = await prisma.product.findMany({ where: { id: { in: idsResp } }, select: { id: true } })
  const yaEstan = new Set(porId.map(p => p.id))
  const porSlug = await prisma.product.findMany({ where: { slug: { in: productos.map(p => p.slug) } }, select: { id: true, slug: true } })
  const slugOcupado = new Map(porSlug.map(p => [p.slug, p.id]))
  const choqueSlug = productos.filter(p => slugOcupado.has(p.slug) && slugOcupado.get(p.slug) !== p.id)
  const idsChoque = new Set(choqueSlug.map(p => p.id))
  const aCrear = productos.filter(p => !yaEstan.has(p.id) && !idsChoque.has(p.id))
  const idsOk = new Set([...aCrear.map(p => p.id), ...yaEstan])   // productos que van a existir al terminar
  const vOk = variantes.filter(v => idsOk.has(v.productId))
  const skuEnBase = await prisma.productVariant.findMany({ where: { sku: { in: vOk.map(v => v.sku) } }, select: { id: true, sku: true } })
  const skuOcupado = new Map(skuEnBase.map(v => [v.sku, v.id]))
  const choqueSku = vOk.filter(v => skuOcupado.has(v.sku) && skuOcupado.get(v.sku) !== v.id)
  const idsSkuChoque = new Set(choqueSku.map(v => v.id))
  const variantesOk = vOk.filter(v => !idsSkuChoque.has(v.id))
  const imagenesOk = imagenes.filter(i => idsOk.has(i.productId))
  const usuariosPedidos = [...new Set([...favoritos.map(f => f.userId), ...resenas.map(x => x.userId).filter(Boolean)])]
  const usuarios = usuariosPedidos.length ? await prisma.user.findMany({ where: { id: { in: usuariosPedidos } }, select: { id: true } }) : []
  const hayUsuario = new Set(usuarios.map(u => u.id))
  const favoritosOk = favoritos.filter(f => idsOk.has(f.productId) && hayUsuario.has(f.userId))
  const resenasOk = resenas.filter(x => idsOk.has(x.productId)).map(x => (x.userId && !hayUsuario.has(x.userId) ? { ...x, userId: null } : x))
  const resenasSinUsuario = resenasOk.filter((x, i) => x.userId === null && resenas.filter(y => idsOk.has(y.productId))[i].userId).length
  const otros = [...new Set(relaciones.flatMap(x => [x.fromId, x.toId]).filter(id => !idsOk.has(id)))]
  const otrosEnBase = otros.length ? await prisma.product.findMany({ where: { id: { in: otros } }, select: { id: true } }) : []
  const disponibles = new Set([...idsOk, ...otrosEnBase.map(p => p.id)])
  const relacionesOk = relaciones.filter(x => disponibles.has(x.fromId) && disponibles.has(x.toId))
  try {
    await prisma.$transaction([
      prisma.product.createMany({ data: aCrear, skipDuplicates: true }),
      prisma.productVariant.createMany({ data: variantesOk, skipDuplicates: true }),
      prisma.productImage.createMany({ data: imagenesOk, skipDuplicates: true }),
      prisma.productRelation.createMany({ data: relacionesOk, skipDuplicates: true }),
      prisma.review.createMany({ data: resenasOk, skipDuplicates: true }),
      prisma.wishlistItem.createMany({ data: favoritosOk, skipDuplicates: true }),
    ])
  } catch (e) { log('NO SE PUDO restaurar (no se cambió nada): ' + e.message); return { error: 'fallo' } }
  const L = [`LISTO. Se volvieron a crear ${aCrear.length} productos con ${variantesOk.length} variantes, ${imagenesOk.length} imágenes y videos, ${resenasOk.length} reseñas, ${favoritosOk.length} favoritos y ${relacionesOk.length} relaciones.`]
  if (yaEstan.size) L.push(`  ${yaEstan.size} producto(s) ya existían (no se tocan).`)
  if (choqueSlug.length) L.push(`  NO SE RESTAURARON ${choqueSlug.length} producto(s) porque ya existe OTRO producto con el mismo slug: ${listaCorta(choqueSlug.map(p => p.slug))}. Cambiá el slug del producto nuevo y volvé a restaurar.`)
  if (choqueSku.length) L.push(`  ${choqueSku.length} variante(s) no se restauraron porque su SKU ya lo usa otra variante: ${listaCorta(choqueSku.map(v => v.sku))}.`)
  if (favoritos.length - favoritosOk.length - favoritos.filter(f => !idsOk.has(f.productId)).length > 0) L.push(`  ${favoritos.length - favoritosOk.length - favoritos.filter(f => !idsOk.has(f.productId)).length} favorito(s) no se restauraron porque ese usuario ya no existe.`)
  if (resenasSinUsuario) L.push(`  ${resenasSinUsuario} reseña(s) se restauraron sin autor porque ese usuario ya no existe.`)
  const huerfanas = [...variantes, ...imagenes, ...resenas, ...favoritos].filter(x => !idsResp.includes(x.productId)).length
  if (huerfanas) L.push(`  ${huerfanas} fila(s) del respaldo no pertenecen a ningún producto respaldado y se ignoraron (el respaldo no es consistente).`)
  if (relaciones.length - relacionesOk.length > 0) L.push(`  ${relaciones.length - relacionesOk.length} relación(es) con otros productos no se restauraron porque el otro producto ya no existe.`)
  L.push('  (Los archivos de Cloudinary no se habían borrado, así que las imágenes y los videos vuelven a verse.)')
  log('\n' + L.join('\n') + '\n')
  return { restaurado: true, productos: aCrear.length, variantes: variantesOk.length, imagenes: imagenesOk.length, resenas: resenasOk.length, favoritos: favoritosOk.length, relaciones: relacionesOk.length, choqueSlug: choqueSlug.length }
}

async function run(prisma, argv, io = {}) {
  const log = io.log || console.log, dir = io.dir || __dirname
  const salir = (msg, error) => { log('NO SE BORRÓ NADA. ' + msg); return { error } }
  const leido = leerOpciones(argv); if (leido.error) return salir(leido.error, 'opcion_invalida')
  const op = leido.o, val = (k) => (op.valores[k] || [])[0], aplicar = op.bool.has('--aplicar')
  if (op.valores['--restaurar']) {
    if (Object.keys(op.valores).length > 1 || op.bool.size) { log('NO SE CAMBIÓ NADA. --restaurar se usa solo, sin otras opciones.'); return { error: 'restaurar_solo' } }
    return restaurar(prisma, val('--restaurar'), log)
  }

  // ── Validaciones ──
  if (!op.valores['--categoria']) return salir('Indicá la categoría con  --categoria slug  (por ejemplo --categoria women-bags).', 'sin_categoria')
  const incluirHijas = op.bool.has('--incluir-hijas')
  if (op.valores['--ignorar-categorias'] && !incluirHijas) return salir('--ignorar-categorias solo se usa junto con --incluir-hijas.', 'ignorar_sin_hijas')
  let limite = null
  if (op.valores['--limite']) { limite = Number(val('--limite')); if (!Number.isInteger(limite) || limite < 1) return salir('--limite tiene que ser un número entero mayor que 0.', 'limite') }
  let confirmar = null
  if (op.valores['--confirmar']) { if (!aplicar) return salir('--confirmar solo se usa junto con --aplicar.', 'confirmar_sin_aplicar'); if (!/^\d+$/.test(val('--confirmar'))) return salir('--confirmar tiene que ser un número entero: la cantidad de productos que la vista previa dice que se eliminan.', 'confirmar_invalido'); confirmar = Number(val('--confirmar')) }

  // ── Elegir categorías ──
  const cats = await prisma.category.findMany({ select: { id: true, slug: true, parentId: true } })
  const existentes = cats.map(c => c.slug), raices = [], notas = [], avisos = []
  for (const e of val('--categoria').split(',').map(x => x.trim()).filter(Boolean)) {
    const r = resolverSlug(e, existentes)
    if (r.slug) { const c = cats.find(x => x.slug === r.slug); if (!raices.includes(c)) raices.push(c); if (r.nota) notas.push(r.nota) }
    else { const l = [`No encontré la categoría «${r.faltante}».`]; if (r.sugerencias.length) l.push(`  Parecidas: ${r.sugerencias.join(', ')}`); return salir(l.join('\n'), 'categoria_no_existe') }
  }
  const ids = new Set(raices.map(c => c.id)); let descripcion = `categoría ${listaCorta(raices.map(c => c.slug))}`
  if (incluirHijas) {
    for (const h of descendientes(cats, raices.map(c => c.id))) ids.add(h.id)
    descripcion += ' y todas sus hijas'
    if (op.valores['--ignorar-categorias']) {
      const ign = []
      for (const e of val('--ignorar-categorias').split(',').map(x => x.trim()).filter(Boolean)) {
        const r = resolverSlug(e, existentes)
        if (!r.slug) { const l = [`--ignorar-categorias: no encontré la categoría «${r.faltante}».`]; if (r.sugerencias.length) l.push(`  Parecidas: ${r.sugerencias.join(', ')}`); return salir(l.join('\n'), 'categoria_no_existe') }
        const c = cats.find(x => x.slug === r.slug)
        if (raices.includes(c)) return salir(`--ignorar-categorias: «${c.slug}» es una de las categorías que elegiste como raíz; no se puede ignorar. Si no querés tocarla, no la incluyas en --categoria.`, 'ignorar_raiz')
        if (!ids.has(c.id)) { avisos.push(`AVISO: «${c.slug}» no está dentro de las categorías elegidas, así que ignorarla no cambia nada.`); continue }
        ign.push(c); for (const x of [c, ...descendientes(cats, [c.id])]) ids.delete(x.id)
      }
      if (ign.length) descripcion += `, ignorando ${listaCorta(ign.map(c => c.slug))} y sus hijas`
    }
  }
  const slugDe = new Map(cats.map(c => [c.id, c.slug]))

  // ── Elegir productos y separar los que tienen pedidos ──
  const todos = await prisma.product.findMany({ where: { categoryId: { in: [...ids] } }, include: { images: true, variants: true }, orderBy: { slug: 'asc' } })
  if (!todos.length) return salir(`No hay productos en esas categorías (${descripcion}).`, 'sin_productos')
  const conPed = await prisma.orderItem.findMany({ where: { productId: { in: todos.map(p => p.id) } }, select: { productId: true } })
  const pedidosDe = {}; for (const x of conPed) pedidosDe[x.productId] = (pedidosDe[x.productId] || 0) + 1
  const bloqueados = todos.filter(p => pedidosDe[p.id]), posibles = todos.filter(p => !pedidosDe[p.id])
  const aEliminar = limite ? posibles.slice(0, limite) : posibles
  const idsDel = aEliminar.map(p => p.id)

  // ── Lo que se borra en cascada ──
  const favoritos = idsDel.length ? await prisma.wishlistItem.findMany({ where: { productId: { in: idsDel } } }) : []
  const resenas = idsDel.length ? await prisma.review.findMany({ where: { productId: { in: idsDel } } }) : []
  const relaciones = idsDel.length ? await prisma.productRelation.findMany({ where: { OR: [{ fromId: { in: idsDel } }, { toId: { in: idsDel } }] } }) : []
  const variantes = aEliminar.flatMap(p => p.variants), imagenes = aEliminar.flatMap(p => p.images)

  // ── Informe ──
  const L = [aplicar ? 'ELIMINAR PRODUCTOS' : 'ELIMINAR PRODUCTOS (VISTA PREVIA: no se borró nada)', `Selección: ${descripcion}${limite ? ` (límite: ${limite})` : ''}`]
  for (const x of notas) L.push(x); for (const x of avisos) L.push(x)
  L.push(`Categorías incluidas: ${ids.size}`, `Productos en esas categorías: ${todos.length}`, '')
  L.push(`  SE ELIMINARÍAN: ${aEliminar.length}`)
  if (limite && posibles.length > aEliminar.length) L.push(`  (hay ${posibles.length - aEliminar.length} más que se podrían eliminar y quedan fuera por --limite ${limite})`)
  if (bloqueados.length) L.push(`  NO SE PUEDEN ELIMINAR, tienen pedidos: ${bloqueados.length}  (${listaCorta(bloqueados.map(p => `${p.slug} (${pedidosDe[p.id]})`))})`, '    La base no permite borrar un producto con pedidos. Se saltean.')
  const porCat = {}; for (const p of aEliminar) { const k = slugDe.get(p.categoryId) || '(sin categoría)'; porCat[k] = (porCat[k] || 0) + 1 }
  if (aEliminar.length) {
    L.push('', 'Por categoría:'); for (const [k, n] of Object.entries(porCat).sort((a, b) => b[1] - a[1]).slice(0, 15)) L.push(`  ${k.padEnd(30)} ${String(n).padStart(4)}`)
    if (Object.keys(porCat).length > 15) L.push(`  y ${Object.keys(porCat).length - 15} categorías más`)
    const slugs = aEliminar.map(p => p.slug)
    L.push('', op.bool.has('--detalle') ? `Productos (${slugs.length}): ${slugs.join(', ')}` : `Productos: ${listaCorta(slugs, 20)}${slugs.length > 20 ? '  (con --detalle se listan todos)' : ''}`)
    L.push('', 'JUNTO CON ELLOS SE BORRARÍA, en cascada:', `  ${variantes.length} variantes`, `  ${imagenes.length} imágenes y videos (${imagenes.filter(i => i.videoUrl).length} son videos)`, `  ${resenas.length} reseñas de clientes`, `  ${favoritos.length} favoritos de usuarios`, `  ${relaciones.length} relaciones de «productos relacionados»`)
    L.push('', 'NO SE TOCA: las categorías, los pedidos, los usuarios ni los archivos de Cloudinary. Todo lo que se borra queda en un respaldo y se puede restaurar.')
  }
  if (!aEliminar.length) { L.push('', 'No hay nada para eliminar con esas opciones.'); log('\n' + L.join('\n') + '\n'); return { aplicado: false, eliminados: 0, bloqueados: bloqueados.length } }
  if (!aplicar) { L.push('', `NO SE BORRÓ NADA. Para eliminarlos, agregá  --aplicar --confirmar ${aEliminar.length}  al mismo comando (el número tiene que coincidir con la cantidad de productos que se eliminan).`); log('\n' + L.join('\n') + '\n'); return { aplicado: false, eliminar: aEliminar.length, bloqueados: bloqueados.length, resenas: resenas.length, favoritos: favoritos.length, relaciones: relaciones.length, variantes: variantes.length, imagenes: imagenes.length } }
  if (confirmar === null) { L.push('', `NO SE BORRÓ NADA: falta confirmar. Agregá  --confirmar ${aEliminar.length}  (la cantidad de productos que se eliminan).`); log('\n' + L.join('\n') + '\n'); return { error: 'falta_confirmar', eliminar: aEliminar.length } }
  if (confirmar !== aEliminar.length) { L.push('', `NO SE BORRÓ NADA: pusiste --confirmar ${confirmar}, pero con esas opciones se eliminarían ${aEliminar.length} productos. Si es lo que querés, usá  --confirmar ${aEliminar.length}.`); log('\n' + L.join('\n') + '\n'); return { error: 'confirmar_no_coincide', eliminar: aEliminar.length } }

  // ── Respaldo y borrado ──
  const productosFilas = aEliminar.map(({ images, variants, ...p }) => p)
  const respaldo = nombreRespaldo(dir)
  fs.writeFileSync(respaldo, JSON.stringify({ fecha: new Date().toISOString(), seleccion: descripcion, productos: productosFilas, variantes, imagenes, resenas, favoritos, relaciones }, null, 1))
  try {
    await prisma.$transaction([prisma.product.deleteMany({ where: { id: { in: idsDel } } })])
  } catch (e) {
    fs.rmSync(respaldo, { force: true })
    L.push('', 'NO SE BORRÓ NADA: falló al borrar (' + e.message + '). La operación es todo o nada, así que no se tocó ningún producto.', '  Las causas más probables: (1) desde la vista previa, alguno de esos productos recibió un pedido; (2) en tu base alguna tabla relacionada no tiene configurado el borrado en cascada. Repetí la vista previa y, si el mensaje de la base menciona otra tabla, avisame cuál.')
    log('\n' + L.join('\n') + '\n'); return { error: 'fallo' }
  }
  const quedan = await prisma.product.findMany({ where: { id: { in: idsDel } }, select: { id: true } })
  L.push('', `LISTO. Se eliminaron ${aEliminar.length - quedan.length} productos, con ${variantes.length} variantes, ${imagenes.length} imágenes y videos, ${resenas.length} reseñas, ${favoritos.length} favoritos y ${relaciones.length} relaciones.`)
  if (quedan.length) L.push(`  ATENCIÓN: ${quedan.length} producto(s) siguen en la base. Repetí la vista previa para ver cuáles.`)
  L.push(`Respaldo: ${path.relative(process.cwd(), respaldo)}`, `Para deshacer:  node prisma/eliminar-productos.js --restaurar ${path.relative(process.cwd(), respaldo)}`, 'No borres ese respaldo hasta estar seguro: es lo único que permite recuperar las reseñas y los favoritos.')
  log('\n' + L.join('\n') + '\n')
  return { aplicado: true, eliminados: aEliminar.length - quedan.length, respaldo, bloqueados: bloqueados.length }
}

module.exports = { run, restaurar, leerOpciones, resolverSlug, descendientes }

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  run(prisma, process.argv.slice(2)).catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
}
