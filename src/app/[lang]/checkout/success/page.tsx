import Link from 'next/link'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { sendOrderConfirmation } from '@/lib/order-email'
import { getPayment } from '@/lib/mercadopago'
import { applyApprovedPayment } from '@/lib/order-payment'
import { PaymentStatusWatcher } from '@/components/checkout/PaymentStatusWatcher'
import { pick4 } from '@/i18n/pick'

async function confirmStripeOrder(sessionId: string, orderId: string) {
  try {
    const key = process.env.STRIPE_SECRET_KEY
    if (!key) return false
    const Stripe = (await import('stripe')).default
    const stripe  = new Stripe(key, { apiVersion: '2026-05-27.dahlia' as never })
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    // La sesión pagada tiene que ser de este pedido: sin esto, el pago de un pedido podría usarse
    // para confirmar otro.
    if (session.payment_status === 'paid' && session.metadata?.orderId === orderId) {
      await applyApprovedPayment(orderId, {
        paymentId: typeof session.payment_intent === 'string' ? session.payment_intent : session.id,
        provider:  'stripe',
      })
      return true
    }
    return false
  } catch (e) { console.error('[Stripe confirm]', e); return false }
}

async function confirmMpPayment(orderId: string, paymentId: string) {
  try {
    const payment = await Promise.race([
      getPayment(paymentId),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Mercado Pago tardó demasiado')), 4000)),
    ])
    if (payment.status === 'approved' && String(payment.external_reference) === orderId) {
      await applyApprovedPayment(orderId, { paymentId: String(payment.id ?? paymentId), provider: 'mercadopago' })
    }
  } catch (e) { console.error('[success] no se pudo comprobar el pago en Mercado Pago:', e) }
}

