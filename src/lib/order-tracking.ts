// Calcula, a partir del estado de un pedido y de su historial de cambios, qué
// tiene que mostrar el seguimiento de envío: por qué parada va el camioncito,
// qué etapas ya se cumplieron y con qué fecha. Lo usan la página web y la app,
// así los dos muestran exactamente lo mismo.
//
// Recorrido: En la tienda → Enviado → En distribución → Entregado → Devolución

import {
  type StageKind, type StageLike, sortStages, initialStage, isMainPathKind, stageName, stageDescription, trFrIt,
} from '@/lib/delivery-stages'

export type TrackLang = 'es' | 'en' | 'fr' | 'it'
export type StepTone = 'default' | 'ok' | 'bad' | 'warn'
export type StepKey = string

export interface TrackingEventInput {
  status: string
  createdAt: Date | string
}

export interface TrackingStep {
  key: StepKey
  label: string
  description: string
  /** Tipo de la etapa cuando viene del admin (null en el recorrido de respaldo). */
  kind?: StageKind | null
  state: 'done' | 'current' | 'upcoming'
  tone: StepTone
  /** Momento (ISO) en que el pedido llegó a esta etapa, si se conoce. */
  at: string | null
  /** true si la fecha es la de la última modificación y no la de un evento registrado. */
  approximate: boolean
}

export interface Tracking {
  /**
   * route       = camino con las 5 paradas
   * unavailable = la compra todavía no está confirmada (pago pendiente)
   * cancelled   = pedido cancelado sin haberse enviado
   */
  mode: 'route' | 'unavailable' | 'cancelled'
  headline: string
  detail: string | null
  /** 0 a 4 = parada en la que está el camión; -1 cuando no hay recorrido. */
  truckIndex: number
  /** true cuando es una devolución: el camión mira hacia el otro lado. */
  returning: boolean
  steps: TrackingStep[]
}

interface Input {
  status: string
  createdAt: Date | string
  updatedAt: Date | string
  /** Historial de estados anterior (tabla OrderStatusEvent). Lo usa el recorrido de respaldo. */
  events: TrackingEventInput[]
  lang: TrackLang
  /** Etapas creadas en el admin. Si hay al menos una, el recorrido sale de ellas. */
  stages?: StageLike[]
  currentStageId?: string | null
  stageEvents?: { stageId: string; createdAt: Date | string }[]
}

const SHIPPED_STATES = ['SHIPPED', 'PROCESSING', 'DELIVERED', 'REFUNDED']

/**
 * El enlace "Seguir envío" solo se habilita con la compra confirmada.
 *  available = se puede abrir
 *  waiting   = pago pendiente: se muestra deshabilitado
 *  none      = no corresponde mostrarlo (cancelado sin haberse enviado)
 */
export function trackingAvailability(
  status: string,
  shippedBefore: boolean,
  deliveryStageId?: string | null,
): 'available' | 'waiting' | 'none' {
  if (status === 'PENDING') return 'waiting'
  // Cancelado con una etapa elegida (Entrega cancelada) sí tiene recorrido que mostrar.
  if (status === 'CANCELLED') return (shippedBefore || !!deliveryStageId) ? 'available' : 'none'
  if (['PAID', 'SHIPPED', 'PROCESSING', 'DELIVERED', 'REFUNDED'].includes(status)) return 'available'
  return 'none'
}

/** true si en el historial figura que el pedido llegó a salir de la tienda. */
export function hasShippedHistory(events: TrackingEventInput[]): boolean {
  return events.some(e => ['SHIPPED', 'PROCESSING', 'DELIVERED'].includes(e.status))
}

