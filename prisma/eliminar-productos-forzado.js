// ELIMINA LOS PRODUCTOS DE UNA CATEGORÍA Y DE SUS HIJAS (menos las que indiques) SÍ O SÍ: SIN IMPORTAR EL ESTADO DE SUS PEDIDOS. ES MUY DESTRUCTIVO.
//
// A diferencia de eliminar-productos-v4.js, que NO borra los productos que tienen pedidos pagados, enviados, entregados o pendientes, este script los borra igual.
// Como la base no deja borrar un producto mientras exista una línea de pedido que lo apunta, para poder borrarlo ELIMINA ESAS LÍNEAS DE PEDIDO, y los pedidos que queden sin ninguna línea,
// SEA CUAL SEA SU ESTADO (pendiente, pagado, en preparación, enviado, entregado, cancelado o reembolsado). Un pedido REAL de un cliente pierde su registro: solo queda en el respaldo.
//
// Uso, parado en la carpeta del sitio:
//   node prisma/eliminar-productos-forzado.js --categoria gifts --incluir-hijas             VISTA PREVIA: no borra nada, y al final imprime el COMANDO COMPLETO LISTO PARA PEGAR
//   node prisma/eliminar-productos-forzado.js --restaurar prisma/respaldo-productos-eliminados-AAAAMMDDHHMMSS.json      deshace
// Opciones:
//   --categoria slug[,slug2]      categoría(s) cuyos productos se eliminan (también se entiende la ruta de la página: en/collections/gifts)
//   --incluir-hijas               suma los productos de todas sus categorías hijas, nietas y siguientes
//   --ignorar-categorias a,b      NO toca esas categorías NI sus descendientes (hace falta --incluir-hijas)
//   --limite N                    elimina como máximo N productos (por orden de slug): para probar de a poco
//   --detalle                     en la vista previa, lista TODOS los productos y TODOS los pedidos (por defecto, 20 productos y 10 pedidos)
//   --aplicar --confirmar N --confirmar-pedidos M     borra de verdad: N = productos que se eliminan, M = pedidos afectados (los dos números salen de la vista previa, que imprime el comando completo)
//   --restaurar "respaldo"        vuelve a crear los productos borrados con todo lo que se borró con ellos (se usa solo). Entiende también los respaldos de eliminar-productos-v3.js y v4.
//
// QUÉ SE BORRA: los productos y, con cada uno, sus variantes, imágenes y videos, reseñas de clientes, favoritos de usuarios y relaciones de «productos relacionados»;
//   además TODAS las líneas de pedido de esos productos, y los pedidos que queden sin líneas, en cualquier estado.
// QUÉ SE CONSERVA: un pedido que tenga además líneas de OTROS productos se conserva con esas líneas (su total NO se recalcula). Tampoco se tocan las categorías, los usuarios ni los archivos de Cloudinary.
// TODO queda en un respaldo y se puede restaurar. Si algo falla, la operación es todo o nada.
// Si tu sitio local usa la base de Neon, esto modifica PRODUCCIÓN.

const fs = require('fs')
const path = require('path')

const BOOLEANAS = new Set(['--incluir-hijas', '--detalle', '--aplicar'])
const DEL_MODO_NORMAL = ['--borrar-pedidos-cancelados', '--incluir-pedidos-con-pago-aprobado']
const CON_VALOR = new Set(['--categoria', '--ignorar-categorias', '--limite', '--confirmar', '--confirmar-pedidos', '--restaurar'])
const ESTADOS = { PENDING: 'PENDIENTE', PAID: 'PAGADO', PROCESSING: 'EN PREPARACIÓN', SHIPPED: 'ENVIADO', DELIVERED: 'ENTREGADO', CANCELLED: 'CANCELADO', REFUNDED: 'REEMBOLSADO' }
const estadoEs = (e) => ESTADOS[e] || String(e)
const pagoAprobado = (o) => String((o && o.mpStatus) || '').toLowerCase() === 'approved'
const corto = (id) => String(id).slice(-8)
const fechaCorta = (f) => { try { return new Date(f).toISOString().slice(0, 10) } catch (_) { return '(sin fecha)' } }
const listaCorta = (l, max = 12) => l.slice(0, max).join(', ') + (l.length > max ? ` y ${l.length - max} más` : '')

