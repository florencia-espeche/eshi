import Link from 'next/link'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { pick4 } from '@/i18n/pick'

export default async function CheckoutStatusPage({
params, searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ external_reference?: string; payment_id?: string; status?: string }>
}) {
  const { lang: _pLang } = await params
  const _sp = await searchParams
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const l    = (p: string) => `/${lang}${p}`
  const isSuccess = 'failure' === 'success'
  const isFailure = 'failure' === 'failure'

  if (isSuccess && _sp.external_reference && _sp.payment_id) {
    await safeQuery(() => prisma.order.updateMany({
      where: { id: _sp.external_reference, status: 'PENDING' },
      data:  { status: 'PAID', mpStatus: 'approved', mpPaymentId: _sp.payment_id },
    }), null)
  }

  return (
    <div className="overflow-x-hidden w-full min-h-screen bg-dior-cream flex items-center justify-center px-6 py-20">
      <div className="max-w-lg w-full text-center">
        <div className="flex justify-center mb-8">
          <div className={`w-20 h-20 rounded-full flex items-center justify-center shadow-sm ${isSuccess ? 'bg-white' : 'bg-red-50'}`}>
            {isSuccess
              ? <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" className="text-green-700"><path d="M20 6 9 17l-5-5"/></svg>
              : <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" className="text-red-500"><path d="M18 6 6 18M6 6l12 12"/></svg>
            }
          </div>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-light leading-[1.15] mb-5 break-words">
          {isSuccess ? (pick4(lang, 'Pedido Confirmado', 'Order Confirmed', 'Commande confirmée', 'Ordine confermato'))
           : isFailure ? (pick4(lang, 'Pago Fallido', 'Payment Failed', 'Échec du paiement', 'Pagamento non riuscito'))
           : (pick4(lang, 'Pago Pendiente', 'Payment Pending', 'Paiement en attente', 'Pagamento in sospeso'))}
        </h1>
        <p className="font-body text-sm text-dior-gray-500 leading-relaxed mb-10">
          {isSuccess
            ? (pick4(lang, 'Tu pedido fue recibido. Te enviaremos una confirmación por email.', 'Your order has been received. A confirmation email is on its way.', 'Votre commande a bien été reçue. Un e-mail de confirmation vous sera envoyé.', 'Il tuo ordine è stato ricevuto. Ti invieremo un\'email di conferma.'))
            : isFailure
            ? (pick4(lang, 'No pudimos procesar tu pago. Por favor, intentá con otro método.', 'We could not process your payment. Please try a different payment method.', 'Nous n\'avons pas pu traiter votre paiement. Veuillez essayer un autre mode de paiement.', 'Non siamo riusciti a elaborare il tuo pagamento. Prova con un altro metodo di pagamento.'))
            : (pick4(lang, 'Tu pago está siendo procesado. Te notificaremos cuando sea confirmado.', 'Your payment is being processed. We will notify you once confirmed.', 'Votre paiement est en cours de traitement. Nous vous préviendrons dès sa confirmation.', 'Il tuo pagamento è in elaborazione. Ti avviseremo non appena sarà confermato.'))}
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          {isSuccess && _sp.external_reference && (
            <Link href={l(`/account/orders/${_sp.external_reference}`)} className="btn-dior px-10 py-4 text-[11px]">
              {pick4(lang, 'Ver Pedido', 'View Order', 'Voir la commande', 'Vedi l\'ordine')}
            </Link>
          )}
          {!isSuccess && (
            <Link href={l('/checkout')} className="btn-dior px-10 py-4 text-[11px]">
              {pick4(lang, 'Reintentar', 'Try Again', 'Réessayer', 'Riprova')}
            </Link>
          )}
          <Link href={l('/')} className="btn-dior-outline px-10 py-4 text-[11px]">
            {pick4(lang, 'Volver al inicio', 'Return Home', 'Retour à l\'accueil', 'Torna alla home')}
          </Link>
        </div>
      </div>
    </div>
  )
}
