// Etapas del seguimiento de envío: tipos, reglas y funciones puras (sin base de datos).
// Las usan el admin (menú Delivery), las páginas del comprador, la app y las pruebas.
//
// Una etapa tiene un TIPO que define su color y cómo afecta al pedido:
//   NORMAL     paso común del recorrido (En la tienda, Enviado, En distribución...)
//   DELIVERED  cierre exitoso (Entregado). Pone el pedido en Entregado.
//   CANCELLED  la entrega se cancelo. Pone el pedido en Cancelado.
//   RETURNED   devolución. Pone el pedido en Devolución.
// El orden es siempre el de creación (campo seq).

export type StageKind = 'NORMAL' | 'DELIVERED' | 'CANCELLED' | 'RETURNED'

export const STAGE_KINDS: StageKind[] = ['NORMAL', 'DELIVERED', 'CANCELLED', 'RETURNED']
export const MAX_STAGES = 12

export interface StageLike {
  id: string
  seq: number
  nameEs: string
  nameEn: string
  descriptionEs: string
  descriptionEn: string
  kind: StageKind
}

export const KIND_LABEL: Record<StageKind, string> = {
  NORMAL:    'Normal',
  DELIVERED: 'Entregado (cierre exitoso)',
  CANCELLED: 'Entrega cancelada',
  RETURNED:  'Devolución',
}

export const KIND_HELP: Record<StageKind, string> = {
  NORMAL:    'Un paso común del recorrido. Se ve siempre en el seguimiento.',
  DELIVERED: 'Cierre exitoso: se pinta en verde. Se ve siempre en el seguimiento.',
  CANCELLED: 'La entrega no se concretó: se pinta en rojo y el pedido pasa a Cancelado. Solo se ve cuando le toca al pedido.',
  RETURNED:  'El pedido volvió: se pinta en ámbar y el pedido pasa a Devolución. Solo se ve cuando le toca al pedido.',
}

/** Estado del pedido que corresponde a cada tipo de etapa. */
export function kindToOrderStatus(kind: StageKind): 'PAID' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED' {
  if (kind === 'DELIVERED') return 'DELIVERED'
  if (kind === 'CANCELLED') return 'CANCELLED'
  if (kind === 'RETURNED')  return 'REFUNDED'
  return 'PAID'
}

/** Las etapas que siempre se ven en el recorrido (las de excepción solo aparecen si le tocan al pedido). */
export function isMainPathKind(kind: StageKind): boolean {
  return kind === 'NORMAL' || kind === 'DELIVERED'
}

export function sortStages<T extends { seq: number }>(stages: T[]): T[] {
  return [...stages].sort((a, b) => a.seq - b.seq)
}

/** Punto de partida de todo pedido pagado: la primera etapa Normal por orden de creación. */
export function initialStage<T extends StageLike>(stages: T[]): T | null {
  return sortStages(stages).find(s => s.kind === 'NORMAL') ?? null
}

export function stageName(s: Pick<StageLike, 'nameEs' | 'nameEn'>, lang: string): string {
  return lang === 'es' ? s.nameEs : (s.nameEn.trim() || s.nameEs)
}

export function stageDescription(s: Pick<StageLike, 'descriptionEs' | 'descriptionEn'>, lang: string): string {
  return lang === 'es' ? s.descriptionEs : (s.descriptionEn.trim() || s.descriptionEs)
}

/**
 * Etapa en la que está un pedido, o null si no corresponde mostrar una etapa
 * (pago pendiente, cancelado antes de enviarse, o un pedido con un estado antiguo
 * que todavía no se pasó a las etapas nuevas).
 */
export function currentStageOf<T extends StageLike>(
  order: { status: string; deliveryStageId?: string | null },
  stages: T[],
): T | null {
  if (stages.length === 0 || order.status === 'PENDING') return null
  if (order.deliveryStageId) {
    const s = stages.find(x => x.id === order.deliveryStageId)
    if (s) return s
  }
  // Un pedido pagado que todavía no tiene etapa elegida está en la primera.
  if (order.status === 'PAID') return initialStage(stages)
  return null
}

