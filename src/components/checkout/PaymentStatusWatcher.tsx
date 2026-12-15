'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { pick4 } from '@/i18n/pick'

// Se muestra mientras el pedido todavía no figura como pagado en el sistema.
// Vuelve a pedirle la página al servidor cada pocos segundos: apenas llega la
// confirmación del pago, la página se rearma sola con el mensaje de "Pedido
// confirmado" y este aviso desaparece. Así el comprador nunca ve "confirmado"
// antes de que lo esté de verdad.

const INTERVAL_MS = 3000
const MAX_TRIES   = 40 // unos 2 minutos

export function PaymentStatusWatcher({ lang }: { lang: string }) {
  const es     = lang === 'es'
  const router = useRouter()
  const [tries, setTries] = useState(0)
  const gaveUp = tries >= MAX_TRIES

  useEffect(() => {
    if (gaveUp) return
    const id = window.setTimeout(() => {
      router.refresh()
      setTries(n => n + 1)
    }, INTERVAL_MS)
    return () => window.clearTimeout(id)
  }, [tries, gaveUp, router])

  if (gaveUp) {
    return (
      <div role="status" className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-light leading-[1.15] mb-5">
          {pick4(lang, 'Tu pago sigue en verificación', 'Your payment is still being verified', 'Votre paiement est toujours en cours de vérification', 'Il tuo pagamento è ancora in fase di verifica')}
        </h1>
        <p className="font-body text-sm text-dior-gray-500 leading-relaxed">
          {pick4(lang, 'Apenas se confirme te avisaremos por email. También podés ver el estado de tu pedido en Mis pedidos.', 'We will email you as soon as it is confirmed. You can also check your order status in My orders.', 'Nous vous préviendrons par e-mail dès qu\'il sera confirmé. Vous pouvez aussi consulter l\'état de votre commande dans Mes commandes.', 'Ti avviseremo via email non appena sarà confermato. Puoi anche controllare lo stato del tuo ordine in I miei ordini.')}
        </p>
      </div>
    )
  }

  return (
    <div role="status" aria-live="polite" className="mb-8">
      <div className="flex justify-center mb-6">
        <div className="w-8 h-8 rounded-full border-2 border-dior-gray-200 border-t-dior-black animate-spin" />
      </div>
      <h1 className="font-display text-3xl sm:text-4xl font-light leading-[1.15] mb-5">
        {pick4(lang, 'Estamos confirmando tu pago', 'We are confirming your payment', 'Nous confirmons votre paiement', 'Stiamo confermando il tuo pagamento')}
      </h1>
      <p className="font-body text-sm text-dior-gray-500 leading-relaxed">
        {pick4(lang, 'Esto puede tardar unos instantes. Mantené esta página abierta: se actualiza sola.', 'This may take a moment. Keep this page open: it updates by itself.', 'Cela peut prendre quelques instants. Gardez cette page ouverte : elle se met à jour toute seule.', 'Potrebbe volerci qualche istante. Tieni aperta questa pagina: si aggiorna da sola.')}
      </p>
    </div>
  )
}