export default async function CheckoutSuccessPage({
params, searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { lang: _pLang } = await params
  const _sp = await searchParams
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const l    = (p: string) => `/${lang}${p}`
  const es   = lang === 'es'

  // We append external_reference to the MercadoPago back_url ourselves and MP
  // appends its own on the way back, so the param arrives twice and Next.js
  // hands us an array. Taking it raw produced links like
  // /account/orders/abc123,abc123 — a guaranteed 404.
  const one = (v: string | string[] | undefined): string | undefined =>
    Array.isArray(v) ? v[0] : v

  const orderId   = one(_sp.external_reference) ?? one(_sp.order)
  const sessionId = one(_sp.session_id)
  const mpPayId   = one(_sp.payment_id)
  const mpStatus  = one(_sp.status)

  console.log('[checkout success] params:', JSON.stringify(_sp), '→ orderId:', orderId)

  // ── MercadoPago: se comprueba el pago con Mercado Pago ─────────────────
  // NUNCA se confía en lo que dice la dirección (status=approved, payment_id): cualquiera puede
  // escribirla a mano. El pedido solo pasa a Pagado si Mercado Pago confirma que ese pago está
  // aprobado y que es de ESTE pedido.
  if (orderId && mpPayId) {
    await confirmMpPayment(orderId, mpPayId)
  }

  // Sin payment_id (la app de Mercado Pago a veces no lo manda al volver): se buscan los pagos
  // de este pedido en Mercado Pago.
  if (orderId && !mpPayId && !sessionId) {
    try {
      const token = process.env.MERCADOPAGO_ACCESS_TOKEN
      if (token) {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), 4000)
        const res = await fetch(
          `https://api.mercadopago.com/v1/payments/search?external_reference=${encodeURIComponent(orderId)}&sort=date_created&criteria=desc`,
          { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store', signal: controller.signal },
        ).finally(() => clearTimeout(timer))
        if (res.ok) {
          const data = await res.json()
          const payment = data.results?.[0]
          if (payment?.status === 'approved') {
            await applyApprovedPayment(orderId, { paymentId: String(payment.id), provider: 'mercadopago' })
          }
        }
      }
    } catch (e) { console.error('[success] MP API query failed:', e) }
  }

  // ── Stripe: verify and mark PAID ───────────────────────────────────────
  if (sessionId && orderId) {
    await confirmStripeOrder(sessionId, orderId)
  }

  // ── Read confirmed order for email + display ───────────────────────────
  const order = orderId
    ? await safeQuery(() => prisma.order.findUnique({
        where:   { id: orderId },
        include: {
          user:    { select: { email: true, name: true } },
          items:   { include: { product: { select: { name: true } } } },
        },
      }), null)
    : null

  // Lo que se le muestra al comprador sale de lo que dice la base de datos, no de la dirección:
  //   paid     el pedido está pagado (o ya avanzó: enviado, entregado...)
  //   pending  todavía no hay confirmación del pago
  //   failed   el pago no se completó (cancelado sin haber salido nunca de la tienda)
  //   refund   el pago SÍ se aprobó, pero el pedido ya se había cancelado por vencimiento y ya no hay stock:
  //            se le va a reembolsar (el admin recibió el aviso)
  //   unknown  la dirección no trae un pedido que se pueda verificar
  type View = 'paid' | 'pending' | 'failed' | 'refund' | 'unknown'
  const view: View =
    !order ? 'unknown'
    : order.status === 'PENDING' ? 'pending'
    : order.status === 'CANCELLED' && !(order as any).deliveryStageId
      ? ((order as any).mpStatus === 'approved' ? 'refund' : 'failed')
    : 'paid'

  // ── Send confirmation email (only once per order) ───────────────────────
  if (order?.status === 'PAID' && order.user?.email && !(order as any).emailSentAt) {
    // Atomically claim the "send email" job: only one caller wins this update.
    // If the emailSentAt column doesn't exist yet (pending `npx prisma db push`),
    // updateMany throws — in that case we still send once, best-effort,
    // rather than silently dropping the confirmation email forever.
    let shouldSend = false
    try {
      const claimed = await prisma.order.updateMany({
        where: { id: order.id, emailSentAt: null },
        data:  { emailSentAt: new Date() },
      })
      shouldSend = claimed.count > 0
    } catch (e: any) {
      if (e?.code === 'P2022') {
        console.warn('[Order email] emailSentAt column missing — sending without dedup guard. Run `npx prisma db push`.')
        shouldSend = true
      } else {
        console.error('[Order email] claim failed:', e)
      }
    }

    if (shouldSend) {
      // Recover the exact USD→ARS rate locked when the order was placed.
      // Falls back to 1 (no conversion) if displayTotal isn't available.
      const storedDisplayTotal = (order as any).displayTotal
      const lockedArsRate = (storedDisplayTotal && order.total > 0)
        ? storedDisplayTotal / order.total
        : undefined

      // Currency comes from the order itself (set by the gateway the buyer
      // chose), not from the UI language — a Spanish-speaking buyer may have
      // paid with Stripe in USD and vice versa.
      const orderCurrency = (order as any).currency === 'ARS' ? 'ARS' : 'USD'

      sendOrderConfirmation({
        orderId:    order.id,
        buyerEmail: order.user?.email ?? '',
        buyerName:  order.user?.name  ?? undefined,
        lang,
        currency:   orderCurrency,
        arsRate:    lockedArsRate,
        subtotal:   order.subtotal,
        shipping:   order.shipping,
        total:      order.total,
        items: order.items.map(i => ({
          name:     i.product?.name ?? 'Product',
          quantity: i.quantity,
          price:    i.price,
        })),
      }).catch(e => console.error('[Order email]', e))
    }
  }

  return (
    <div className="overflow-x-hidden w-full min-h-screen bg-dior-cream flex items-center justify-center px-6 py-20">
      <div className="max-w-lg w-full text-center">

        {view === 'paid' && (
          <>
            {/* Icon */}
            <div className="flex justify-center mb-8">
              <div className="w-20 h-20 rounded-full bg-white shadow-sm flex items-center justify-center">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" className="text-green-700">
                  <path d="M20 6 9 17l-5-5"/>
                </svg>
              </div>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-light leading-[1.15] mb-5 break-words">
              {pick4(lang, 'Pedido Confirmado', 'Order Confirmed', 'Commande confirmée', 'Ordine confermato')}
            </h1>

            <p className="font-body text-sm text-dior-gray-500 leading-relaxed mb-3">
              {pick4(lang, 'Tu pago fue procesado exitosamente. Recibirás un email de confirmación en breve.', 'Your payment was processed successfully. A confirmation email is on its way.', 'Votre paiement a bien été traité. Vous recevrez bientôt un e-mail de confirmation.', 'Il tuo pagamento è stato elaborato con successo. Riceverai presto un\'email di conferma.')}
            </p>

            <p className="font-body text-xs text-green-700 mb-8">
              {pick4(lang, 'Estado: Confirmado', 'Status: Confirmed', 'Statut : Confirmée', 'Stato: Confermato')}
            </p>
          </>
        )}

        {view === 'pending' && <PaymentStatusWatcher lang={lang} />}

        {view === 'failed' && (
          <>
            <h1 className="font-display text-3xl sm:text-4xl font-light leading-[1.15] mb-5 break-words">
              {pick4(lang, 'No se completó el pago', 'The payment was not completed', 'Le paiement n\'a pas abouti', 'Il pagamento non è stato completato')}
            </h1>
            <p className="font-body text-sm text-dior-gray-500 leading-relaxed mb-8">
              {pick4(lang, 'No se realizó ningún cargo por este pedido. Podés volver al carrito e intentarlo de nuevo.', 'No charge was made for this order. You can go back to your cart and try again.', 'Aucun débit n\'a été effectué pour cette commande. Vous pouvez retourner au panier et réessayer.', 'Non è stato effettuato alcun addebito per questo ordine. Puoi tornare al carrello e riprovare.')}
            </p>
          </>
        )}

        {view === 'refund' && (
          <>
            <h1 className="font-display text-3xl sm:text-4xl font-light leading-[1.15] mb-5 break-words">
              {pick4(lang, 'Recibimos tu pago, pero no pudimos completar el pedido', 'We received your payment, but could not complete the order', 'Nous avons reçu votre paiement, mais nous n\'avons pas pu finaliser la commande', 'Abbiamo ricevuto il tuo pagamento, ma non abbiamo potuto completare l\'ordine')}
            </h1>
            <p className="font-body text-sm text-dior-gray-500 leading-relaxed mb-8">
              {pick4(lang, 'Uno de los productos se agotó mientras tanto. Vamos a contactarte para reembolsarte el importe completo.', 'One of the items sold out in the meantime. We will contact you to refund the full amount.', 'L\'un des articles est épuisé entre-temps. Nous vous contacterons pour vous rembourser l\'intégralité du montant.', 'Uno degli articoli è nel frattempo esaurito. Ti contatteremo per rimborsarti l\'importo completo.')}
            </p>
          </>
        )}

        {view === 'unknown' && (
          <>
            <h1 className="font-display text-3xl sm:text-4xl font-light leading-[1.15] mb-5 break-words">
              {pick4(lang, 'Gracias por tu compra', 'Thank you for your purchase', 'Merci pour votre achat', 'Grazie per il tuo acquisto')}
            </h1>
            <p className="font-body text-sm text-dior-gray-500 leading-relaxed mb-8">
              {pick4(lang, 'Podés ver el estado de tu pedido en Mis pedidos.', 'You can check the status of your order in My orders.', 'Vous pouvez consulter l\'état de votre commande dans Mes commandes.', 'Puoi controllare lo stato del tuo ordine in I miei ordini.')}
            </p>
          </>
        )}

        <div className="flex flex-col sm:flex-row gap-4 justify-center mt-6">
          {view === 'refund' ? (
            <Link href={l('/account/orders')} className="btn-dior px-10 py-4 text-[11px]">
              {pick4(lang, 'Mis pedidos', 'My orders', 'Mes commandes', 'I miei ordini')}
            </Link>
          ) : view === 'failed' ? (
            <Link href={l('/cart')} className="btn-dior px-10 py-4 text-[11px]">
              {pick4(lang, 'Volver al carrito', 'Back to cart', 'Retour au panier', 'Torna al carrello')}
            </Link>
          ) : orderId && view !== 'unknown' ? (
            <Link href={l(`/account/orders/${orderId}`)} className="btn-dior px-10 py-4 text-[11px]">
              {pick4(lang, 'Ver Pedido', 'View Order', 'Voir la commande', 'Vedi l\'ordine')}
            </Link>
          ) : (
            <Link href={l('/account/orders')} className="btn-dior px-10 py-4 text-[11px]">
              {pick4(lang, 'Mis pedidos', 'My orders', 'Mes commandes', 'I miei ordini')}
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
