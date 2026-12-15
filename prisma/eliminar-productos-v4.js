// ELIMINA los productos de una categoría y, si querés, de sus categorías hijas, salvo las categorías que indiques. ES DESTRUCTIVO: leé la vista previa.
//
// Uso, parado en la carpeta del sitio:
//   node prisma/eliminar-productos-v4.js --categoria women-bags                                        VISTA PREVIA: no borra nada
//   node prisma/eliminar-productos-v4.js --categoria women --incluir-hijas --ignorar-categorias women-shoes,women-denim
//   node prisma/eliminar-productos-v4.js --categoria women-bags --aplicar --confirmar 12               BORRA (el número tiene que ser EXACTAMENTE el de la vista previa)
//   node prisma/eliminar-productos-v4.js --restaurar prisma/respaldo-productos-eliminados-AAAAMMDDHHMMSS.json      deshace
// Opciones:
//   --categoria slug[,slug2]      categoría(s) cuyos productos se eliminan (también se entiende la ruta de la página: en/collections/women-bags)
//   --incluir-hijas               suma los productos de todas sus categorías hijas, nietas y siguientes
//   --ignorar-categorias a,b      NO toca esas categorías NI sus descendientes (hace falta --incluir-hijas)
//   --limite N                    elimina como máximo N productos (por orden de slug): para probar de a poco
//   --detalle                     en la vista previa, lista TODOS los productos (por defecto, los primeros 20)
//   --aplicar --confirmar N       borra de verdad; N = cantidad de productos que la vista previa dice que se eliminan
//   --restaurar "respaldo"        vuelve a crear los productos borrados con todo lo que se borró con ellos
//
// NOVEDAD DE LA VERSIÓN 4: corrige la restauración. Si al restaurar no se puede volver a crear un producto (por ejemplo porque ya existe otro con el mismo slug), los pedidos que
//   solo tenían líneas de ese producto ya NO se vuelven a crear vacíos: se saltean y se informa. Todo lo demás es igual que en la versión 3.
// NOVEDAD DE LA VERSIÓN 3: SIN IR DESCUBRIENDO OPCIONES DE A UNA.
//   La vista previa calcula TODOS los escenarios a la vez y, para cada uno, imprime el COMANDO COMPLETO LISTO PARA PEGAR, con todas las opciones y los números exactos:
//     [A] lo que muestra esa vista previa;
//     [B] además, los productos bloqueados SOLO por pedidos cancelados (sin pago aprobado);
//     [C] además, los que tienen un pedido cancelado con pago APROBADO (por ejemplo, pagos de prueba).
//   Elegís uno, lo pegás y listo. Si una confirmación no coincide, el mensaje también trae el comando correcto completo.
//   Un producto que ya se borró en una pasada anterior no aparece en la siguiente, así que los números cambian solos: por eso conviene mirar siempre la vista previa antes de aplicar.
// NOVEDAD DE LA VERSIÓN 2: PEDIDOS CANCELADOS.  Cancelar un pedido NO lo borra: pasa a estado CANCELLED («Archivados» en el panel) y sus líneas siguen existiendo, y esas líneas impiden borrar el producto.
//   --borrar-pedidos-cancelados            para los productos que SOLO tienen pedidos CANCELADOS, borra también esas líneas de pedido (y los pedidos que queden vacíos), para poder borrar el producto.
//        - Un producto con aunque sea UN pedido que no esté cancelado (pendiente, pagado, en preparación, enviado, entregado o reembolsado) sigue bloqueado.
//        - Solo se borran las líneas de los productos elegidos. Si un pedido cancelado tiene líneas de otros productos, se conserva con ellas; si queda vacío, se borra.
//        - Un pedido cancelado con un pago APROBADO registrado (mpStatus approved) NO se toca, porque puede ser un registro real de dinero, salvo que agregues --incluir-pedidos-con-pago-aprobado.
//        - Al aplicar hace falta además  --confirmar-pedidos M  (la cantidad de pedidos afectados que dice la vista previa).
//   --incluir-pedidos-con-pago-aprobado    solo junto con --borrar-pedidos-cancelados: incluye también los pedidos cancelados que tienen un pago aprobado (por ejemplo, pagos de prueba de sandbox).
//   Todo se respalda y se restaura con --restaurar.
//
// QUÉ SE BORRA CON CADA PRODUCTO (la base lo hace en cascada): sus imágenes y videos, sus variantes, las RESEÑAS de clientes, los FAVORITOS de usuarios y las relaciones de «productos relacionados».
// Todo eso se guarda en el respaldo antes de borrar.
// QUÉ NO SE TOCA: las categorías, los pedidos, los usuarios y los archivos de Cloudinary (el panel de administración sí los destruye al borrar un producto; este script no).
// PRODUCTOS CON PEDIDOS: la base NO permite borrarlos. Se saltean y se listan.
// Si tu sitio local usa la base de Neon, esto modifica PRODUCCIÓN.

