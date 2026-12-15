import { prisma } from '@/lib/prisma'

// Historial de cambios de estado de un pedido. Sirve para mostrar, en el
// seguimiento de envío, la fecha y hora en que el pedido llegó a cada etapa.
//
// Ninguna de las dos funciones puede romper el flujo principal: si la tabla
// todavía no existe en la base (falta correr `prisma db push`), se anota el
// error en el log y todo sigue funcionando como antes.

export async function recordStatusEvent(orderId: string, status: string): Promise<void> {
  try {
    // Si el admin vuelve a elegir el mismo estado, no se duplica el registro.
    const last = await prisma.orderStatusEvent.findFirst({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
      select: { status: true },
    })
    if (last?.status === status) return
    await prisma.orderStatusEvent.create({ data: { orderId, status: status as any } })
  } catch (e) {
    console.error('[order-events] no se pudo registrar el cambio de estado', orderId, status, e)
  }
}

export async function getStatusEvents(orderId: string): Promise<{ status: string; createdAt: Date }[]> {
  try {
    return await prisma.orderStatusEvent.findMany({
      where: { orderId },
      orderBy: { createdAt: 'asc' },
      select: { status: true, createdAt: true },
    })
  } catch (e) {
    console.error('[order-events] no se pudo leer el historial del pedido', orderId, e)
    return []
  }
}
