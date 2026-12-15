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
  // Francés e italiano (opcionales): si faltan, se usa la traducción estándar o el inglés.
  nameFr?: string
  nameIt?: string
  descriptionFr?: string
  descriptionIt?: string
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

// Textos estándar (clave: inglés) en francés e italiano. Se usan para las etapas sugeridas y para los
// mensajes del seguimiento; también cuando una etapa tiene el nombre en inglés estándar pero no se cargó el francés o el italiano.
export const STANDARD_FR_IT: Record<string, [string, string]> = {
  'Tracking is available once the payment is confirmed.': ['Le suivi est disponible après confirmation du paiement.', 'Il tracciamento è disponibile dopo la conferma del pagamento.'],
  'As soon as your purchase is confirmed you will be able to follow your delivery here.': ['Dès que votre achat sera confirmé, vous pourrez suivre votre livraison ici.', 'Non appena il tuo acquisto sarà confermato, potrai seguire qui la tua spedizione.'],
  'This order was cancelled before it was shipped.': ['Cette commande a été annulée avant son expédition.', 'Questo ordine è stato annullato prima della spedizione.'],
  'Delivery cancelled': ['Livraison annulée', 'Consegna annullata'],
  'Delivered': ['Livrée', 'Consegnato'],
  'The delivery was cancelled.': ['La livraison a été annulée.', 'La consegna è stata annullata.'],
  'Delivered and confirmed.': ['Livrée et confirmée.', 'Consegnato e confermato.'],
  'Delivery of the order to the buyer.': ["Remise de la commande à l'acheteur.", "Consegna dell'ordine all'acquirente."],
  'In the store': ['En boutique', 'In negozio'],
  'Your purchase is confirmed and your order is being prepared.': ['Votre achat est confirmé et votre commande est en cours de préparation.', 'Il tuo acquisto è confermato e il tuo ordine è in preparazione.'],
  'Shipped': ['Expédiée', 'Spedito'],
  'Your order has left our store.': ['Votre commande a quitté notre boutique.', 'Il tuo ordine è partito dal nostro negozio.'],
  'Out for delivery': ['En cours de livraison', 'In consegna'],
  'Your order is on its way to you.': ['Votre commande est en route vers vous.', 'Il tuo ordine è in viaggio verso di te.'],
  'Return': ['Retour', 'Reso'],
  'The order was returned.': ['La commande a été retournée.', "L'ordine è stato restituito."],
  'Only if a return is requested.': ['Uniquement si un retour est demandé.', 'Solo se viene richiesto un reso.'],
  'Your purchase is confirmed. We are preparing your order.': ['Votre achat est confirmé. Nous préparons votre commande.', 'Il tuo acquisto è confermato. Stiamo preparando il tuo ordine.'],
  'Your order has been shipped.': ['Votre commande a été expédiée.', 'Il tuo ordine è stato spedito.'],
  'Your order is out for delivery.': ['Votre commande est en cours de livraison.', 'Il tuo ordine è in consegna.'],
  'Your order was delivered.': ['Votre commande a été livrée.', 'Il tuo ordine è stato consegnato.'],
  'If you have questions, contact us and we will look into it.': ['Si vous avez des questions, contactez-nous et nous verrons cela ensemble.', 'Se hai domande, contattaci e lo verificheremo insieme.'],
  'Your order was returned.': ['Votre commande a été retournée.', "Il tuo ordine è stato restituito."],
  'Order status updated.': ['Statut de la commande mis à jour.', "Stato dell'ordine aggiornato."],
}

/** Texto estándar en el idioma pedido (francés o italiano); si no hay, el inglés tal cual. */
export function trFrIt(en: string, lang: string): string {
  const pair = STANDARD_FR_IT[en.trim()]
  if (!pair) return en
  return lang === 'fr' ? pair[0] : lang === 'it' ? pair[1] : en
}

export function stageName(
  s: Pick<StageLike, 'nameEs' | 'nameEn'> & Partial<Pick<StageLike, 'nameFr' | 'nameIt'>>, lang: string,
): string {
  if (lang === 'es') return s.nameEs
  if (lang === 'fr' || lang === 'it') {
    const own = (lang === 'fr' ? s.nameFr : s.nameIt)?.trim()
    if (own) return own
    const en = s.nameEn.trim()
    return en ? trFrIt(en, lang) : s.nameEs
  }
  return s.nameEn.trim() || s.nameEs
}

