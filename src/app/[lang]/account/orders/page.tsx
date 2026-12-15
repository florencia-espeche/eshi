import { auth } from '@/auth'
import { orderItemImage } from '@/lib/order-item-image'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import Image from 'next/image'
import { formatOrderPrice } from '@/lib/utils'
import { getDbDictionary } from '@/lib/site-content'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { verifyPendingMpOrders } from '@/lib/verify-mp-orders'
import { trackingAvailability } from '@/lib/order-tracking'
import { formatOrderNumber } from '@/lib/order-number'
import { listStages } from '@/lib/delivery-stages-db'
import { stageLabelForOrder } from '@/lib/delivery-stages'
import { pick4 } from '@/i18n/pick'

export default async function OrdersPage({ params }: { params: Promise<{ lang: string }> }) {
  const session = await auth()
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  if (!session?.user?.id) redirect(`/${lang}/auth/login`)
  const dict = await getDbDictionary(lang as any)
  const l = (p: string) => `/${lang}${p}`

  const ordersInclude = {
    items: {
      include: {
        // variant carries the color the buyer actually purchased;
        // pull all images so we can pick the one matching that color
        variant: { select: { color: true, size: true } },
        product: { include: { images: { orderBy: { position: 'asc' as const } } } },
      },
    },
  }

  // Same P2022 guard as the detail page: if currency / displayTotal /
  // emailSentAt aren't migrated yet, the default full-column select throws
  // and the buyer would see an empty order history instead of their orders.
  let orders: any[] = []
  try {
    orders = await prisma.order.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      include: ordersInclude,
    })
  } catch (e: any) {
    if (e?.code !== 'P2022') {
      console.error('[orders] query failed:', e)
    } else {
      orders = await prisma.order.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, status: true, subtotal: true, shipping: true, total: true,
          mpPaymentId: true, mpStatus: true, createdAt: true,
          ...ordersInclude,
        },
      }).catch(err => {
        console.error('[orders] fallback query failed:', err)
        return []
      })
    }
  }

  // Reconcile PENDING orders with MercadoPago (time-boxed, runs in parallel)
  await verifyPendingMpOrders(orders as any)

  // Un pedido cancelado solo tiene seguimiento si llegó a salir de la tienda
  // (así se distingue de un pago abandonado, que nunca se envió).
  const shippedCancelled = new Set<string>()
  const cancelledIds = orders.filter(o => o.status === 'CANCELLED').map(o => o.id)
  if (cancelledIds.length > 0) {
    try {
      const rows = await prisma.orderStatusEvent.findMany({
        where:  { orderId: { in: cancelledIds }, status: { in: ['SHIPPED', 'PROCESSING', 'DELIVERED'] } },
        select: { orderId: true },
      })
      rows.forEach((r: { orderId: string }) => shippedCancelled.add(r.orderId))
    } catch (e) {
      console.error('[orders] no se pudo leer el historial de los pedidos cancelados:', e)
    }
  }

  // Etapas del seguimiento (las crea el admin). Si no hay, se usan los nombres de siempre.
  const stages = await listStages()

  const STATUS_LABEL_ALL: Record<string, Record<string, string>> = {
    es: { PENDING:'Pendiente', PAID:'Confirmado', PROCESSING:'En distribución', SHIPPED:'Enviado', DELIVERED:'Entregado', CANCELLED:'Cancelado', REFUNDED:'Devolución' },
    en: { PENDING:'Pending',   PAID:'Confirmed',  PROCESSING:'Out for delivery', SHIPPED:'Shipped', DELIVERED:'Delivered', CANCELLED:'Cancelled', REFUNDED:'Returned' },
    fr: { PENDING:'En attente', PAID:'Confirmée', PROCESSING:'En cours de livraison', SHIPPED:'Expédiée', DELIVERED:'Livrée', CANCELLED:'Annulée', REFUNDED:'Retournée' },
    it: { PENDING:'In attesa', PAID:'Confermato', PROCESSING:'In consegna', SHIPPED:'Spedito', DELIVERED:'Consegnato', CANCELLED:'Annullato', REFUNDED:'Reso' },
  }
  const STATUS_LABEL: Record<string, string> = STATUS_LABEL_ALL[lang] ?? STATUS_LABEL_ALL.en

  const STATUS_COLOR: Record<string, string> = {
    PENDING:'text-amber-600', PAID:'text-green-700', PROCESSING:'text-blue-600',
    SHIPPED:'text-blue-800',  DELIVERED:'text-green-800', CANCELLED:'text-red-500',
    REFUNDED:'text-amber-600',
  }

  return (
    <div className="overflow-x-hidden w-full min-h-screen bg-[#f9f8f6]">
      <div className="max-w-screen-lg mx-auto px-6 md:px-10 py-16 md:py-24">
        <div className="flex items-center gap-4 mb-12">
          <Link href={l('/account')} className="label-dior text-[9px] text-dior-gray-400 hover:text-dior-black transition-colors">
            {dict.account.myOrders}
          </Link>
          <span className="text-dior-gray-300">›</span>
          <span className="label-dior text-[9px] text-dior-black">{pick4(lang, 'Pedidos', 'Orders', 'Commandes', 'Ordini')}</span>
        </div>
        <h1 className="font-display text-4xl font-light mb-10">{dict.account.myOrders}</h1>
        {orders.length === 0 ? (
          <div className="text-center py-24 bg-white border border-dior-gray-200">
            <p className="font-display text-2xl font-light text-dior-gray-400 mb-4">{dict.account.noOrders}</p>
            <p className="font-body text-sm text-dior-gray-400 mb-8">{dict.account.noOrdersDesc}</p>
            <Link href={l('/collections')} className="btn-dior px-10 py-3 text-[11px]">{dict.account.discoverCollections}</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map(order => {
              const track = trackingAvailability(order.status, shippedCancelled.has(order.id), (order as any).deliveryStageId)
              return (
              <div key={order.id}
                className="bg-white border border-dior-gray-200 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
                {/* El detalle del pedido se abre desde las fotos. Antes era toda la tarjeta,
                    y eso le quitaba lugar al enlace "Seguir envío": un toque apenas corrido
                    abría el detalle en vez del seguimiento. */}
                <Link href={l(`/account/orders/${order.id}`)}
                  aria-label={(pick4(lang, 'Ver detalle del pedido ', 'View order details ', 'Voir le détail de la commande ', 'Vedi il dettaglio dell\'ordine ')) + formatOrderNumber(order.id)}
                  title={pick4(lang, 'Ver detalle del pedido', 'View order details', 'Voir le détail de la commande', 'Vedi il dettaglio dell\'ordine')}
                  className="flex gap-2 shrink-0 hover:opacity-75 transition-opacity">
                  {order.items.slice(0, 3).map(item => {
                    // Show the image for the color the buyer actually purchased;
                    // fall back to the first image if that color has none.
                    const img = orderItemImage((item as any).image, item.product.images, (item as any).variant?.color)
                    return (
                    <div key={item.id} className="relative w-12 h-14 sm:w-14 sm:h-16 bg-dior-cream overflow-hidden">
                      {img
                        ? <Image src={img.url} alt={item.product.name} fill className="object-cover" sizes="56px"/>
                        : <div className="w-full h-full bg-dior-gray-100"/>}
                    </div>
                    )
                  })}
                </Link>
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <p className="label-dior text-[9px] text-dior-gray-400 truncate">{formatOrderNumber(order.id)}</p>
                      <span className={`label-dior text-[9px] shrink-0 ${STATUS_COLOR[order.status] ?? ''}`}>{stageLabelForOrder(order as any, stages, lang) ?? STATUS_LABEL[order.status] ?? order.status}</span>
                    </div>
                    <p className="font-body text-sm shrink-0 font-medium">{formatOrderPrice(order.total, (order as any).currency ?? 'USD', (order as any).displayTotal)}</p>
                  </div>
                  <p className="font-body text-xs text-dior-gray-500">{order.items.length} {pick4(lang, 'artículos', 'items', 'articles', 'articoli')}</p>
                  <p className="font-body text-[11px] text-dior-gray-400">
                    {new Date(order.createdAt).toLocaleDateString(pick4(lang, 'es-AR', 'en-GB', 'fr-FR', 'it-IT'), { day:'numeric', month:'short', year:'numeric' })}
                  </p>
                  {track === 'available' && (
                    <Link href={l(`/account/orders/${order.id}/delivery`)}
                      className="self-start py-2 -mb-2 inline-flex items-center gap-2 label-dior text-[9px] text-dior-black underline underline-offset-4 hover:text-dior-gray-500 transition-colors">
                      <TruckIcon/>
                      {pick4(lang, 'Seguir envío', 'Track delivery', 'Suivre la livraison', 'Segui la spedizione')}
                    </Link>
                  )}
                  {track === 'waiting' && (
                    <span aria-disabled="true"
                      className="self-start mt-2 inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 text-dior-gray-300 cursor-not-allowed">
                      <TruckIcon/>
                      <span className="label-dior text-[9px]">{pick4(lang, 'Seguir envío', 'Track delivery', 'Suivre la livraison', 'Segui la spedizione')}</span>
                      <span className="font-body text-[10px] text-dior-gray-400">
                        {pick4(lang, '· se habilita al confirmarse el pago', '· available once payment is confirmed', '· disponible après confirmation du paiement', '· disponibile dopo la conferma del pagamento')}
                      </span>
                    </span>
                  )}
                </div>
              </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function TruckIcon() {
  return (
    <svg width="18" height="12" viewBox="0 0 44 28" fill="none" stroke="currentColor" strokeWidth="2.6"
         strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <rect x="1.5" y="3.5" width="25" height="16" rx="1.2" />
      <path d="M26.5 8.5h7.4l5.1 5.6v5.4H26.5z" />
      <circle cx="10" cy="21.5" r="3.3" fill="#fff" />
      <circle cx="32.5" cy="21.5" r="3.3" fill="#fff" />
    </svg>
  )
}
