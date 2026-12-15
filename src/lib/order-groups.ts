import { STATUS_GROUPS, STATUS_LABELS } from '@/lib/order-status'
import { type StageLike, type StageKind, currentStageOf } from '@/lib/delivery-stages'

// Reglas del admin de pedidos que dependen de las etapas del seguimiento de envío:
// las pestañas y tarjetas de estadísticas, las opciones del desplegable de cada pedido,
// la insignia de color y cómo se aplica un cambio. Son funciones puras (sin base de datos).
// Si todavía no hay etapas creadas, todo funciona con los estados fijos de siempre.

export interface OrderLike { status: string; deliveryStageId?: string | null }

export interface OrderGroup {
  key: string; label: string
  color: string; bg: string; border: string
  match: (o: OrderLike) => boolean
}

const KIND_COLORS: Record<StageKind, { color: string; bg: string; border: string }> = {
  NORMAL:    { color: 'text-blue-600',   bg: 'bg-blue-50',   border: 'border-blue-200'   },
  DELIVERED: { color: 'text-green-600',  bg: 'bg-green-50',  border: 'border-green-200'  },
  CANCELLED: { color: 'text-red-600',    bg: 'bg-red-50',    border: 'border-red-200'    },
  RETURNED:  { color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200' },
}
export const KIND_BADGE: Record<StageKind, string> = {
  NORMAL:    'bg-blue-100 text-blue-700',
  DELIVERED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-600',
  RETURNED:  'bg-orange-100 text-orange-700',
}
const LEGACY_BADGE: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700', PAID: 'bg-blue-100 text-blue-700', PROCESSING: 'bg-indigo-100 text-indigo-700',
  SHIPPED: 'bg-cyan-100 text-cyan-700', DELIVERED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-dior-gray-100 text-dior-gray-500', REFUNDED: 'bg-red-100 text-red-600',
}
const LEGACY_ORDER = ['PENDING', 'PAID', 'SHIPPED', 'PROCESSING', 'DELIVERED', 'CANCELLED', 'REFUNDED']
const GRAY = { color: 'text-dior-gray-500', bg: 'bg-dior-gray-50', border: 'border-dior-gray-200' }

/** Pestañas y tarjetas: una por etapa, más Pendiente de pago y Cancelados. */
export function buildOrderGroups(stages: StageLike[], orders: OrderLike[] = []): OrderGroup[] {
  if (stages.length === 0) {
    return (Object.entries(STATUS_GROUPS) as [string, any][]).map(([key, g]) => ({
      key, label: g.label, color: g.color, bg: g.bg, border: g.border,
      match: (o: OrderLike) => (g.statuses as string[]).includes(o.status),
    }))
  }
  const groups: OrderGroup[] = [
    { key: 'pendpago', label: 'Pend. de Pago', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', match: o => o.status === 'PENDING' },
    ...stages.map(s => ({
      key: 'stage:' + s.id, label: s.nameEs, ...KIND_COLORS[s.kind],
      match: (o: OrderLike) => currentStageOf(o, stages)?.id === s.id,
    })),
    { key: 'archivados', label: 'Cancelados', ...GRAY, match: o => o.status === 'CANCELLED' && !o.deliveryStageId },
  ]
  // Pedidos con un estado anterior a las etapas que todavía no se migraron
  const base = [...groups]
  if (orders.some(o => !base.some(g => g.match(o)))) {
    groups.push({ key: 'otros', label: 'Estado anterior', ...GRAY, match: o => !base.some(g => g.match(o)) })
  }
  return groups
}

export interface SelectOption { value: string; label: string }

/** Valor que muestra el desplegable de un pedido: "stage:<id>" o "status:<ESTADO>". */
export function selectValue(order: OrderLike, stages: StageLike[]): string {
  if (stages.length === 0) return 'status:' + order.status
  if (order.status === 'PENDING') return 'status:PENDING'
  const s = currentStageOf(order, stages)
  return s ? 'stage:' + s.id : 'status:' + order.status
}

export function selectOptions(order: OrderLike, stages: StageLike[]): SelectOption[] {
  if (stages.length === 0) {
    return LEGACY_ORDER.map(s => ({ value: 'status:' + s, label: STATUS_LABELS[s as keyof typeof STATUS_LABELS] }))
  }
  const opts: SelectOption[] = [
    { value: 'status:PENDING', label: 'Pendiente de pago' },
    ...stages.map(s => ({ value: 'stage:' + s.id, label: s.nameEs })),
    { value: 'status:CANCELLED', label: 'Cancelado (antes del envío)' },
  ]
  const cur = selectValue(order, stages)
  if (!opts.some(o => o.value === cur)) {
    const st = cur.slice('status:'.length)
    opts.push({ value: cur, label: `${STATUS_LABELS[st as keyof typeof STATUS_LABELS] ?? st} (anterior)` })
  }
  return opts
}

export function badgeFor(order: OrderLike, stages: StageLike[]): { label: string; className: string } {
  const legacy = () => ({
    label: STATUS_LABELS[order.status as keyof typeof STATUS_LABELS] ?? order.status,
    className: LEGACY_BADGE[order.status] ?? LEGACY_BADGE.PAID,
  })
  if (stages.length === 0) return legacy()
  if (order.status === 'PENDING') return { label: 'Pendiente de pago', className: LEGACY_BADGE.PENDING }
  const s = currentStageOf(order, stages)
  return s ? { label: s.nameEs, className: KIND_BADGE[s.kind] } : legacy()
}

/** Cuerpo del PATCH /api/admin/orders para un valor del desplegable. */
export function requestBody(orderId: string, value: string): { id: string; stageId?: string; status?: string } {
  return value.startsWith('stage:') ? { id: orderId, stageId: value.slice(6) } : { id: orderId, status: value.slice(7) }
}

/** Qué cambia en el pedido (en pantalla) una vez que el servidor aceptó el cambio. */
export function patchAfterChange(
  value: string, order: OrderLike, response: { status?: string; deliveryStageId?: string | null } | null,
): { status: string; deliveryStageId: string | null } {
  if (value.startsWith('stage:')) {
    return { status: response?.status ?? order.status, deliveryStageId: response?.deliveryStageId ?? value.slice(6) }
  }
  const status = value.slice(7)
  // Pendiente de pago y Cancelado sacan al pedido de su etapa (lo mismo que hace el servidor)
  return { status, deliveryStageId: status === 'PENDING' || status === 'CANCELLED' ? null : (order.deliveryStageId ?? null) }
}