const fs = require('fs')
const path = require('path')

const BOOLEANAS = new Set(['--incluir-hijas', '--detalle', '--aplicar', '--borrar-pedidos-cancelados', '--incluir-pedidos-con-pago-aprobado'])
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
  if (pedidos.length || lineas.length) L.push(`  Pedidos cancelados: se volvieron a crear ${pedidosOk.length} pedidos y ${lineasOk.length} líneas de pedido.`)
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

  const borrarPed = op.bool.has('--borrar-pedidos-cancelados'), incluirPago = op.bool.has('--incluir-pedidos-con-pago-aprobado')
  if (incluirPago && !borrarPed) return salir('--incluir-pedidos-con-pago-aprobado solo se usa junto con --borrar-pedidos-cancelados.', 'pago_sin_cancelados')
  let confirmarPedidos = null
  if (op.valores['--confirmar-pedidos']) {
    if (!aplicar) return salir('--confirmar-pedidos solo se usa junto con --aplicar.', 'confirmar_pedidos_sin_aplicar')
    if (!borrarPed) return salir('--confirmar-pedidos solo se usa junto con --borrar-pedidos-cancelados.', 'confirmar_pedidos_sin_cancelados')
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

  // ── Elegir productos ──
  const todos = await prisma.product.findMany({ where: { categoryId: { in: [...ids] } }, include: { images: true, variants: true }, orderBy: { slug: 'asc' } })
  if (!todos.length) return salir(`No hay productos en esas categorías (${descripcion}).`, 'sin_productos')
  const lineasConPedido = await prisma.orderItem.findMany({ where: { productId: { in: todos.map(p => p.id) } }, include: { order: true } })
  const pedidosDe = {}   // productId -> { ordenes: Map(id -> pedido), estados: { ESTADO: cantidad de pedidos }, soloCancelados, conPagoAprobado }
  for (const it of lineasConPedido) { const x = (pedidosDe[it.productId] = pedidosDe[it.productId] || { ordenes: new Map() }); x.ordenes.set(it.order.id, it.order) }
  for (const x of Object.values(pedidosDe)) { x.estados = {}; for (const o of x.ordenes.values()) x.estados[o.status] = (x.estados[o.status] || 0) + 1; x.soloCancelados = [...x.ordenes.values()].every(o => o.status === 'CANCELLED'); x.conPagoAprobado = [...x.ordenes.values()].some(pagoAprobado) }
  const textoPedidos = (x) => `${x.ordenes.size} pedido${x.ordenes.size > 1 ? 's' : ''}: ${Object.entries(x.estados).map(([e, n]) => `${estadoEs(e)} x${n}`).join(', ')}`
  const todosLosPedidosIds = [...new Set(lineasConPedido.map(it => it.orderId))]
  const todasLasLineas = todosLosPedidosIds.length ? await prisma.orderItem.findMany({ where: { orderId: { in: todosLosPedidosIds } } }) : []

  // Un ESCENARIO es lo que pasaría con ciertas opciones. Se calculan varios a la vez para mostrártelo todo junto.
  const escenario = (bp, ip) => {
    const desbloquea = (x) => bp && x.soloCancelados && (!x.conPagoAprobado || ip)
    const bloqueados = todos.filter(p => pedidosDe[p.id] && !desbloquea(pedidosDe[p.id]))
    const posibles = todos.filter(p => !pedidosDe[p.id] || desbloquea(pedidosDe[p.id]))
    const aEliminar = limite ? posibles.slice(0, limite) : posibles
    const idsDel = aEliminar.map(p => p.id), setDel = new Set(idsDel)
    const lineasDel = lineasConPedido.filter(it => setDel.has(it.productId))
    const pedidosIds = [...new Set(lineasDel.map(it => it.orderId))]
    const idsLineasDel = new Set(lineasDel.map(it => it.id))
    const pedidoPorId = new Map(lineasDel.map(it => [it.order.id, it.order]))
    const pedidosVaciosIds = pedidosIds.filter(oid => todasLasLineas.filter(i => i.orderId === oid).every(i => idsLineasDel.has(i.id)))
    const pedidosAfectados = pedidosIds.map(id => pedidoPorId.get(id))
    return { bp, ip, bloqueados, posibles, aEliminar, idsDel, lineasDel, pedidoPorId, pedidosVaciosIds, pedidosAfectados, pedidosConPago: pedidosAfectados.filter(pagoAprobado) }
  }
  const actual = escenario(borrarPed, incluirPago)
  const { bloqueados, posibles, aEliminar, idsDel, lineasDel, pedidoPorId, pedidosVaciosIds, pedidosAfectados, pedidosConPago } = actual

  // ── Comandos completos, listos para pegar ──
  const q = (t) => (/^[A-Za-z0-9_.,:\\/@=+\-]+$/.test(t) ? t : `"${String(t).replace(/"/g, '\\"')}"`)
  const baseArgs = (() => { const out = []; for (let k = 0; k < argv.length; k++) { const a = argv[k]; if (['--aplicar', '--borrar-pedidos-cancelados', '--incluir-pedidos-con-pago-aprobado'].includes(a)) continue; if (a === '--confirmar' || a === '--confirmar-pedidos') { k++; continue } out.push(a) } return out })()
  const comando = (sc) => ['node prisma/eliminar-productos-v4.js', ...baseArgs.map(q), ...(sc.bp ? ['--borrar-pedidos-cancelados'] : []), ...(sc.ip ? ['--incluir-pedidos-con-pago-aprobado'] : []), '--aplicar', '--confirmar', String(sc.aEliminar.length), ...(sc.pedidosAfectados.length ? ['--confirmar-pedidos', String(sc.pedidosAfectados.length)] : [])].join(' ')
  const cancelables = bloqueados.filter(p => pedidosDe[p.id].soloCancelados)
  const conPagoBloq = cancelables.filter(p => pedidosDe[p.id].conPagoAprobado)
  const opciones = []
  if (!borrarPed && cancelables.length) { const sc = escenario(true, false); if (sc.aEliminar.length > aEliminar.length) opciones.push({ clave: 'B', sc, texto: 'Además, los productos bloqueados SOLO por pedidos cancelados (sin pago aprobado)' }) }
  if (!incluirPago && conPagoBloq.length) opciones.push({ clave: 'C', sc: escenario(true, true), texto: 'Además, los que tienen un pedido cancelado con pago APROBADO (por ejemplo, pagos de prueba)' })
  const resumenSc = (sc) => `se eliminan ${sc.aEliminar.length} producto(s)${sc.pedidosAfectados.length ? ` y se ven afectados ${sc.pedidosAfectados.length} pedido(s) cancelado(s)${sc.pedidosConPago.length ? `, ${sc.pedidosConPago.length} con pago aprobado` : ''}` : ''}`
  const bloqueComandos = () => {
    const B = ['COMANDOS LISTOS PARA PEGAR (elegí UNO: cada uno ya trae todas las opciones y los números exactos):']
    if (aEliminar.length) B.push('', `  [A] Lo que muestra esta vista previa: ${resumenSc(actual)}.`, `      ${comando(actual)}`)
    for (const o of opciones) B.push('', `  [${o.clave}] ${o.texto}: ${resumenSc(o.sc)}.`, `      ${comando(o.sc)}`)
    return B
  }
  const opcionesSalida = opciones.map(o => ({ clave: o.clave, comando: comando(o.sc), eliminar: o.sc.aEliminar.length, pedidos: o.sc.pedidosAfectados.length, conPago: o.sc.pedidosConPago.length }))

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
  if (bloqueados.length) {
    L.push(`  NO SE PUEDEN ELIMINAR, tienen pedidos: ${bloqueados.length}  (${listaCorta(bloqueados.map(p => `${p.slug} (${textoPedidos(pedidosDe[p.id])})`))})`, '    La base no permite borrar un producto con pedidos. Se saltean.')
    if (cancelables.length && !borrarPed) L.push('', `  OJO: ${cancelables.length} de ellos tienen SOLO pedidos CANCELADOS (${listaCorta(cancelables.map(p => p.slug))}).`, '    Cancelar un pedido no lo borra: pasa a «Archivados» y sus líneas siguen existiendo, y eso impide borrar el producto.', '    Más abajo tenés los comandos listos para incluirlos.')
    if (borrarPed && conPagoBloq.length) L.push('', `  ATENCIÓN: ${conPagoBloq.length} producto(s) tienen pedidos cancelados con un pago APROBADO registrado (${listaCorta(conPagoBloq.map(p => p.slug))}).`, '    Pueden ser registros reales de dinero, así que NO se tocan salvo que elijas el comando que los incluye.')
    const noCanc = bloqueados.filter(p => !pedidosDe[p.id].soloCancelados)
    if (noCanc.length) L.push('', `  ${noCanc.length} producto(s) tienen pedidos que NO están cancelados (${listaCorta(noCanc.map(p => p.slug))}): siguen bloqueados con cualquier opción.`)
  }
  const porCat = {}; for (const p of aEliminar) { const k = slugDe.get(p.categoryId) || '(sin categoría)'; porCat[k] = (porCat[k] || 0) + 1 }
  if (aEliminar.length) {
    L.push('', 'Por categoría:'); for (const [k, n] of Object.entries(porCat).sort((a, b) => b[1] - a[1]).slice(0, 15)) L.push(`  ${k.padEnd(30)} ${String(n).padStart(4)}`)
    if (Object.keys(porCat).length > 15) L.push(`  y ${Object.keys(porCat).length - 15} categorías más`)
    const slugs = aEliminar.map(p => p.slug)
    L.push('', op.bool.has('--detalle') ? `Productos (${slugs.length}): ${slugs.join(', ')}` : `Productos: ${listaCorta(slugs, 20)}${slugs.length > 20 ? '  (con --detalle se listan todos)' : ''}`)
    L.push('', 'JUNTO CON ELLOS SE BORRARÍA, en cascada:', `  ${variantes.length} variantes`, `  ${imagenes.length} imágenes y videos (${imagenes.filter(i => i.videoUrl).length} son videos)`, `  ${resenas.length} reseñas de clientes`, `  ${favoritos.length} favoritos de usuarios`, `  ${relaciones.length} relaciones de «productos relacionados»`)
  }
  if (pedidosAfectados.length) {
    L.push('', 'PEDIDOS CANCELADOS QUE SE VEN AFECTADOS (son los que hoy impiden borrar esos productos):',
      `  ${pedidosAfectados.length} pedido(s) cancelado(s) con ${lineasDel.length} línea(s) de los productos a eliminar.`,
      `  ${pedidosVaciosIds.length} quedarían SIN líneas y se BORRARÍAN completos; ${pedidosAfectados.length - pedidosVaciosIds.length} se conservan con sus otras líneas (solo se borran las líneas de estos productos).`)
    const verPedidos = op.bool.has('--detalle') ? pedidosAfectados : pedidosAfectados.slice(0, 10)
    for (const o of verPedidos) L.push(`    ${corto(o.id)}  ${fechaCorta(o.createdAt)}  total ${o.total} ${o.currency || ''}${o.mpStatus ? `  (Mercado Pago: ${o.mpStatus})` : ''}${pedidosVaciosIds.includes(o.id) ? '  -> se borra' : '  -> se conserva'}`.replace(/\s+$/, ''))
    if (pedidosAfectados.length > verPedidos.length) L.push(`    y ${pedidosAfectados.length - verPedidos.length} más (con --detalle se listan todos)`)
    if (pedidosConPago.length) L.push(`  ATENCIÓN: ${pedidosConPago.length} de esos pedidos tienen un pago APROBADO registrado. Los incluiste con --incluir-pedidos-con-pago-aprobado: si no son de prueba, no sigas.`)
    L.push('  Revisá que sean pedidos de prueba: borrarlos elimina su registro. Quedan en el respaldo y se pueden restaurar.')
  } else if (borrarPed && aEliminar.length) L.push('', 'Con --borrar-pedidos-cancelados: ninguno de los productos a eliminar tiene pedidos, así que no hay pedidos para borrar.')
  if (aEliminar.length) L.push('', `NO SE TOCA: las categorías, los usuarios, ${pedidosAfectados.length ? 'los demás pedidos (y las otras líneas de los pedidos que se conservan)' : 'los pedidos'} ni los archivos de Cloudinary. Todo lo que se borra queda en un respaldo y se puede restaurar.`)
  const comandoActual = aEliminar.length ? comando(actual) : null
  if (!aEliminar.length) {
    L.push('', 'No hay nada para eliminar con esas opciones.')
    if (opciones.length) L.push('', ...bloqueComandos())
    log('\n' + L.join('\n') + '\n'); return { aplicado: false, eliminados: 0, bloqueados: bloqueados.length, opciones: opcionesSalida }
  }
  if (!aplicar) { L.push('', ...bloqueComandos(), '', 'NO SE BORRÓ NADA. Pegá el comando que elijas: ya incluye --aplicar y los números exactos de esta vista previa.'); log('\n' + L.join('\n') + '\n'); return { aplicado: false, eliminar: aEliminar.length, bloqueados: bloqueados.length, resenas: resenas.length, favoritos: favoritos.length, relaciones: relaciones.length, variantes: variantes.length, imagenes: imagenes.length, pedidos: pedidosAfectados.length, lineasPedido: lineasDel.length, pedidosVacios: pedidosVaciosIds.length, comando: comandoActual, opciones: opcionesSalida } }
  const rechazo = (msg, error, extra = {}) => { L.push('', 'NO SE BORRÓ NADA: ' + msg, `  Comando correcto para esta selección y estas opciones:`, `      ${comandoActual}`); log('\n' + L.join('\n') + '\n'); return { error, comando: comandoActual, ...extra } }
  if (confirmar === null) return rechazo('falta confirmar. Hay que indicar cuántos productos se eliminan.', 'falta_confirmar', { eliminar: aEliminar.length })
  if (confirmar !== aEliminar.length) return rechazo(`pusiste --confirmar ${confirmar}, pero con esas opciones se eliminarían ${aEliminar.length} productos.`, 'confirmar_no_coincide', { eliminar: aEliminar.length })
  if (pedidosAfectados.length) {
    if (confirmarPedidos === null) return rechazo('esto también afecta pedidos cancelados. Hay que indicar cuántos pedidos se ven afectados.', 'falta_confirmar_pedidos', { pedidos: pedidosAfectados.length })
    if (confirmarPedidos !== pedidosAfectados.length) return rechazo(`pusiste --confirmar-pedidos ${confirmarPedidos}, pero con esas opciones se ven afectados ${pedidosAfectados.length} pedidos.`, 'confirmar_pedidos_no_coincide', { pedidos: pedidosAfectados.length })
  } else if (confirmarPedidos !== null) return rechazo('pusiste --confirmar-pedidos pero con esas opciones no hay pedidos para borrar. Sacá esa opción.', 'confirmar_pedidos_sobra')

  // ── Respaldo y borrado ──
  const productosFilas = aEliminar.map(({ images, variants, ...p }) => p)
  const pedidosBorrados = pedidosVaciosIds.map(id => pedidoPorId.get(id))
  const lineasFilas = lineasDel.map(({ order, ...fila }) => fila)
  const respaldo = nombreRespaldo(dir)
  fs.writeFileSync(respaldo, JSON.stringify({ fecha: new Date().toISOString(), seleccion: descripcion, productos: productosFilas, variantes, imagenes, resenas, favoritos, relaciones, pedidos: pedidosBorrados, lineasPedido: lineasFilas }, null, 1))
  try {
    await prisma.$transaction([
      prisma.orderItem.deleteMany({ where: { id: { in: lineasFilas.map(x => x.id) } } }),
      prisma.order.deleteMany({ where: { id: { in: pedidosVaciosIds }, status: 'CANCELLED', items: { none: {} } } }),
      prisma.product.deleteMany({ where: { id: { in: idsDel } } }),
    ])
  } catch (e) {
    fs.rmSync(respaldo, { force: true })
    L.push('', 'NO SE BORRÓ NADA: falló al borrar (' + e.message + '). La operación es todo o nada, así que no se tocó ningún producto, ni ningún pedido.', '  Las causas más probables: (1) desde la vista previa, alguno de esos productos recibió un pedido; (2) en tu base alguna tabla relacionada no tiene configurado el borrado en cascada. Repetí la vista previa y, si el mensaje de la base menciona otra tabla, avisame cuál.')
    log('\n' + L.join('\n') + '\n'); return { error: 'fallo' }
  }
  const quedan = await prisma.product.findMany({ where: { id: { in: idsDel } }, select: { id: true } })
  L.push('', `LISTO. Se eliminaron ${aEliminar.length - quedan.length} productos, con ${variantes.length} variantes, ${imagenes.length} imágenes y videos, ${resenas.length} reseñas, ${favoritos.length} favoritos y ${relaciones.length} relaciones.`)
  if (pedidosAfectados.length) L.push(`Pedidos cancelados: se borraron ${lineasFilas.length} líneas de pedido y ${pedidosBorrados.length} pedidos completos (los demás pedidos se conservan con sus otras líneas).`)
  if (quedan.length) L.push(`  ATENCIÓN: ${quedan.length} producto(s) siguen en la base. Repetí la vista previa para ver cuáles.`)
  if (bloqueados.length) L.push(`Quedan ${bloqueados.length} producto(s) de esa selección que NO se eliminaron (bloqueados por pedidos): ${listaCorta(bloqueados.map(p => p.slug))}. Si querés incluirlos, repetí la vista previa: te muestra los comandos.`)
  L.push(`Respaldo: ${path.relative(process.cwd(), respaldo)}`, `Para deshacer:  node prisma/eliminar-productos-v4.js --restaurar ${path.relative(process.cwd(), respaldo)}`, 'No borres ese respaldo hasta estar seguro: es lo único que permite recuperar las reseñas, los favoritos y los pedidos.')
  log('\n' + L.join('\n') + '\n')
  return { aplicado: true, eliminados: aEliminar.length - quedan.length, respaldo, bloqueados: bloqueados.length, pedidosBorrados: pedidosBorrados.length, lineasBorradas: lineasFilas.length }
}

module.exports = { run, restaurar, leerOpciones, resolverSlug, descendientes }

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  run(prisma, process.argv.slice(2)).catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
}