export function stageLabelForOrder(
  order: { status: string; deliveryStageId?: string | null },
  stages: StageLike[],
  lang: string,
): string | null {
  const s = currentStageOf(order, stages)
  return s ? stageName(s, lang) : null
}

// ─── Validaciones (las usa la API del admin) ─────────────────────────────────

export interface StageInput {
  nameEs?: unknown; nameEn?: unknown; descriptionEs?: unknown; descriptionEn?: unknown; kind?: unknown
}
export interface StageClean {
  nameEs: string; nameEn: string; descriptionEs: string; descriptionEn: string; kind: StageKind
}
export type Validation<T> = { ok: true; value: T } | { ok: false; error: string }

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

export function validateStageInput(
  input: StageInput,
  opts: { existing: StageLike[]; editingId?: string },
): Validation<StageClean> {
  const value: StageClean = {
    nameEs: str(input.nameEs),
    nameEn: str(input.nameEn),
    descriptionEs: str(input.descriptionEs),
    descriptionEn: str(input.descriptionEn),
    kind: (input.kind ?? 'NORMAL') as StageKind,
  }
  if (!value.nameEs) return { ok: false, error: 'El nombre en español es obligatorio.' }
  if (value.nameEs.length > 60 || value.nameEn.length > 60) return { ok: false, error: 'Los nombres pueden tener hasta 60 caracteres.' }
  if (value.descriptionEs.length > 160 || value.descriptionEn.length > 160) return { ok: false, error: 'Las descripciones pueden tener hasta 160 caracteres.' }
  if (!STAGE_KINDS.includes(value.kind)) return { ok: false, error: 'El tipo de etapa no es válido.' }

  if (!opts.editingId) {
    if (opts.existing.length >= MAX_STAGES) return { ok: false, error: `Se pueden tener hasta ${MAX_STAGES} etapas.` }
    if (opts.existing.length === 0 && value.kind !== 'NORMAL') {
      return { ok: false, error: 'La primera etapa tiene que ser de tipo Normal: es el punto de partida de todos los pedidos.' }
    }
  } else {
    const others = opts.existing.filter(s => s.id !== opts.editingId)
    if (others.length > 0 && value.kind !== 'NORMAL' && !others.some(s => s.kind === 'NORMAL')) {
      return { ok: false, error: 'Tiene que existir al menos una etapa de tipo Normal: es el punto de partida de todos los pedidos.' }
    }
  }
  return { ok: true, value }
}

export function validateStageDeletion(stageId: string, existing: StageLike[]): Validation<null> {
  const others = existing.filter(s => s.id !== stageId)
  if (others.length > 0 && !others.some(s => s.kind === 'NORMAL')) {
    return { ok: false, error: 'No se puede borrar la única etapa de tipo Normal: es el punto de partida. Creá otra Normal antes.' }
  }
  return { ok: true, value: null }
}

/**
 * A dónde van los pedidos de una etapa que se borra: la etapa anterior del recorrido
 * (la Normal o Entregado más cercana hacia atrás). Si era la primera, la siguiente.
 * Se usa la del recorrido y no la anterior a secas, para que un pedido devuelto no
 * termine en "Entrega cancelada" solo por haberse creado esa etapa antes.
 */
export function deletionTarget<T extends StageLike>(stageId: string, existing: T[]): T | null {
  const sorted = sortStages(existing)
  const stage = sorted.find(s => s.id === stageId)
  if (!stage) return null
  const main = sorted.filter(s => s.id !== stageId && isMainPathKind(s.kind))
  const before = main.filter(s => s.seq < stage.seq)
  if (before.length) return before[before.length - 1]
  const after = main.filter(s => s.seq > stage.seq)
  return after.length ? after[0] : null
}

/** Etapas que propone el admin cuando todavía no hay ninguna (botón "Crear etapas sugeridas"). */
export const SUGGESTED_STAGES: { nameEs: string; nameEn: string; descriptionEs: string; descriptionEn: string; kind: StageKind }[] = [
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