export function stageDescription(
  s: Pick<StageLike, 'descriptionEs' | 'descriptionEn'> & Partial<Pick<StageLike, 'descriptionFr' | 'descriptionIt'>>, lang: string,
): string {
  if (lang === 'es') return s.descriptionEs
  if (lang === 'fr' || lang === 'it') {
    const own = (lang === 'fr' ? s.descriptionFr : s.descriptionIt)?.trim()
    if (own) return own
    const en = s.descriptionEn.trim()
    return en ? trFrIt(en, lang) : s.descriptionEs
  }
  return s.descriptionEn.trim() || s.descriptionEs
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
  nameEs?: unknown; nameEn?: unknown; descriptionEs?: unknown; descriptionEn?: unknown
  nameFr?: unknown; nameIt?: unknown; descriptionFr?: unknown; descriptionIt?: unknown; kind?: unknown
}
export interface StageClean {
  nameEs: string; nameEn: string; descriptionEs: string; descriptionEn: string
  nameFr: string; nameIt: string; descriptionFr: string; descriptionIt: string; kind: StageKind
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
    nameFr: str(input.nameFr),
    nameIt: str(input.nameIt),
    descriptionFr: str(input.descriptionFr),
    descriptionIt: str(input.descriptionIt),
    kind: (input.kind ?? 'NORMAL') as StageKind,
  }
  if (!value.nameEs) return { ok: false, error: 'El nombre en español es obligatorio.' }
  if ([value.nameEs, value.nameEn, value.nameFr, value.nameIt].some(n => n.length > 60)) return { ok: false, error: 'Los nombres pueden tener hasta 60 caracteres.' }
  if ([value.descriptionEs, value.descriptionEn, value.descriptionFr, value.descriptionIt].some(d => d.length > 160)) return { ok: false, error: 'Las descripciones pueden tener hasta 160 caracteres.' }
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
export const SUGGESTED_STAGES: {
  nameEs: string; nameEn: string; descriptionEs: string; descriptionEn: string
  nameFr: string; nameIt: string; descriptionFr: string; descriptionIt: string; kind: StageKind
}[] = [
  { nameEs: 'En la tienda',      nameEn: 'In the store',       kind: 'NORMAL',
    nameFr: 'En boutique', nameIt: 'In negozio',
    descriptionEs: 'Tu compra está confirmada y tu pedido se está preparando.', descriptionEn: 'Your purchase is confirmed and your order is being prepared.',
    descriptionFr: 'Votre achat est confirmé et votre commande est en cours de préparation.', descriptionIt: 'Il tuo acquisto è confermato e il tuo ordine è in preparazione.' },
  { nameEs: 'Enviado',           nameEn: 'Shipped',            kind: 'NORMAL',
    nameFr: 'Expédiée', nameIt: 'Spedito',
    descriptionEs: 'Tu pedido salió de nuestra tienda.',                         descriptionEn: 'Your order has left our store.',
    descriptionFr: 'Votre commande a quitté notre boutique.', descriptionIt: 'Il tuo ordine è partito dal nostro negozio.' },
  { nameEs: 'En distribución',   nameEn: 'Out for delivery',   kind: 'NORMAL',
    nameFr: 'En cours de livraison', nameIt: 'In consegna',
    descriptionEs: 'Tu pedido está en camino a tu domicilio.',                   descriptionEn: 'Your order is on its way to you.',
    descriptionFr: 'Votre commande est en route vers vous.', descriptionIt: 'Il tuo ordine è in viaggio verso di te.' },
  { nameEs: 'Entregado',         nameEn: 'Delivered',          kind: 'DELIVERED',
    nameFr: 'Livrée', nameIt: 'Consegnato',
    descriptionEs: 'Entregado y confirmado.',                                    descriptionEn: 'Delivered and confirmed.',
    descriptionFr: 'Livrée et confirmée.', descriptionIt: 'Consegnato e confermato.' },
  { nameEs: 'Entrega cancelada', nameEn: 'Delivery cancelled', kind: 'CANCELLED',
    nameFr: 'Livraison annulée', nameIt: 'Consegna annullata',
    descriptionEs: 'La entrega fue cancelada.',                                  descriptionEn: 'The delivery was cancelled.',
    descriptionFr: 'La livraison a été annulée.', descriptionIt: 'La consegna è stata annullata.' },
  { nameEs: 'Devolución',        nameEn: 'Return',             kind: 'RETURNED',
    nameFr: 'Retour', nameIt: 'Reso',
    descriptionEs: 'El pedido fue devuelto.',                                    descriptionEn: 'The order was returned.',
    descriptionFr: 'La commande a été retournée.', descriptionIt: "L'ordine è stato restituito." },
]