function buildLegacyTracking(input: Input): Tracking {
  const es = input.lang === 'es'
  const t = (a: string, b: string) => (es ? a : trFrIt(b, input.lang))
  const status = input.status

  const events = [...input.events].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  )
  const lastAt = (...statuses: string[]): string | null => {
    for (let i = events.length - 1; i >= 0; i--) {
      if (statuses.includes(events[i].status)) return new Date(events[i].createdAt).toISOString()
    }
    return null
  }
  const hasEvent = (...statuses: string[]) => events.some(e => statuses.includes(e.status))
  const createdIso = new Date(input.createdAt).toISOString()
  const updatedIso = new Date(input.updatedAt).toISOString()

  if (status === 'PENDING') {
    return {
      mode: 'unavailable',
      headline: t('El seguimiento se habilita cuando se confirma el pago.', 'Tracking is available once the payment is confirmed.'),
      detail: t(
        'Apenas se confirme tu compra vas a poder seguir tu envío desde acá.',
        'As soon as your purchase is confirmed you will be able to follow your delivery here.',
      ),
      truckIndex: -1,
      returning: false,
      steps: [],
    }
  }

  // ¿Alguna vez salió el pedido de la tienda? Un pedido cancelado que nunca se
  // envió (por ejemplo, un pago abandonado) no tiene camino que mostrar.
  const wasShipped =
    SHIPPED_STATES.includes(status) || hasEvent('SHIPPED', 'PROCESSING', 'DELIVERED')

  if (status === 'CANCELLED' && !wasShipped) {
    return {
      mode: 'cancelled',
      headline: t('Este pedido fue cancelado antes de enviarse.', 'This order was cancelled before it was shipped.'),
      detail: null,
      truckIndex: -1,
      returning: false,
      steps: [],
    }
  }

  let truckIndex = 0 // PAID, y cualquier estado que no sea uno de los de abajo: En la tienda
  if (status === 'SHIPPED') truckIndex = 1
  else if (status === 'PROCESSING') truckIndex = 2
  else if (status === 'DELIVERED') truckIndex = 3
  else if (status === 'CANCELLED') truckIndex = 3
  else if (status === 'REFUNDED') truckIndex = 4

  const deliveryFailed = status === 'CANCELLED'
  const deliveredOk = !deliveryFailed && (status === 'DELIVERED' || hasEvent('DELIVERED'))

  const deliveredTone: StepTone = deliveryFailed ? 'bad' : deliveredOk ? 'ok' : 'default'
  const deliveredLabel = deliveryFailed
    ? t('Entregado cancelado', 'Delivery cancelled')
    : deliveredOk
      ? t('Entregado confirmado', 'Delivered')
      : t('Entregado', 'Delivered')
  const deliveredDescription = deliveryFailed
    ? t('La entrega fue cancelada.', 'The delivery was cancelled.')
    : deliveredOk
      ? t('Entregado y confirmado.', 'Delivered and confirmed.')
      : t('Entrega del pedido al comprador.', 'Delivery of the order to the buyer.')

  const base: Array<{
    key: StepKey
    label: string
    description: string
    tone: StepTone
    at: string | null
  }> = [
    {
      key: 'store',
      label: t('En la tienda', 'In the store'),
      description: t('Tu compra está confirmada y tu pedido se está preparando.', 'Your purchase is confirmed and your order is being prepared.'),
      tone: 'default',
      // Fecha de la compra: coincide en la práctica con la confirmación del pago.
      at: lastAt('PAID') ?? createdIso,
    },
    {
      key: 'shipped',
      label: t('Enviado', 'Shipped'),
      description: t('Tu pedido salió de nuestra tienda.', 'Your order has left our store.'),
      tone: 'default',
      at: lastAt('SHIPPED'),
    },
    {
      key: 'distribution',
      label: t('En distribución', 'Out for delivery'),
      description: t('Tu pedido está en camino a tu domicilio.', 'Your order is on its way to you.'),
      tone: 'default',
      at: lastAt('PROCESSING'),
    },
    {
      key: 'delivered',
      label: deliveredLabel,
      description: deliveredDescription,
      tone: deliveredTone,
      at: deliveryFailed ? lastAt('CANCELLED') : lastAt('DELIVERED'),
    },
    {
      key: 'return',
      label: t('Devolución', 'Return'),
      description: status === 'REFUNDED'
        ? t('El pedido fue devuelto.', 'The order was returned.')
        : t('Solo si se gestiona una devolución.', 'Only if a return is requested.'),
      tone: 'warn',
      at: lastAt('REFUNDED'),
    },
  ]

  const steps: TrackingStep[] = base.map((s, i) => {
    const state: TrackingStep['state'] =
      i < truckIndex ? 'done' : i === truckIndex ? 'current' : 'upcoming'
    let at = state === 'upcoming' ? null : s.at
    let approximate = false
    if (state === 'current' && !at) {
      at = updatedIso
      approximate = true
    }
    return {
      key: s.key,
      label: s.label,
      description: s.description,
      state,
      // Una etapa que todavía no se alcanzó no se pinta con el color de su resultado.
      tone: state === 'upcoming' ? 'default' : s.tone,
      at,
      approximate,
    }
  })

  let headline: string
  let detail: string | null = null
  if (status === 'PAID') {
    headline = t('Tu compra fue confirmada. Estamos preparando tu pedido.', 'Your purchase is confirmed. We are preparing your order.')
  } else if (status === 'SHIPPED') {
    headline = t('Tu pedido fue enviado.', 'Your order has been shipped.')
  } else if (status === 'PROCESSING') {
    headline = t('Tu pedido está en distribución.', 'Your order is out for delivery.')
  } else if (status === 'DELIVERED') {
    headline = t('Tu pedido fue entregado.', 'Your order was delivered.')
  } else if (status === 'CANCELLED') {
    headline = t('La entrega fue cancelada.', 'The delivery was cancelled.')
    detail = t('Si tenés dudas, contactanos y lo revisamos juntos.', 'If you have questions, contact us and we will look into it.')
  } else if (status === 'REFUNDED') {
    headline = t('Tu pedido fue devuelto.', 'Your order was returned.')
  } else {
    headline = t('Estado del pedido actualizado.', 'Order status updated.')
  }

  return {
    mode: 'route',
    headline,
    detail,
    truckIndex,
    returning: status === 'REFUNDED',
    steps,
  }
}

