'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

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
          {es ? 'Tu pago sigue en verificación' : 'Your payment is still being verified'}
        </h1>
        <p className="font-body text-sm text-dior-gray-500 leading-relaxed">
          {es
            ? 'Apenas se confirme te avisaremos por email. También podés ver el estado de tu pedido en Mis pedidos.'
            : 'We will email you as soon as it is confirmed. You can also check your order status in My orders.'}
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
        {es ? 'Estamos confirmando tu pago' : 'We are confirming your payment'}
      </h1>
      <p className="font-body text-sm text-dior-gray-500 leading-relaxed">
        {es
          ? 'Esto puede tardar unos instantes. Mantené esta página abierta: se actualiza sola.'
          : 'This may take a moment. Keep this page open: it updates by itself.'}
      </p>
    </div>
  )
}
