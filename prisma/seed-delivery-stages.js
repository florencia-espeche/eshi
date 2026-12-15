// Etapas de delivery: crea las etapas sugeridas si todavía no hay ninguna y pasa los pedidos
// que tienen un estado anterior (Enviado, En distribución, Entregado, Devolución, Cancelado
// después de enviarse) a su etapa nueva, conservando las fechas del historial.
//
// Uso (desde la carpeta del proyecto):
//   node prisma/seed-delivery-stages.js --dry     muestra qué haría, sin cambiar nada
//   node prisma/seed-delivery-stages.js           lo hace
// Se puede correr más de una vez: lo que ya está pasado no se vuelve a tocar.

const SUGGESTED = [
  { nameEs: 'En la tienda',      nameEn: 'In the store',       kind: 'NORMAL',
    descriptionEs: 'Tu compra está confirmada y tu pedido se está preparando.', descriptionEn: 'Your purchase is confirmed and your order is being prepared.' },
  { nameEs: 'Enviado',           nameEn: 'Shipped',            kind: 'NORMAL',
    descriptionEs: 'Tu pedido salió de nuestra tienda.',                         descriptionEn: 'Your order has left our store.' },
  { nameEs: 'En distribución',   nameEn: 'Out for delivery',   kind: 'NORMAL',
    descriptionEs: 'Tu pedido está en camino a tu domicilio.',                   descriptionEn: 'Your order is on its way to you.' },
  { nameEs: 'Entregado',         nameEn: 'Delivered',          kind: 'DELIVERED',
    descriptionEs: 'Entregado y confirmado.',                                    descriptionEn: 'Delivered and confirmed.' },
  { nameEs: 'Entrega cancelada', nameEn: 'Delivery cancelled', kind: 'CANCELLED',
    descriptionEs: 'La entrega fue cancelada.',                                  descriptionEn: 'The delivery was cancelled.' },
  { nameEs: 'Devolución',        nameEn: 'Return',             kind: 'RETURNED',
    descriptionEs: 'El pedido fue devuelto.',                                    descriptionEn: 'The order was returned.' },
]
const KIND_STATUS = { NORMAL: 'PAID', DELIVERED: 'DELIVERED', CANCELLED: 'CANCELLED', RETURNED: 'REFUNDED' }
const LEGACY = ['SHIPPED', 'PROCESSING', 'DELIVERED', 'REFUNDED']

async function run(prisma, { dry = false, log = console.log } = {}) {
  const out = { created: 0, converted: 0, skipped: 0, events: 0 }
  let stages = await prisma.deliveryStage.findMany({ orderBy: { seq: 'asc' } })

  if (stages.length === 0) {
    log(`No hay etapas: se crean las ${SUGGESTED.length} sugeridas.`)
    if (!dry) for (const s of SUGGESTED) await prisma.deliveryStage.create({ data: s })
    out.created = SUGGESTED.length
    stages = dry
      ? SUGGESTED.map((s, i) => ({ id: 'dry' + i, seq: i + 1, ...s }))
      : await prisma.deliveryStage.findMany({ orderBy: { seq: 'asc' } })
  } else {
    log(`Ya hay ${stages.length} etapas: no se crean otras.`)
  }

  // A qué etapa va cada estado anterior (por tipo y posición, así sirve aunque se hayan renombrado)
  const normals = stages.filter(s => s.kind === 'NORMAL')
  const firstOf = k => stages.find(s => s.kind === k) || null
  const stageFor = {
    SHIPPED: normals[1] || null, PROCESSING: normals[2] || null,
    DELIVERED: firstOf('DELIVERED'), REFUNDED: firstOf('RETURNED'), CANCELLED: firstOf('CANCELLED'),
  }

  const candidates = await prisma.order.findMany({
    where: { deliveryStageId: null, status: { in: LEGACY } }, select: { id: true, status: true, updatedAt: true },
  })
  // Cancelados que llegaron a salir de la tienda (se distinguen de un pago abandonado por su historial)
  const cancelled = await prisma.order.findMany({ where: { deliveryStageId: null, status: 'CANCELLED' }, select: { id: true, status: true, updatedAt: true } })
  const shippedIds = new Set()
  if (cancelled.length) {
    const rows = await prisma.orderStatusEvent.findMany({
      where: { orderId: { in: cancelled.map(o => o.id) }, status: { in: ['SHIPPED', 'PROCESSING', 'DELIVERED'] } }, select: { orderId: true },
    })
    rows.forEach(r => shippedIds.add(r.orderId))
  }
  const todo = candidates.concat(cancelled.filter(o => shippedIds.has(o.id)))
  log(`Pedidos con estado anterior para pasar a etapas: ${todo.length}`)

  for (const o of todo) {
    const target = stageFor[o.status]
    if (!target) { out.skipped++; log(`  - pedido ${o.id}: no hay etapa para "${o.status}", se deja como está`); continue }
    const history = await prisma.orderStatusEvent.findMany({ where: { orderId: o.id }, orderBy: { createdAt: 'asc' }, select: { status: true, createdAt: true } })
    const events = []
    for (const h of history) {
      const st = stageFor[h.status]
      if (!st) continue                                           // PAID y PENDING no son etapas
      if (events.length && events[events.length - 1].stageId === st.id) continue
      events.push({ orderId: o.id, stageId: st.id, createdAt: h.createdAt })
    }
    if (!events.length || events[events.length - 1].stageId !== target.id) events.push({ orderId: o.id, stageId: target.id, createdAt: o.updatedAt })
    if (!dry) {
      await prisma.order.update({ where: { id: o.id }, data: { deliveryStageId: target.id, status: KIND_STATUS[target.kind] } })
      await prisma.orderStageEvent.createMany({ data: events })
    }
    out.converted++; out.events += events.length
  }
  log(`${dry ? '[PRUEBA, no se cambió nada] ' : ''}Etapas creadas: ${out.created} · pedidos pasados: ${out.converted} · sin etapa para pasar: ${out.skipped} · fechas de historial copiadas: ${out.events}`)
  return out
}

module.exports = { run, SUGGESTED }

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  run(prisma, { dry: process.argv.includes('--dry') })
    .catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 })
    .finally(() => prisma.$disconnect())
}
