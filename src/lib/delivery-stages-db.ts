import { prisma } from '@/lib/prisma'
import {
  type StageKind, type StageLike, type StageInput,
  kindToOrderStatus, validateStageInput, validateStageDeletion, deletionTarget,
} from '@/lib/delivery-stages'

// Operaciones de base de datos de las etapas del seguimiento de envío.
// Las lecturas para el comprador (listStages, getOrderStageEvents) nunca lanzan: si la tabla
// todavía no existe (falta correr `prisma db push`), devuelven vacío y el sitio sigue con
// el recorrido de respaldo.

export class StageError extends Error {
  constructor(public code: 'INVALID' | 'STAGE_NOT_FOUND' | 'ORDER_NOT_FOUND', message: string) {
    super(message)
  }
}

type Row = {
  id: string; seq: number; nameEs: string; nameEn: string; descriptionEs: string; descriptionEn: string; kind: string
  nameFr?: string | null; nameIt?: string | null; descriptionFr?: string | null; descriptionIt?: string | null
}
export function toStageLike(r: Row): StageLike {
  return {
    id: r.id, seq: r.seq, nameEs: r.nameEs, nameEn: r.nameEn, descriptionEs: r.descriptionEs, descriptionEn: r.descriptionEn,
    nameFr: r.nameFr ?? '', nameIt: r.nameIt ?? '', descriptionFr: r.descriptionFr ?? '', descriptionIt: r.descriptionIt ?? '',
    kind: r.kind as StageKind,
  }
}

/** Etapas en orden de creación. Para las páginas del comprador: nunca lanza. */
export async function listStages(): Promise<StageLike[]> {
  try {
    const rows = await prisma.deliveryStage.findMany({ orderBy: { seq: 'asc' } })
    return rows.map(toStageLike)
  } catch (e) {
    console.error('[delivery-stages] no se pudieron leer las etapas:', e)
    return []
  }
}

/** Cuándo llegó el pedido a cada etapa. Nunca lanza. */
export async function getOrderStageEvents(orderId: string): Promise<{ stageId: string; createdAt: Date }[]> {
  try {
    return await prisma.orderStageEvent.findMany({
      where: { orderId }, orderBy: { createdAt: 'asc' }, select: { stageId: true, createdAt: true },
    })
  } catch (e) {
    console.error('[delivery-stages] no se pudo leer el historial de etapas del pedido', orderId, e)
    return []
  }
}

/** Para el admin: lanza si algo falla, así el error se ve. Incluye cuántos pedidos hay en cada etapa. */
export async function listStagesWithCounts() {
  const rows = await prisma.deliveryStage.findMany({
    orderBy: { seq: 'asc' },
    include: { _count: { select: { orders: true } } },
  })
  return rows.map(r => ({ ...toStageLike(r), orderCount: r._count.orders, createdAt: r.createdAt }))
}

export async function createStage(input: StageInput) {
  const existing = (await prisma.deliveryStage.findMany({ orderBy: { seq: 'asc' } })).map(toStageLike)
  const v = validateStageInput(input, { existing })
  if (!v.ok) throw new StageError('INVALID', v.error)
  return prisma.deliveryStage.create({ data: v.value })
}

export async function updateStage(id: string, input: StageInput) {
  const existing = (await prisma.deliveryStage.findMany({ orderBy: { seq: 'asc' } })).map(toStageLike)
  const current = existing.find(s => s.id === id)
  if (!current) throw new StageError('STAGE_NOT_FOUND', 'La etapa no existe.')
  // Lo que no se envía se conserva
  const merged: StageInput = {
    nameEs: input.nameEs ?? current.nameEs, nameEn: input.nameEn ?? current.nameEn,
    descriptionEs: input.descriptionEs ?? current.descriptionEs, descriptionEn: input.descriptionEn ?? current.descriptionEn,
    nameFr: input.nameFr ?? current.nameFr, nameIt: input.nameIt ?? current.nameIt,
    descriptionFr: input.descriptionFr ?? current.descriptionFr, descriptionIt: input.descriptionIt ?? current.descriptionIt,
    kind: input.kind ?? current.kind,
  }
  const v = validateStageInput(merged, { existing, editingId: id })
  if (!v.ok) throw new StageError('INVALID', v.error)
  // Si cambia el tipo, el estado de los pedidos que están en esta etapa tiene que acompañarlo.
  return prisma.$transaction(async (tx) => {
    const updated = await tx.deliveryStage.update({ where: { id }, data: v.value })
    if (v.value.kind !== current.kind) {
      await tx.order.updateMany({ where: { deliveryStageId: id }, data: { status: kindToOrderStatus(v.value.kind) } })
    }
    return updated
  })
}

/**
 * Cambia la etapa de un pedido: guarda la etapa, pone el estado del pedido que corresponde al
 * tipo de la etapa y anota fecha y hora en el historial (si no es la misma etapa de antes).
 */
export async function setOrderStage(orderId: string, stageId: string) {
  return prisma.$transaction(async (tx) => {
    const stage = await tx.deliveryStage.findUnique({ where: { id: stageId } })
    if (!stage) throw new StageError('STAGE_NOT_FOUND', 'La etapa no existe.')
    const exists = await tx.order.findUnique({ where: { id: orderId }, select: { id: true } })
    if (!exists) throw new StageError('ORDER_NOT_FOUND', 'El pedido no existe.')

    const order = await tx.order.update({
      where: { id: orderId },
      data: { deliveryStageId: stage.id, status: kindToOrderStatus(stage.kind as StageKind) },
      select: { id: true, status: true, deliveryStageId: true, updatedAt: true },
    })
    const last = await tx.orderStageEvent.findFirst({ where: { orderId }, orderBy: { createdAt: 'desc' }, select: { stageId: true } })
    if (last?.stageId !== stage.id) await tx.orderStageEvent.create({ data: { orderId, stageId: stage.id } })
    return order
  })
}

/** Borra una etapa. Los pedidos que estaban en ella pasan a la etapa anterior del recorrido. */
export async function deleteStageMovingOrders(stageId: string) {
  return prisma.$transaction(async (tx) => {
    const all = (await tx.deliveryStage.findMany({ orderBy: { seq: 'asc' } })).map(toStageLike)
    const stage = all.find(s => s.id === stageId)
    if (!stage) throw new StageError('STAGE_NOT_FOUND', 'La etapa no existe.')
    const check = validateStageDeletion(stageId, all)
    if (!check.ok) throw new StageError('INVALID', check.error)

    const target = deletionTarget(stageId, all)
    const affected = await tx.order.findMany({ where: { deliveryStageId: stageId }, select: { id: true } })
    let moved = 0
    if (affected.length > 0 && target) {
      await tx.order.updateMany({
        where: { deliveryStageId: stageId },
        data: { deliveryStageId: target.id, status: kindToOrderStatus(target.kind) },
      })
      await tx.orderStageEvent.createMany({ data: affected.map(o => ({ orderId: o.id, stageId: target.id })) })
      moved = affected.length
    }
    // Sin otra etapa a donde ir, el pedido queda sin etapa (la base lo hace sola al borrar).
    await tx.deliveryStage.delete({ where: { id: stageId } })
    return { moved, targetId: target?.id ?? null, targetName: target?.nameEs ?? null }
  })
}
