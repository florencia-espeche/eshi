import { auth } from '@/auth'
import { redirect, notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getDbDictionary } from '@/lib/site-content'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { getStatusEvents } from '@/lib/order-events'
import { listStages, getOrderStageEvents } from '@/lib/delivery-stages-db'
import { buildTracking } from '@/lib/order-tracking'
import { DeliveryView } from '@/components/account/DeliveryView'

export const dynamic = 'force-dynamic'

export default async function OrderDeliveryPage({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const session = await auth()
  // Next.js 15: params es una Promise.
  const { lang: _pLang, id: orderId } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const es   = lang === 'es'
  if (!session?.user?.id) redirect(`/${lang}/auth/login`)
  const dict = await getDbDictionary(lang as any)

  // Solo columnas que siempre existen, y solo pedidos del usuario que mira.
  const order = await prisma.order.findFirst({
    where:  { id: orderId, userId: session.user.id },
    select: { id: true, status: true, createdAt: true, updatedAt: true, items: { select: { id: true } } },
  }).catch((e: unknown) => {
    console.error('[order delivery] query failed:', e)
    return null
  })
  if (!order) notFound()

  // La etapa elegida vive en una columna nueva: se lee aparte, así que si todavía falta correr
  // `prisma db push` la página sigue funcionando con el recorrido de siempre en vez de dar 404.
  const stageRow = await prisma.order.findUnique({
    where: { id: order.id }, select: { deliveryStageId: true },
  }).catch(() => null)

  const [events, stages, stageEvents] = await Promise.all([
    getStatusEvents(order.id),
    listStages(),
    getOrderStageEvents(order.id),
  ])
  const tracking = buildTracking({
    status:    order.status,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    events,
    stages,
    currentStageId: stageRow?.deliveryStageId ?? null,
    stageEvents,
    lang: es ? 'es' : 'en',
  })

  return (
    <DeliveryView
      lang={lang}
      myOrdersLabel={dict.account.myOrders}
      order={{ id: order.id, createdAt: order.createdAt, itemsCount: order.items.length }}
      tracking={tracking}
    />
  )
}