// ─── Recorrido a partir de las etapas creadas en el admin ────────────────────

const TONE_BY_KIND: Record<StageKind, StepTone> = { NORMAL: 'default', DELIVERED: 'ok', CANCELLED: 'bad', RETURNED: 'warn' }

function buildStageTracking(input: Input, allStages: StageLike[]): Tracking | null {
  const es = input.lang === 'es'
  const t = (a: string, b: string) => (es ? a : trFrIt(b, input.lang))
  const status = input.status

  if (status === 'PENDING') {
    return {
      mode: 'unavailable',
      headline: t('El seguimiento se habilita cuando se confirma el pago.', 'Tracking is available once the payment is confirmed.'),
      detail: t(
        'Apenas se confirme tu compra vas a poder seguir tu envío desde acá.',
        'As soon as your purchase is confirmed you will be able to follow your delivery here.',
      ),
      truckIndex: -1, returning: false, steps: [],
    }
  }

  const stages  = sortStages(allStages)
  const initial = initialStage(stages) ?? stages[0]
  let current = input.currentStageId ? stages.find(s => s.id === input.currentStageId) : undefined
  // Un pedido pagado sin etapa elegida está en la primera. Con cualquier otro estado y sin
  // etapa (un pedido anterior a las etapas), lo resuelve el recorrido de respaldo.
  if (!current) {
    if (status === 'PAID') current = initial
    else return null
  }

  const main = stages.filter(s => isMainPathKind(s.kind))
  const events = (input.stageEvents ?? [])
    .map(e => ({ stageId: e.stageId, at: new Date(e.createdAt).getTime() }))
    .sort((a, b) => a.at - b.at)
  const lastAt = (stageId: string, notAfter = Infinity): string | null => {
    for (let i = events.length - 1; i >= 0; i--) {
      if (events[i].stageId === stageId && events[i].at <= notAfter) return new Date(events[i].at).toISOString()
    }
    return null
  }
  const createdIso = new Date(input.createdAt).toISOString()
  const updatedIso = new Date(input.updatedAt).toISOString()

  // Qué etapas se dibujan. Las de excepción (cancelada, devolución) solo aparecen cuando le
  // tocan al pedido, y en ese caso el recorrido termina ahí.
  let path: StageLike[]
  let currentIdx: number
  if (isMainPathKind(current.kind)) {
    path = main
    currentIdx = Math.max(0, main.findIndex(s => s.id === current!.id))
  } else {
    const excAt = lastAt(current.id) ? new Date(lastAt(current.id)!).getTime() : Infinity
    let reached = -1
    main.forEach((s, i) => { if (lastAt(s.id, excAt)) reached = Math.max(reached, i) })
    // Sin historial: una devolución se asume posterior a la entrega; una entrega cancelada, desde el inicio.
    if (reached < 0) reached = current.kind === 'RETURNED' ? main.length - 1 : 0
    path = [...main.slice(0, reached + 1), current]
    currentIdx = path.length - 1
  }

  const steps: TrackingStep[] = path.map((s, i) => {
    const state: TrackingStep['state'] = i < currentIdx ? 'done' : i === currentIdx ? 'current' : 'upcoming'
    let at = state === 'upcoming' ? null : lastAt(s.id)
    let approximate = false
    if (state !== 'upcoming' && !at) {
      if (s.id === initial.id) at = createdIso                 // fecha de la compra
      else if (state === 'current') { at = updatedIso; approximate = true }
    }
    return {
      key: s.id,
      label: stageName(s, input.lang),
      description: stageDescription(s, input.lang),
      kind: s.kind,
      state,
      tone: state === 'upcoming' ? 'default' : TONE_BY_KIND[s.kind],
      at,
      approximate,
    }
  })

  const desc = stageDescription(current, input.lang)
  let headline: string
  let detail: string | null = null
  if (current.kind === 'DELIVERED')      headline = desc || t('Tu pedido fue entregado.', 'Your order was delivered.')
  else if (current.kind === 'CANCELLED') {
    headline = desc || t('La entrega fue cancelada.', 'The delivery was cancelled.')
    detail = t('Si tenés dudas, contactanos y lo revisamos juntos.', 'If you have questions, contact us and we will look into it.')
  }
  else if (current.kind === 'RETURNED')  headline = desc || t('Tu pedido fue devuelto.', 'Your order was returned.')
  else if (current.id === initial.id)    headline = desc || t('Tu compra fue confirmada. Estamos preparando tu pedido.', 'Your purchase is confirmed. We are preparing your order.')
  else                                   headline = desc || (input.lang === 'es' ? `Estado de tu pedido: ${stageName(current, 'es')}.` : input.lang === 'fr' ? `Statut de votre commande : ${stageName(current, 'fr')}.` : input.lang === 'it' ? `Stato del tuo ordine: ${stageName(current, 'it')}.` : `Order status: ${stageName(current, 'en')}.`)

  return { mode: 'route', headline, detail, truckIndex: currentIdx, returning: current.kind === 'RETURNED', steps }
}

/**
 * Arma lo que muestra el seguimiento. Si en el admin hay etapas creadas, el recorrido sale de
 * ellas; si no (todavía no se crearon, o es un pedido con un estado anterior a las etapas),
 * se usa el recorrido de respaldo de siempre.
 */
export function buildTracking(input: Input): Tracking {
  if (input.stages && input.stages.length > 0) {
    const r = buildStageTracking(input, input.stages)
    if (r) return r
  }
  return buildLegacyTracking(input)
}
