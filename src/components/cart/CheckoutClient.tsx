'use client'
import { useSiteName } from '@/components/SiteNameProvider'

import { useState, useEffect } from 'react'
import { useCartStore } from '@/store/cart'
import { useMounted } from '@/hooks/useMounted'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useExchangeRate } from '@/hooks/useExchangeRate'
import { CountrySelect } from '@/components/ui/CountrySelect'

interface Props {
  lang?: string
  dict?: any
}

export function CheckoutClient({ lang = 'en', dict }: Props) {
  // Cartel de modo prueba: se muestra salvo que NEXT_PUBLIC_PAYMENTS_TEST_MODE sea exactamente 'false' (al salir con cobros reales)
  const testMode = process.env.NEXT_PUBLIC_PAYMENTS_TEST_MODE !== 'false'
  const siteName = useSiteName()
  const { data: session } = useSession()
  const userEmail = session?.user?.email ?? ''
  const { formatLocalized } = useExchangeRate(lang)
  const { items, subtotal, clearCart } = useCartStore()
  const mounted = useMounted()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [payError, setPayError] = useState('')
  const [step, setStep] = useState<'details' | 'payment'>('details')
  const [address, setAddress] = useState({
    firstName: '',
    lastName: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    // Argentina por defecto en español, Estados Unidos en inglés (se puede cambiar)
    country: lang === 'es' ? 'AR' : 'US',
  })

  const total = subtotal()
  const shipping = total > 200 ? 0 : 15

  const setA = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setAddress((a) => ({ ...a, [k]: e.target.value }))

  const isES = lang === 'es'

  // Payment provider is the buyer's choice in any language. The site language
  // only sets the initial suggestion (ES → MercadoPago/ARS, EN → Stripe/USD).
  const [provider, setProvider] = useState<'mercadopago' | 'stripe'>(
    isES ? 'mercadopago' : 'stripe'
  )
  const providerName = provider === 'mercadopago' ? 'MercadoPago' : 'Stripe'

  // The charge currency follows the chosen provider, not the UI language:
  // MercadoPago always settles in ARS, Stripe in USD.
  const grandTotalUsd = total + shipping
  const payDisplayTotal = provider === 'mercadopago'
    ? formatLocalized(grandTotalUsd)
    : `USD ${grandTotalUsd.toFixed(2)}`

  const handlePayment = async () => {
    setLoading(true)
    setPayError('')
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang, items, address, total: total + shipping, provider }),
      })

      let data: any = {}
      try { data = await res.json() } catch {}

      if (!res.ok) {
        setPayError(data.error ?? `Error del servidor (${res.status})`)
        console.error('[checkout] server error:', res.status, data)
        return
      }
      if (!data.redirectUrl) {
        setPayError('No se obtuvo URL de pago. Revisa los logs del servidor.')
        return
      }

      clearCart()
      // Save orderId so we can verify payment if MP doesn't redirect back
      if (data.orderId) {
        localStorage.setItem('mp_pending_order', JSON.stringify({
          orderId: data.orderId,
          lang,
          ts: Date.now(),
        }))
      }
      window.location.href = data.redirectUrl
    } catch (err: any) {
      // Only reaches here if fetch itself fails (offline, CORS, etc.)
      setPayError(isES
        ? 'Error de conexion. Verifica tu internet e intentalo de nuevo.'
        : 'Connection error. Check your internet and try again.')
      console.error('[checkout] fetch failed:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (mounted && items.length === 0) {
      router.push(`/${lang}/`)
    }
  }, [mounted, items.length, lang, router])

  if (!mounted) return <div className="min-h-screen bg-dior-cream" />
  if (items.length === 0) return <div className="min-h-screen bg-dior-cream" />

  return (
    <div className="min-h-screen bg-dior-cream">
      {/* Header */}
      <div className="bg-white border-b border-dior-gray-200 py-5 px-6 md:px-10 text-center">
        <p className="font-display text-2xl tracking-[0.3em]">{siteName}</p>
      </div>

      {testMode && (
        <div role="status" className="bg-amber-50 border-b border-amber-200 px-4 py-3 text-center">
          <p className="font-body text-[12px] text-amber-900">
            <strong className="font-medium">{lang === 'es' ? 'Modo de prueba' : 'Test mode'}</strong>
            {' · '}
            {lang === 'es' ? 'Los pagos son de prueba: no se realiza ningún cobro real y los productos no se envían.' : 'Payments are for testing only: no real charge is made and no products are shipped.'}
          </p>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-10 py-8 md:py-16 grid lg:grid-cols-5 gap-8 lg:gap-12 overflow-x-hidden">
        {/* Left - form */}
        <div className="lg:col-span-3 space-y-10">
          {/* Steps */}
          <div className="flex items-center gap-3">
            {[
              { key: 'details', label: 'Delivery Details' },
              { key: 'payment', label: 'Payment' },
            ].map((s, i) => (
              <div key={s.key} className="flex items-center gap-3">
                {i > 0 && <div className="w-8 h-px bg-dior-gray-300" />}
                <button
                  onClick={() => step === 'payment' && s.key === 'details' && setStep('details')}
                  className={`label-dior text-[9px] tracking-[0.2em] flex items-center gap-2 ${step === s.key ? 'text-dior-black' : 'text-dior-gray-400'}`}
                >
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] border ${step === s.key ? 'border-dior-black bg-dior-black text-white' : 'border-dior-gray-300 text-dior-gray-400'}`}>
                    {i + 1}
                  </span>
                  {s.label}
                </button>
              </div>
            ))}
          </div>

          {step === 'details' && (
            <div className="bg-white p-4 sm:p-8 space-y-6">
              <div>
                <p className="section-label mb-6">{isES ? "Información de Contacto" : "Contact Information"}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">{isES ? "Nombre" : "First Name"}</label>
                    <input required value={address.firstName} onChange={setA('firstName')}
                      className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                  </div>
                  <div>
                    <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">{isES ? "Apellido" : "Last Name"}</label>
                    <input required value={address.lastName} onChange={setA('lastName')}
                      className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                  </div>
                </div>
                <div className="mt-4">
                  <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">{isES ? "Email" : "Email"}</label>
                  <input type="email" defaultValue={userEmail} readOnly
                    className="w-full border border-dior-gray-100 bg-dior-gray-50 px-4 py-3 font-body text-sm text-dior-gray-500 outline-none" />
                </div>
              </div>

              <div>
                <p className="section-label mb-6">{isES ? "Dirección de Entrega" : "Delivery Address"}</p>
                <div className="space-y-4">
                  <div>
                    <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">Address Line 1</label>
                    <input required value={address.line1} onChange={setA('line1')}
                      className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                  </div>
                  <div>
                    <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">Address Line 2 (optional)</label>
                    <input value={address.line2} onChange={setA('line2')}
                      className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">{isES ? "Ciudad" : "City"}</label>
                      <input required value={address.city} onChange={setA('city')}
                        className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                    </div>
                    <div>
                      <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">{isES ? "Código Postal" : "Postal Code"}</label>
                      <input required value={address.postalCode} onChange={setA('postalCode')}
                        className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                    </div>
                  </div>
                  <div>
                    <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">{isES ? "País" : "Country"}</label>
                    <CountrySelect value={address.country} onChange={setA('country')} lang={isES ? 'es' : 'en'}
                      className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors bg-white" />
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  if (!address.firstName || !address.line1 || !address.city || !address.postalCode) {
                    alert('Please fill in all required fields.')
                    return
                  }
                  setStep('payment')
                }}
                className="btn-dior w-full py-4 text-[11px]"
              >
                {isES ? 'Continuar al Pago' : 'Continue to Payment'}
              </button>
            </div>
          )}

          {step === 'payment' && (
            <div className="bg-white p-4 sm:p-8 space-y-6">
              <p className="section-label mb-6">{isES ? "Método de Pago" : "Payment Method"}</p>

              {/* Provider choice — available in any language */}
              <div className="space-y-3">
                {([
                  {
                    id: 'mercadopago' as const,
                    name: 'MercadoPago',
                    desc: isES
                      ? 'Tarjeta de crédito, débito, transferencia · Cobro en ARS'
                      : 'Credit card, debit card, bank transfer · Charged in ARS',
                    cards: ['VISA', 'MC', 'AMEX'],
                  },
                  {
                    id: 'stripe' as const,
                    name: 'Stripe',
                    desc: isES
                      ? 'Tarjeta internacional · Cobro en USD'
                      : 'International card · Charged in USD',
                    cards: ['VISA', 'MC', 'AMEX'],
                  },
                ]).map(opt => {
                  const selected = provider === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setProvider(opt.id)}
                      aria-pressed={selected}
                      className={`w-full text-left p-4 flex items-start gap-3 flex-wrap border transition-colors ${
                        selected
                          ? 'border-dior-black'
                          : 'border-dior-gray-200 hover:border-dior-gray-400'
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full shrink-0 mt-0.5 flex items-center justify-center border transition-colors ${
                        selected ? 'bg-dior-black border-dior-black' : 'border-dior-gray-300'
                      }`}>
                        {selected && <span className="w-2 h-2 rounded-full bg-white" />}
                      </span>
                      <span className="flex-1 min-w-[140px]">
                        <span className="block font-body text-sm text-dior-black">{opt.name}</span>
                        <span className="block label-dior text-[9px] text-dior-gray-400 mt-0.5 leading-relaxed">{opt.desc}</span>
                      </span>
                      <span className="flex gap-2 shrink-0 basis-full sm:basis-auto pl-8 sm:pl-0">
                        {opt.cards.map(c => (
                          <span key={c} className="label-dior text-[8px] text-dior-gray-500 border border-dior-gray-200 px-1.5 py-0.5">{c}</span>
                        ))}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Delivery summary */}
              <div className="bg-dior-cream px-5 py-4">
                <p className="label-dior text-[9px] text-dior-gray-500 mb-2">
                  {isES ? 'Enviar a:' : 'Delivering to:'}
                </p>
                <p className="font-body text-sm text-dior-black">
                  {address.firstName} {address.lastName}<br />
                  {address.line1}{address.line2 ? `, ${address.line2}` : ''}<br />
                  {address.city}, {address.postalCode}
                </p>
                <button onClick={() => setStep('details')} className="label-dior text-[9px] text-dior-gray-500 underline hover:text-dior-black mt-2 transition-colors">
                  {isES ? 'Editar' : 'Edit'}
                </button>
              </div>

              {payError && (
                <div className="bg-red-50 border border-red-200 px-4 py-3 rounded">
                  <p className="font-body text-xs text-red-600 whitespace-pre-line leading-relaxed">{payError}</p>
                </div>
              )}

              <button
                onClick={handlePayment}
                disabled={loading}
                className="btn-dior w-full py-4 text-[11px] disabled:opacity-60"
              >
                {loading
                  ? (isES ? `Redirigiendo a ${providerName}...` : `Redirecting to ${providerName}...`)
                  : `${isES ? 'Pagar' : 'Pay'} ${payDisplayTotal}`}
              </button>

              <p className="font-body text-[11px] text-dior-gray-400 text-center">
                {isES
                  ? `Seras redirigido a ${providerName} para completar tu compra de forma segura.`
                  : `You will be redirected to ${providerName} to complete your purchase securely.`}
              </p>
            </div>
          )}
        </div>

        {/* Right - order summary */}
        <div className="lg:col-span-2">
          <div className="bg-white p-7 sticky top-6">
            <p className="section-label mb-6">{isES ? "Resumen del Pedido" : "Order Summary"}</p>

            <ul className="space-y-5 mb-7">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4">
                  <div className="relative w-16 aspect-product bg-dior-cream shrink-0 overflow-hidden">
                    <Image src={item.image} alt={item.name} fill className="object-cover object-center" sizes="64px" />
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-dior-gray-500 text-white text-[9px] flex items-center justify-center rounded-full">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-display text-sm font-light text-dior-black leading-snug line-clamp-2">{item.name}</p>
                    {item.size && <p className="label-dior text-[9px] text-dior-gray-400 mt-1">Size: {item.size}</p>}
                  </div>
                  <p className="font-body text-sm text-dior-black shrink-0">{formatLocalized(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>

            <div className="border-t border-dior-gray-200 pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-body text-sm text-dior-gray-500">{isES ? "Subtotal" : "Subtotal"}</span>
                <span className="font-body text-sm text-dior-black">{formatLocalized(total)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body text-sm text-dior-gray-500">{isES ? "Envío" : "Shipping"}</span>
                <span className="font-body text-sm text-dior-black">{shipping === 0 ? 'Complimentary' : formatLocalized(shipping)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-dior-gray-200 pt-3 mt-3">
                <span className="font-body text-sm font-medium text-dior-black">{isES ? "Total" : "Total"}</span>
                <span className="font-body text-base font-medium text-dior-black">{formatLocalized(total + shipping)}</span>
              </div>
            </div>

            {/* Trust badges */}
            <div className="mt-7 pt-6 border-t border-dior-gray-200 space-y-3">
              {[
                '256-bit SSL encrypted checkout',
                'Free returns within 30 days',
                'Complimentary gift wrapping',
              ].map((t) => (
                <div key={t} className="flex items-center gap-3">
                  <span className="text-dior-gray-400 text-xs">✦</span>
                  <p className="font-body text-[11px] text-dior-gray-500">{t}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