function leerOpciones(argv) {
  const o = { valores: {}, bool: new Set() }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) return { error: `Sobra este texto: «${a}». Si es una ruta con espacios, ponela ENTRE COMILLAS DOBLES RECTAS.` }
    if (DEL_MODO_NORMAL.includes(a)) return { error: `${a} es una opción de eliminar-productos-v4.js. Este script ya elimina los pedidos de CUALQUIER estado: sacá esa opción.` }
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
  const productos = r.productos, variantes = r.variantes || [], imagenes = r.imagenes || [], resenas = r.resenas || [], favoritos = r.favoritos || [], relaciones = r.relaciones || [], pedidos = r.pedidos || [], lineas = r.lineasPedido || []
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
  const usuariosPedidos = [...new Set([...favoritos.map(f => f.userId), ...resenas.map(x => x.userId).filter(Boolean), ...pedidos.map(x => x.userId)])]
  const usuarios = usuariosPedidos.length ? await prisma.user.findMany({ where: { id: { in: usuariosPedidos } }, select: { id: true } }) : []
  const hayUsuario = new Set(usuarios.map(u => u.id))
  const favoritosOk = favoritos.filter(f => idsOk.has(f.productId) && hayUsuario.has(f.userId))
  const resenasOk = resenas.filter(x => idsOk.has(x.productId)).map(x => (x.userId && !hayUsuario.has(x.userId) ? { ...x, userId: null } : x))
  const resenasSinUsuario = resenasOk.filter((x, i) => x.userId === null && resenas.filter(y => idsOk.has(y.productId))[i].userId).length
  const otros = [...new Set(relaciones.flatMap(x => [x.fromId, x.toId]).filter(id => !idsOk.has(id)))]
  const otrosEnBase = otros.length ? await prisma.product.findMany({ where: { id: { in: otros } }, select: { id: true } }) : []
  const disponibles = new Set([...idsOk, ...otrosEnBase.map(p => p.id)])
  const relacionesOk = relaciones.filter(x => disponibles.has(x.fromId) && disponibles.has(x.toId))
  // pedidos cancelados que se borraron junto con los productos
  // también los pedidos que se CONSERVARON (tenían líneas de otros productos): sus líneas de estos productos se vuelven a crear en ellos
  const idsPed = [...new Set([...pedidos.map(x => x.id), ...lineas.map(x => x.orderId)])]
  const pedidosEnBase = idsPed.length ? await prisma.order.findMany({ where: { id: { in: idsPed } }, select: { id: true } }) : []
  const pedidoYa = new Set(pedidosEnBase.map(x => x.id))
  const direccionesPedidas = [...new Set(pedidos.map(x => x.addressId).filter(Boolean))]
  const direcciones = direccionesPedidas.length ? await prisma.address.findMany({ where: { id: { in: direccionesPedidas } }, select: { id: true } }) : []
  const hayDireccion = new Set(direcciones.map(x => x.id))
  const sinUsuario = pedidos.filter(x => !pedidoYa.has(x.id) && !hayUsuario.has(x.userId))
  // un pedido solo se vuelve a crear si por lo menos una de sus líneas se puede restaurar: si no, quedaría vacío
  const pedidosConLineas = new Set(lineas.filter(x => idsOk.has(x.productId)).map(x => x.orderId))
  const candidatos = pedidos.filter(x => !pedidoYa.has(x.id) && hayUsuario.has(x.userId) && pedidosConLineas.has(x.id))
  const sinLineas = pedidos.filter(x => !pedidoYa.has(x.id) && hayUsuario.has(x.userId) && !pedidosConLineas.has(x.id))
  const pedidosOk = candidatos.map(x => (x.addressId && !hayDireccion.has(x.addressId) ? { ...x, addressId: null } : x))
  const sinDireccion = pedidosOk.filter((x, i) => x.addressId === null && candidatos[i].addressId).length
  const pedidosDisponibles = new Set([...pedidosOk.map(x => x.id), ...pedidoYa])
  const variantesNecesarias = [...new Set(lineas.map(x => x.variantId).filter(Boolean))].filter(id => !variantesOk.some(v => v.id === id))
  const variantesEnBase = variantesNecesarias.length ? await prisma.productVariant.findMany({ where: { id: { in: variantesNecesarias } }, select: { id: true } }) : []
  const hayVariante = new Set([...variantesOk.map(v => v.id), ...variantesEnBase.map(v => v.id)])
  const lineasOk = lineas.filter(x => pedidosDisponibles.has(x.orderId) && idsOk.has(x.productId)).map(x => (x.variantId && !hayVariante.has(x.variantId) ? { ...x, variantId: null } : x))
  const lineasSinVariante = lineas.filter(x => pedidosDisponibles.has(x.orderId) && idsOk.has(x.productId) && x.variantId && !hayVariante.has(x.variantId)).length
  try {
    await prisma.$transaction([
      prisma.product.createMany({ data: aCrear, skipDuplicates: true }),
      prisma.productVariant.createMany({ data: variantesOk, skipDuplicates: true }),
      prisma.productImage.createMany({ data: imagenesOk, skipDuplicates: true }),
      prisma.productRelation.createMany({ data: relacionesOk, skipDuplicates: true }),
      prisma.review.createMany({ data: resenasOk, skipDuplicates: true }),
      prisma.wishlistItem.createMany({ data: favoritosOk, skipDuplicates: true }),
      prisma.order.createMany({ data: pedidosOk, skipDuplicates: true }),
      prisma.orderItem.createMany({ data: lineasOk, skipDuplicates: true }),
    ])
  } catch (e) { log('NO SE PUDO restaurar (no se cambió nada): ' + e.message); return { error: 'fallo' } }
  const L = [`LISTO. Se volvieron a crear ${aCrear.length} productos con ${variantesOk.length} variantes, ${imagenesOk.length} imágenes y videos, ${resenasOk.length} reseñas, ${favoritosOk.length} favoritos y ${relacionesOk.length} relaciones.`]
  if (pedidos.length || lineas.length) L.push(`  Pedidos: se volvieron a crear ${pedidosOk.length} pedidos y ${lineasOk.length} líneas de pedido.`)
  if (yaEstan.size) L.push(`  ${yaEstan.size} producto(s) ya existían (no se tocan).`)
  if (choqueSlug.length) L.push(`  NO SE RESTAURARON ${choqueSlug.length} producto(s) porque ya existe OTRO producto con el mismo slug: ${listaCorta(choqueSlug.map(p => p.slug))}. Cambiá el slug del producto nuevo y volvé a restaurar.`)
  if (choqueSku.length) L.push(`  ${choqueSku.length} variante(s) no se restauraron porque su SKU ya lo usa otra variante: ${listaCorta(choqueSku.map(v => v.sku))}.`)
  if (favoritos.length - favoritosOk.length - favoritos.filter(f => !idsOk.has(f.productId)).length > 0) L.push(`  ${favoritos.length - favoritosOk.length - favoritos.filter(f => !idsOk.has(f.productId)).length} favorito(s) no se restauraron porque ese usuario ya no existe.`)
  if (resenasSinUsuario) L.push(`  ${resenasSinUsuario} reseña(s) se restauraron sin autor porque ese usuario ya no existe.`)
  const huerfanas = [...variantes, ...imagenes, ...resenas, ...favoritos].filter(x => !idsResp.includes(x.productId)).length
  if (huerfanas) L.push(`  ${huerfanas} fila(s) del respaldo no pertenecen a ningún producto respaldado y se ignoraron (el respaldo no es consistente).`)
  if (relaciones.length - relacionesOk.length > 0) L.push(`  ${relaciones.length - relacionesOk.length} relación(es) con otros productos no se restauraron porque el otro producto ya no existe.`)
  if (sinLineas.length) L.push(`  ${sinLineas.length} pedido(s) no se restauraron porque ninguno de sus productos se restauró (quedarían vacíos): ${listaCorta(sinLineas.map(x => corto(x.id)))}.`)
  if (sinUsuario.length) L.push(`  ${sinUsuario.length} pedido(s) no se restauraron porque su usuario ya no existe (y tampoco sus líneas): ${listaCorta(sinUsuario.map(x => corto(x.id)))}.`)
  if (lineasSinVariante) L.push(`  ${lineasSinVariante} línea(s) de pedido se restauraron sin variante porque esa variante no se restauró.`)
  if (sinDireccion) L.push(`  ${sinDireccion} pedido(s) se restauraron sin dirección de envío porque esa dirección ya no existe.`)
  if (lineas.length - lineasOk.length - lineas.filter(x => sinUsuario.some(u => u.id === x.orderId)).length > 0) L.push(`  ${lineas.length - lineasOk.length - lineas.filter(x => sinUsuario.some(u => u.id === x.orderId)).length} línea(s) de pedido no se restauraron porque su producto no se restauró.`)
  L.push('  (Los archivos de Cloudinary no se habían borrado, así que las imágenes y los videos vuelven a verse.)')
  log('\n' + L.join('\n') + '\n')
  return { restaurado: true, pedidos: pedidosOk.length, lineas: lineasOk.length, productos: aCrear.length, variantes: variantesOk.length, imagenes: imagenesOk.length, resenas: resenasOk.length, favoritos: favoritosOk.length, relaciones: relacionesOk.length, choqueSlug: choqueSlug.length }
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

  let confirmarPedidos = null
  if (op.valores['--confirmar-pedidos']) {
    if (!aplicar) return salir('--confirmar-pedidos solo se usa junto con --aplicar.', 'confirmar_pedidos_sin_aplicar')
    if (!/^\d+$/.test(val('--confirmar-pedidos'))) return salir('--confirmar-pedidos tiene que ser un número entero: la cantidad de pedidos que la vista previa dice que se ven afectados.', 'confirmar_pedidos_invalido')
    confirmarPedidos = Number(val('--confirmar-pedidos'))
  }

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

  // ── Elegir productos: TODOS, sin importar el estado de sus pedidos ──
  const todos = await prisma.product.findMany({ where: { categoryId: { in: [...ids] } }, include: { images: true, variants: true }, orderBy: { slug: 'asc' } })
  if (!todos.length) return salir(`No hay productos en esas categorías (${descripcion}).`, 'sin_productos')
  const aEliminar = limite ? todos.slice(0, limite) : todos
  const idsDel = aEliminar.map(p => p.id), setDel = new Set(idsDel)

  // ── Los pedidos que se ven afectados: cualquier estado ──
  const lineasDel = idsDel.length ? await prisma.orderItem.findMany({ where: { productId: { in: idsDel } }, include: { order: true } }) : []
  const pedidosIds = [...new Set(lineasDel.map(it => it.orderId))]
  const todasLasLineas = pedidosIds.length ? await prisma.orderItem.findMany({ where: { orderId: { in: pedidosIds } } }) : []
  const idsLineasDel = new Set(lineasDel.map(it => it.id))
  const pedidoPorId = new Map(lineasDel.map(it => [it.order.id, it.order]))
  const pedidosVaciosIds = pedidosIds.filter(oid => todasLasLineas.filter(i => i.orderId === oid).every(i => idsLineasDel.has(i.id)))
  const pedidosAfectados = pedidosIds.map(id => pedidoPorId.get(id))
  const estados = {}; for (const o of pedidosAfectados) estados[o.status] = (estados[o.status] || 0) + 1
  const noCancelados = pedidosAfectados.filter(o => o.status !== 'CANCELLED')
  const estadosNoCanc = {}; for (const o of noCancelados) estadosNoCanc[o.status] = (estadosNoCanc[o.status] || 0) + 1
  const conPago = pedidosAfectados.filter(pagoAprobado)
  const productosConPedidos = aEliminar.filter(p => lineasDel.some(it => it.productId === p.id))

  // ── Comando completo, listo para pegar ──
  const q = (t) => (/^[A-Za-z0-9_.,:\\/@=+\-]+$/.test(t) ? t : `"${String(t).replace(/"/g, '\\"')}"`)
  const baseArgs = (() => { const out = []; for (let k = 0; k < argv.length; k++) { const a = argv[k]; if (a === '--aplicar') continue; if (a === '--confirmar' || a === '--confirmar-pedidos') { k++; continue } out.push(a) } return out })()
  const comandoActual = ['node prisma/eliminar-productos-forzado.js', ...baseArgs.map(q), '--aplicar', '--confirmar', String(aEliminar.length), ...(pedidosAfectados.length ? ['--confirmar-pedidos', String(pedidosAfectados.length)] : [])].join(' ')

  // ── Lo que se borra en cascada ──
  const favoritos = idsDel.length ? await prisma.wishlistItem.findMany({ where: { productId: { in: idsDel } } }) : []
  const resenas = idsDel.length ? await prisma.review.findMany({ where: { productId: { in: idsDel } } }) : []
  const relaciones = idsDel.length ? await prisma.productRelation.findMany({ where: { OR: [{ fromId: { in: idsDel } }, { toId: { in: idsDel } }] } }) : []
  const variantes = aEliminar.flatMap(p => p.variants), imagenes = aEliminar.flatMap(p => p.images)

  // ── Informe ──
  const L = [aplicar ? 'ELIMINAR PRODUCTOS - MODO FORZADO' : 'ELIMINAR PRODUCTOS - MODO FORZADO (VISTA PREVIA: no se borró nada)', 'Borra los productos Y sus pedidos, sea cual sea el estado de esos pedidos.', `Selección: ${descripcion}${limite ? ` (límite: ${limite})` : ''}`]
  for (const x of notas) L.push(x); for (const x of avisos) L.push(x)
  L.push(`Categorías incluidas: ${ids.size}`, `Productos en esas categorías: ${todos.length}`, '', `  SE ELIMINARÍAN: ${aEliminar.length}`)
  if (limite && todos.length > aEliminar.length) L.push(`  (hay ${todos.length - aEliminar.length} más que quedan fuera por --limite ${limite})`)
  if (productosConPedidos.length) L.push(`  ${productosConPedidos.length} de ellos tienen pedidos: ${listaCorta(productosConPedidos.map(p => p.slug))}`)
  const porCat = {}; for (const p of aEliminar) { const k = slugDe.get(p.categoryId) || '(sin categoría)'; porCat[k] = (porCat[k] || 0) + 1 }
  L.push('', 'Por categoría:'); for (const [k, n] of Object.entries(porCat).sort((a, b) => b[1] - a[1]).slice(0, 15)) L.push(`  ${k.padEnd(30)} ${String(n).padStart(4)}`)
  if (Object.keys(porCat).length > 15) L.push(`  y ${Object.keys(porCat).length - 15} categorías más`)
  const slugs = aEliminar.map(p => p.slug)
  L.push('', op.bool.has('--detalle') ? `Productos (${slugs.length}): ${slugs.join(', ')}` : `Productos: ${listaCorta(slugs, 20)}${slugs.length > 20 ? '  (con --detalle se listan todos)' : ''}`)
  L.push('', 'JUNTO CON ELLOS SE BORRARÍA, en cascada:', `  ${variantes.length} variantes`, `  ${imagenes.length} imágenes y videos (${imagenes.filter(i => i.videoUrl).length} son videos)`, `  ${resenas.length} reseñas de clientes`, `  ${favoritos.length} favoritos de usuarios`, `  ${relaciones.length} relaciones de «productos relacionados»`)
  if (pedidosAfectados.length) {
    L.push('', 'PEDIDOS QUE SE VEN AFECTADOS (sus líneas de estos productos se borran, sea cual sea el estado del pedido):',
      `  ${pedidosAfectados.length} pedido(s) con ${lineasDel.length} línea(s) de los productos a eliminar.`,
      `  Por estado: ${Object.entries(estados).map(([e, n]) => `${estadoEs(e)} x${n}`).join(', ')}`,
      `  ${pedidosVaciosIds.length} quedarían SIN líneas y se BORRARÍAN completos; ${pedidosAfectados.length - pedidosVaciosIds.length} se conservan con sus otras líneas (su total NO se recalcula).`)
    const verPedidos = op.bool.has('--detalle') ? pedidosAfectados : pedidosAfectados.slice(0, 10)
    for (const o of verPedidos) L.push(`    ${corto(o.id)}  ${fechaCorta(o.createdAt)}  ${estadoEs(o.status).padEnd(14)} total ${o.total} ${o.currency || ''}${o.mpStatus ? `  (Mercado Pago: ${o.mpStatus})` : ''}${pedidosVaciosIds.includes(o.id) ? '  -> se borra' : '  -> se conserva'}`.replace(/\s+$/, ''))
    if (pedidosAfectados.length > verPedidos.length) L.push(`    y ${pedidosAfectados.length - verPedidos.length} más (con --detalle se listan todos)`)
    if (noCancelados.length) L.push('', `  ATENCIÓN: ${noCancelados.length} de esos pedidos NO están cancelados (${Object.entries(estadosNoCanc).map(([e, n]) => `${estadoEs(e)} x${n}`).join(', ')}). Se borran igual.`, '    Si alguno es un pedido REAL de un cliente, su registro (qué compró, cuánto pagó y en qué estado estaba) se pierde de la base y solo queda en el respaldo.')
    if (conPago.length) L.push(`  ATENCIÓN: ${conPago.length} de esos pedidos tienen un pago APROBADO registrado (Mercado Pago).`)
    L.push('  Revisá la lista: tienen que ser pedidos de prueba.')
  } else L.push('', 'Ninguno de los productos a eliminar tiene pedidos.')
  L.push('', `NO SE TOCA: las categorías, los usuarios, ${pedidosAfectados.length ? 'los demás pedidos (y las otras líneas de los pedidos que se conservan)' : 'los pedidos'} ni los archivos de Cloudinary. Todo lo que se borra queda en un respaldo y se puede restaurar.`)
  if (!aplicar) { L.push('', 'COMANDO LISTO PARA PEGAR (ya trae --aplicar y los números exactos de esta vista previa):', `      ${comandoActual}`, '', 'NO SE BORRÓ NADA.'); log('\n' + L.join('\n') + '\n'); return { aplicado: false, eliminar: aEliminar.length, resenas: resenas.length, favoritos: favoritos.length, relaciones: relaciones.length, variantes: variantes.length, imagenes: imagenes.length, pedidos: pedidosAfectados.length, lineasPedido: lineasDel.length, pedidosVacios: pedidosVaciosIds.length, noCancelados: noCancelados.length, conPago: conPago.length, estados, comando: comandoActual } }
  const rechazo = (msg, error, extra = {}) => { L.push('', 'NO SE BORRÓ NADA: ' + msg, '  Comando correcto para esta selección:', `      ${comandoActual}`); log('\n' + L.join('\n') + '\n'); return { error, comando: comandoActual, ...extra } }
  if (confirmar === null) return rechazo('falta confirmar. Hay que indicar cuántos productos se eliminan.', 'falta_confirmar', { eliminar: aEliminar.length })
  if (confirmar !== aEliminar.length) return rechazo(`pusiste --confirmar ${confirmar}, pero con esas opciones se eliminarían ${aEliminar.length} productos.`, 'confirmar_no_coincide', { eliminar: aEliminar.length })
  if (pedidosAfectados.length) {
    if (confirmarPedidos === null) return rechazo('esto también borra pedidos. Hay que indicar cuántos pedidos se ven afectados.', 'falta_confirmar_pedidos', { pedidos: pedidosAfectados.length })
    if (confirmarPedidos !== pedidosAfectados.length) return rechazo(`pusiste --confirmar-pedidos ${confirmarPedidos}, pero con esas opciones se ven afectados ${pedidosAfectados.length} pedidos.`, 'confirmar_pedidos_no_coincide', { pedidos: pedidosAfectados.length })
  } else if (confirmarPedidos !== null) return rechazo('pusiste --confirmar-pedidos pero con esas opciones no hay pedidos para borrar. Sacá esa opción.', 'confirmar_pedidos_sobra')

  // ── Respaldo y borrado ──
  const productosFilas = aEliminar.map(({ images, variants, ...p }) => p)
  const pedidosBorrados = pedidosVaciosIds.map(id => pedidoPorId.get(id))
  const lineasFilas = lineasDel.map(({ order, ...fila }) => fila)
  const respaldo = nombreRespaldo(dir)
  fs.writeFileSync(respaldo, JSON.stringify({ fecha: new Date().toISOString(), seleccion: descripcion, modo: 'forzado', productos: productosFilas, variantes, imagenes, resenas, favoritos, relaciones, pedidos: pedidosBorrados, lineasPedido: lineasFilas }, null, 1))
  try {
    await prisma.$transaction([
      prisma.orderItem.deleteMany({ where: { id: { in: lineasFilas.map(x => x.id) } } }),
      prisma.order.deleteMany({ where: { id: { in: pedidosVaciosIds }, items: { none: {} } } }),
      prisma.product.deleteMany({ where: { id: { in: idsDel } } }),
    ])
  } catch (e) {
    fs.rmSync(respaldo, { force: true })
    L.push('', 'NO SE BORRÓ NADA: falló al borrar (' + e.message + '). La operación es todo o nada, así que no se tocó ningún producto, ni ningún pedido.', '  Las causas más probables: (1) desde la vista previa, alguno de esos productos recibió un pedido nuevo; (2) en tu base alguna tabla relacionada no tiene configurado el borrado en cascada. Repetí la vista previa y, si el mensaje de la base menciona otra tabla, avisame cuál.')
    log('\n' + L.join('\n') + '\n'); return { error: 'fallo' }
  }
  const quedan = await prisma.product.findMany({ where: { id: { in: idsDel } }, select: { id: true } })
  L.push('', `LISTO. Se eliminaron ${aEliminar.length - quedan.length} productos, con ${variantes.length} variantes, ${imagenes.length} imágenes y videos, ${resenas.length} reseñas, ${favoritos.length} favoritos y ${relaciones.length} relaciones.`)
  if (pedidosAfectados.length) L.push(`Pedidos: se borraron ${lineasFilas.length} líneas de pedido y ${pedidosBorrados.length} pedidos completos (los demás pedidos se conservan con sus otras líneas).`)
  if (quedan.length) L.push(`  ATENCIÓN: ${quedan.length} producto(s) siguen en la base. Repetí la vista previa para ver cuáles.`)
  L.push(`Respaldo: ${path.relative(process.cwd(), respaldo)}`, `Para deshacer:  node prisma/eliminar-productos-forzado.js --restaurar ${path.relative(process.cwd(), respaldo)}`, 'No borres ese respaldo hasta estar seguro: es lo único que permite recuperar las reseñas, los favoritos y los pedidos.')
  log('\n' + L.join('\n') + '\n')
  return { aplicado: true, eliminados: aEliminar.length - quedan.length, respaldo, pedidosBorrados: pedidosBorrados.length, lineasBorradas: lineasFilas.length }
}

module.exports = { run, restaurar, leerOpciones, resolverSlug, descendientes }

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  run(prisma, process.argv.slice(2)).catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
}
