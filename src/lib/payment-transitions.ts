// Reglas para que un aviso de pago (el webhook de Mercado Pago) cambie el estado de un pedido
// sin pisar el avance que el pedido ya tuvo. Son funciones puras, sin base de datos.

/**
 * Estado al que pasa el pedido según lo que informa Mercado Pago, o null si no cambia.
 *  - approved: pasa a Pagado si estaba Pendiente. Si estaba Cancelado SIN etapa de envío es un pago
 *    que se reintentó y se aprobó, así que también pasa a Pagado.
 *  - rejected / cancelled: pasa a Cancelado solo si estaba Pendiente.
 *  - cualquier otro aviso (pending, in_process, in_mediation, refunded, charged_back...) NO cambia
 *    el estado: "en revisión" no es una cancelación, y una devolución la gestiona el admin
 *    desde la etapa Devolución.
 * Un pedido que ya avanzó (Enviado, Entregado, Devolución...) no se toca nunca.
 */
export function nextStatusFromMp(
  current: { status: string; hasStage: boolean },
  mpStatus: string | null | undefined,
): 'PAID' | 'CANCELLED' | null {
  if (mpStatus === 'approved') {
    if (current.status === 'PENDING') return 'PAID'
    if (current.status === 'CANCELLED' && !current.hasStage) return 'PAID'
    return null
  }
  if (mpStatus === 'rejected' || mpStatus === 'cancelled') {
    return current.status === 'PENDING' ? 'CANCELLED' : null
  }
  return null
}

/**
 * Si hay que guardar el estado del pago que informa Mercado Pago. Un aviso tardío (por ejemplo
 * "pending" que llega después de "approved") no tiene que borrar que el pago ya fue aprobado;
 * solo lo reemplaza una devolución o un contracargo.
 */
export function shouldStoreMpStatus(currentMp: string | null | undefined, newMp: string | null | undefined): boolean {
  if (!newMp) return false
  if (currentMp === 'approved') return newMp === 'approved' || newMp === 'refunded' || newMp === 'charged_back'
  return true
}
