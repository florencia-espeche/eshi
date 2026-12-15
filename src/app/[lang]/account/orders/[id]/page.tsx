import { formatOrderNumber } from '@/lib/order-number'
import { orderItemImage } from '@/lib/order-item-image'
import { auth } from '@/auth'
import { redirect, notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import Image from 'next/image'
import { formatOrderPrice } from '@/lib/utils'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { countryName } from '@/lib/countries'
import { listStages } from '@/lib/delivery-stages-db'
import { stageLabelForOrder } from '@/lib/delivery-stages'
import { trackingAvailability } from '@/lib/order-tracking'
import { pick4 } from '@/i18n/pick'

export default async function OrderDetailPage({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const session = await auth()
  // Next.js 15: params is a Promise — destructure BOTH lang and id from the
  // awaited value. Reading params.id directly yields undefined.
  const { lang: _pLang, id: orderId } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const es   = lang === 'es'
  if (!session?.user?.id) redirect(`/${lang}/auth/login`)
  const l = (p: string) => `/${lang}${p}`

  // Prisma selects every scalar column of Order by default. If currency /
  // displayTotal / emailSentAt haven't been migrated yet (`npx prisma db push`),
  // that throws P2022 — safeQuery would swallow it and we'd render a bogus 404.
  // Retry with an explicit select of only the always-present columns.
  const orderInclude = {
    items: { include: { product: { include: { images: { orderBy: { position: 'asc' as const } } } }, variant: true } },
    address: true,
  }

  let order: any = null
  try {
    order = await prisma.order.findFirst({
      where: { id: orderId, userId: session.user.id },
      include: orderInclude,
    })
  } catch (e: any) {
    if (e?.code !== 'P2022') {
      console.error('[order detail] query failed:', e)
    } else {
      order = await prisma.order.findFirst({
        where: { id: orderId, userId: session.user.id },
        select: {
          id: true, userId: true, addressId: true, status: true,
          subtotal: true, shipping: true, total: true,
          mpPaymentId: true, mpStatus: true,
          createdAt: true, updatedAt: true,
          ...orderInclude,
        },
      }).catch(err => {
        console.error('[order detail] fallback query failed:', err)
        return null
      })
    }
  }
  if (!order) {
    console.warn(`[order detail] no order found for id=${orderId} user=${session.user.id}`)
    notFound()
  }

  // Determine display currency and rate
  const orderCurrency = (order as any).currency ?? 'USD'
  const displayTotal  = (order as any).displayTotal
  // Implied rate: if we have displayTotal and total, we can recover the exact rate used at purchase
  const impliedRate   = (orderCurrency === 'ARS' && displayTotal && order.total > 0)
    ? displayTotal / order.total
    : 1
  // Helper: format any USD amount using the order's original currency/rate
  const fmtOrder = (usd: number) => {
    if (orderCurrency === 'ARS') return 'ARS ' + Math.round(usd * impliedRate).toLocaleString('es-AR')
    return 'USD ' + usd.toFixed(2)
  }

  // Etapas del seguimiento (las crea el admin). Si no hay, se usan los nombres de siempre.
  const stages = await listStages()
  const track  = trackingAvailability(order.status, false, (order as any).deliveryStageId)

  const STATUS_ALL: Record<string, Record<string,string>> = {
    es: { PENDING:'Pendiente', PAID:'Confirmado', PROCESSING:'Procesando', SHIPPED:'Enviado', DELIVERED:'Entregado', CANCELLED:'Cancelado' },
    en: { PENDING:'Pending',   PAID:'Confirmed',  PROCESSING:'Processing', SHIPPED:'Shipped', DELIVERED:'Delivered', CANCELLED:'Cancelled' },
    fr: { PENDING:'En attente', PAID:'Confirmée', PROCESSING:'En traitement', SHIPPED:'Expédiée', DELIVERED:'Livrée', CANCELLED:'Annulée' },
    it: { PENDING:'In attesa', PAID:'Confermato', PROCESSING:'In elaborazione', SHIPPED:'Spedito', DELIVERED:'Consegnato', CANCELLED:'Annullato' },
  }
  const STATUS = STATUS_ALL[lang] ?? STATUS_ALL.en

  return (
    <div className="overflow-x-hidden w-full min-h-screen bg-[#f9f8f6]">
      <div className="max-w-screen-lg mx-auto px-6 md:px-10 py-16">
        <div className="flex items-center gap-3 mb-10">
          <Link href={l('/account/orders')} className="label-dior text-[9px] text-dior-gray-400 hover:text-dior-black">{pick4(lang, 'Pedidos', 'Orders', 'Commandes', 'Ordini')}</Link>
          <span className="text-dior-gray-300">›</span>
          <span className="label-dior text-[9px] text-dior-black">{formatOrderNumber(order.id)}</span>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-4">
            {order.items.map(item => {
              // Show the image for the color the buyer actually purchased
              const img = orderItemImage((item as any).image, item.product.images, item.variant?.color)
              return (
              <div key={item.id} className="bg-white border border-dior-gray-200 p-6 flex gap-5">
                <div className="relative w-20 shrink-0 bg-dior-cream" style={{aspectRatio:'3/4'}}>
                  {img && <Image src={img.url} alt={item.product.name} fill className="object-cover" sizes="80px"/>}
                </div>
                <div className="flex-1">
                  <p className="font-display text-base font-light mb-1">{item.product.name}</p>
                  {item.variant?.color && <p className="label-dior text-[9px] text-dior-gray-400">{pick4(lang, 'Color', 'Colour', 'Couleur', 'Colore')}: <span className="text-dior-black">{item.variant.color}</span></p>}
                  {item.variant?.size && item.variant.size !== 'ONE SIZE' && <p className="label-dior text-[9px] text-dior-gray-400">{pick4(lang, 'Talle', 'Size', 'Taille', 'Taglia')}: <span className="text-dior-black">{item.variant.size}</span></p>}
                  <div className="flex justify-between mt-3">
                    <p className="font-body text-xs text-dior-gray-400">{pick4(lang, 'Cant', 'Qty', 'Qté', 'Qtà')}: {item.quantity}</p>
                    <p className="font-body text-sm">{fmtOrder(item.price * item.quantity)}</p>
                  </div>
                </div>
              </div>
              )
            })}
          </div>
          <div className="space-y-4">
            <div className="bg-white border border-dior-gray-200 p-6">
              <h3 className="font-display text-lg font-light mb-4">{pick4(lang, 'Resumen', 'Summary', 'Récapitulatif', 'Riepilogo')}</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-dior-gray-500">{pick4(lang, 'Subtotal', 'Subtotal', 'Sous-total', 'Subtotale')}</span><span>{fmtOrder(order.subtotal)}</span></div>
                <div className="flex justify-between"><span className="text-dior-gray-500">{pick4(lang, 'Envío', 'Shipping', 'Livraison', 'Spedizione')}</span><span>{order.shipping === 0 ? (pick4(lang, 'Gratis', 'Free', 'Gratuite', 'Gratis')) : fmtOrder(order.shipping)}</span></div>
                <div className="flex justify-between font-medium pt-2 border-t border-dior-gray-200"><span>{pick4(lang, 'Total', 'Total', 'Total', 'Totale')}</span><span>{fmtOrder(order.total)}</span></div>
              </div>
            </div>
            <div className="bg-white border border-dior-gray-200 p-6">
              <h3 className="font-display text-lg font-light mb-3">{pick4(lang, 'Estado', 'Status', 'Statut', 'Stato')}</h3>
              <p className="font-body text-sm font-medium text-green-700">{stageLabelForOrder(order as any, stages, lang) ?? STATUS[order.status] ?? order.status}</p>
              {track === 'available' && (
                <Link href={l(`/account/orders/${order.id}/delivery`)} className="btn-dior-outline inline-block px-5 py-2.5 text-[10px] mt-3">
                  {pick4(lang, 'SEGUIR ENVÍO', 'TRACK DELIVERY', 'SUIVRE LA LIVRAISON', 'SEGUI LA SPEDIZIONE')}
                </Link>
              )}
              {track === 'waiting' && (
                <p className="font-body text-[11px] text-dior-gray-400 mt-2">
                  {pick4(lang, 'El seguimiento se habilita al confirmarse el pago.', 'Tracking is available once payment is confirmed.', 'Le suivi est disponible après confirmation du paiement.', 'Il tracciamento è disponibile dopo la conferma del pagamento.')}
                </p>
              )}
              <p className="font-body text-xs text-dior-gray-400 mt-1">
                {new Date(order.createdAt).toLocaleDateString(pick4(lang, 'es-AR', 'en-GB', 'fr-FR', 'it-IT'),{day:'numeric',month:'long',year:'numeric'})}
              </p>
            </div>
            {order.address && (
              <div className="bg-white border border-dior-gray-200 p-6">
                <h3 className="font-display text-lg font-light mb-3">{pick4(lang, 'Dirección de entrega', 'Delivery Address', 'Adresse de livraison', 'Indirizzo di consegna')}</h3>
                <p className="font-body text-sm text-dior-gray-600 leading-relaxed">
                  {order.address.firstName} {order.address.lastName}<br/>
                  {order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ''}<br/>
                  {order.address.city}, {order.address.postalCode}<br/>
                  {countryName(order.address.country, lang)}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
