import Link from 'next/link'
import { OrderTracker } from '@/components/account/OrderTracker'
import type { Tracking } from '@/lib/order-tracking'
import { formatOrderNumber } from '@/lib/order-number'
import { pick4 } from '@/i18n/pick'

// Diseño de la página de seguimiento. La página (page.tsx) solo carga los datos
// del pedido y se los pasa; así el diseño se puede probar por separado.
//
// Ojo con los títulos: el tailwind.config.js de este sitio define text-2xl, 3xl y
// 4xl con una altura de línea MENOR que el tamaño de la letra, así que todo título
// que ocupe dos líneas se pisa a menos que lleve un leading-* explícito.
export function DeliveryView({ lang, myOrdersLabel, order, tracking }: {
  lang: string
  myOrdersLabel: string
  order: { id: string; createdAt: Date | string; itemsCount: number }
  tracking: Tracking
}) {
  const es = lang === 'es'
  const l  = (p: string) => `/${lang}${p}`
  const orderDate = new Date(order.createdAt).toLocaleDateString(pick4(lang, 'es-AR', 'en-GB', 'fr-FR', 'it-IT'), {
    day: 'numeric', month: 'short', year: 'numeric',
  })

  return (
    <div className="overflow-x-hidden w-full min-h-screen bg-[#f9f8f6]">
      <div className="max-w-screen-lg mx-auto px-4 sm:px-6 md:px-10 py-16 md:py-24">
        <div className="flex flex-wrap items-center gap-4 mb-12">
          <Link href={l('/account')} className="label-dior text-[9px] text-dior-gray-400 hover:text-dior-black transition-colors">
            {myOrdersLabel}
          </Link>
          <span className="text-dior-gray-300">›</span>
          <Link href={l('/account/orders')} className="label-dior text-[9px] text-dior-gray-400 hover:text-dior-black transition-colors">
            {pick4(lang, 'Pedidos', 'Orders', 'Commandes', 'Ordini')}
          </Link>
          <span className="text-dior-gray-300">›</span>
          <span className="label-dior text-[9px] text-dior-black">{pick4(lang, 'Seguimiento', 'Tracking', 'Suivi', 'Tracciamento')}</span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-light leading-[1.15] mb-3">
          {pick4(lang, 'Seguimiento del envío', 'Delivery tracking', 'Suivi de la livraison', 'Tracciamento della spedizione')}
        </h1>
        <p className="font-body text-xs text-dior-gray-500 leading-relaxed mb-10">
          {formatOrderNumber(order.id)} · {orderDate} · {order.itemsCount} {pick4(lang, 'artículos', 'items', 'articles', 'articoli')}
        </p>

        <div className="bg-white border border-dior-gray-200 px-2 sm:px-10 pt-10 pb-12">
          {tracking.mode !== 'route' ? (
            <div className="text-center py-8">
              <p className="font-display text-2xl font-light leading-[1.25]">{tracking.headline}</p>
              {tracking.detail && (
                <p className="font-body text-sm text-dior-gray-500 leading-relaxed mt-2">{tracking.detail}</p>
              )}
            </div>
          ) : (
            <>
              <OrderTracker tracking={tracking} lang={lang} />
              <div className="text-center mt-14 px-2">
                <p className="font-display text-2xl font-light leading-[1.25]">{tracking.headline}</p>
                {tracking.detail && (
                  <p className="font-body text-sm text-dior-gray-500 leading-relaxed mt-2">{tracking.detail}</p>
                )}
                <p className="font-body text-[11px] text-dior-gray-400 leading-relaxed mt-5">
                  {pick4(lang, 'Tocá o pasá el cursor sobre cada etapa para ver el detalle y la fecha.', 'Tap or hover over each stage to see the details and date.', 'Touchez ou survolez chaque étape pour voir le détail et la date.', 'Tocca o passa il cursore su ogni fase per vedere i dettagli e la data.')}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-3 mt-8">
          <Link href={l(`/account/orders/${order.id}`)} className="btn-dior px-8 py-3 text-[11px]">
            {pick4(lang, 'Ver detalle del pedido', 'View order details', 'Voir le détail de la commande', 'Vedi il dettaglio dell\'ordine')}
          </Link>
          <Link href={l('/account/orders')} className="btn-dior-outline px-8 py-3 text-[11px]">
            {pick4(lang, 'Volver a mis pedidos', 'Back to my orders', 'Retour à mes commandes', 'Torna ai miei ordini')}
          </Link>
        </div>
      </div>
    </div>
  )
}
