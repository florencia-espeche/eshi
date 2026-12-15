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
import { pick4 } from '@/i18n/pick'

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
    country: pick4(lang, 'AR', 'US', 'FR', 'IT'),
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
        setPayError(data.error ?? `${pick4(lang, 'Error del servidor', 'Server error', 'Erreur du serveur', 'Errore del server')} (${res.status})`)
        console.error('[checkout] server error:', res.status, data)
        return
      }
      if (!data.redirectUrl) {
        setPayError(pick4(lang, 'No se obtuvo la URL de pago. Intentá de nuevo.', 'Could not get the payment URL. Please try again.', 'Impossible d\'obtenir l\'URL de paiement. Veuillez réessayer.', 'Impossibile ottenere l\'URL di pagamento. Riprova.'))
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
      setPayError(pick4(lang, 'Error de conexion. Verifica tu internet e intentalo de nuevo.', 'Connection error. Check your internet and try again.', 'Erreur de connexion. Vérifiez votre connexion internet et réessayez.', 'Errore di connessione. Controlla la tua connessione e riprova.'))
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
            <strong className="font-medium">{pick4(lang, 'Modo de prueba', 'Test mode', 'Mode test', 'Modalità di prova')}</strong>
            {' · '}
            {pick4(lang, 'Los pagos son de prueba: no se realiza ningún cobro real y los productos no se envían.', 'Payments are for testing only: no real charge is made and no products are shipped.', 'Les paiements sont fictifs : aucun débit réel n\'est effectué et les produits ne sont pas expédiés.', 'I pagamenti sono di prova: non viene effettuato alcun addebito reale e i prodotti non vengono spediti.')}
          </p>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-10 py-8 md:py-16 grid lg:grid-cols-5 gap-8 lg:gap-12 overflow-x-hidden">
        {/* Left - form */}
        <div className="lg:col-span-3 space-y-10">
          {/* Steps */}
          <div className="flex items-center gap-3">
            {[
              { key: 'details', label: pick4(lang, 'Datos de Entrega', 'Delivery Details', 'Informations de livraison', 'Dati di consegna') },
              { key: 'payment', label: pick4(lang, 'Pago', 'Payment', 'Paiement', 'Pagamento') },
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
                <p className="section-label mb-6">{pick4(lang, "Información de Contacto", "Contact Information", 'Informations de contact', 'Informazioni di contatto')}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">{pick4(lang, "Nombre", "First Name", 'Prénom', 'Nome')}</label>
                    <input required value={address.firstName} onChange={setA('firstName')}
                      className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                  </div>
                  <div>
                    <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">{pick4(lang, "Apellido", "Last Name", 'Nom', 'Cognome')}</label>
                    <input required value={address.lastName} onChange={setA('lastName')}
                      className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                  </div>
                </div>
                <div className="mt-4">
                  <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">{pick4(lang, "Email", "Email", 'E-mail', 'Email')}</label>
                  <input type="email" defaultValue={userEmail} readOnly
                    className="w-full border border-dior-gray-100 bg-dior-gray-50 px-4 py-3 font-body text-sm text-dior-gray-500 outline-none" />
                </div>
              </div>

              <div>
                <p className="section-label mb-6">{pick4(lang, "Dirección de Entrega", "Delivery Address", 'Adresse de livraison', 'Indirizzo di consegna')}</p>
                <div className="space-y-4">
                  <div>
                    <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">{pick4(lang, 'Dirección', 'Address Line 1', 'Adresse', 'Indirizzo')}</label>
                    <input required value={address.line1} onChange={setA('line1')}
                      className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                  </div>
                  <div>
                    <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">{pick4(lang, 'Depto/Piso (opcional)', 'Address Line 2 (optional)', 'Appartement/Étage (facultatif)', 'Interno/Piano (facoltativo)')}</label>
                    <input value={address.line2} onChange={setA('line2')}
                      className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">{pick4(lang, "Ciudad", "City", 'Ville', 'Città')}</label>
                      <input required value={address.city} onChange={setA('city')}
                        className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                    </div>
                    <div>
                      <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">{pick4(lang, "Código Postal", "Postal Code", 'Code postal', 'CAP')}</label>
                      <input required value={address.postalCode} onChange={setA('postalCode')}
                        className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                    </div>
                  </div>
                  <div>
                    <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block">{pick4(lang, "País", "Country", 'Pays', 'Paese')}</label>
                    <CountrySelect value={address.country} onChange={setA('country')} lang={lang || 'en'}
                      className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors bg-white" />
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  if (!address.firstName || !address.line1 || !address.city || !address.postalCode) {
                    alert(pick4(lang, 'Completá todos los campos obligatorios.', 'Please fill in all required fields.', 'Veuillez remplir tous les champs obligatoires.', 'Compila tutti i campi obbligatori.'))
                    return
                  }
                  setStep('payment')
                }}
                className="btn-dior w-full py-4 text-[11px]"
              >
                {pick4(lang, 'Continuar al Pago', 'Continue to Payment', 'Continuer vers le paiement', 'Continua al pagamento')}
              </button>
            </div>
          )}

          {step === 'payment' && (
            <div className="bg-white p-4 sm:p-8 space-y-6">
              <p className="section-label mb-6">{pick4(lang, "Método de Pago", "Payment Method", 'Mode de paiement', 'Metodo di pagamento')}</p>

              {/* Provider choice — available in any language */}
              <div className="space-y-3">
                {([
                  {
                    id: 'mercadopago' as const,
                    name: 'MercadoPago',
                    desc: pick4(lang, 'Tarjeta de crédito, débito, transferencia · Cobro en ARS', 'Credit card, debit card, bank transfer · Charged in ARS', 'Carte de crédit, carte de débit, virement · Paiement en ARS', 'Carta di credito, carta di debito, bonifico · Addebito in ARS'),
                    cards: ['VISA', 'MC', 'AMEX'],
                  },
                  {
                    id: 'stripe' as const,
                    name: 'Stripe',
                    desc: pick4(lang, 'Tarjeta internacional · Cobro en USD', 'International card · Charged in USD', 'Carte internationale · Paiement en USD', 'Carta internazionale · Addebito in USD'),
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
                  {pick4(lang, 'Enviar a:', 'Delivering to:', 'Livraison à :', 'Spedizione a:')}
                </p>
                <p className="font-body text-sm text-dior-black">
                  {address.firstName} {address.lastName}<br />
                  {address.line1}{address.line2 ? `, ${address.line2}` : ''}<br />
                  {address.city}, {address.postalCode}
                </p>
                <button onClick={() => setStep('details')} className="label-dior text-[9px] text-dior-gray-500 underline hover:text-dior-black mt-2 transition-colors">
                  {pick4(lang, 'Editar', 'Edit', 'Modifier', 'Modifica')}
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
                  ? (pick4(lang, `Redirigiendo a ${providerName}...`, `Redirecting to ${providerName}...`, `Redirection vers ${providerName}...`, `Reindirizzamento a ${providerName}...`))
                  : `${pick4(lang, 'Pagar', 'Pay', 'Payer', 'Paga')} ${payDisplayTotal}`}
              </button>

              <p className="font-body text-[11px] text-dior-gray-400 text-center">
                {pick4(lang, `Seras redirigido a ${providerName} para completar tu compra de forma segura.`, `You will be redirected to ${providerName} to complete your purchase securely.`, `Vous allez être redirigé vers ${providerName} pour finaliser votre achat en toute sécurité.`, `Verrai reindirizzato a ${providerName} per completare l'acquisto in modo sicuro.`)}
              </p>
            </div>
          )}
        </div>

        {/* Right - order summary */}
        <div className="lg:col-span-2">
          <div className="bg-white p-7 sticky top-6">
            <p className="section-label mb-6">{pick4(lang, "Resumen del Pedido", "Order Summary", 'Récapitulatif de la commande', 'Riepilogo dell\'ordine')}</p>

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
                <span className="font-body text-sm text-dior-gray-500">{pick4(lang, "Subtotal", "Subtotal", 'Sous-total', 'Subtotale')}</span>
                <span className="font-body text-sm text-dior-black">{formatLocalized(total)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body text-sm text-dior-gray-500">{pick4(lang, "Envío", "Shipping", 'Livraison', 'Spedizione')}</span>
                <span className="font-body text-sm text-dior-black">{shipping === 0 ? pick4(lang, 'Gratis', 'Complimentary', 'Offerte', 'Gratuita') : formatLocalized(shipping)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-dior-gray-200 pt-3 mt-3">
                <span className="font-body text-sm font-medium text-dior-black">{pick4(lang, "Total", "Total", 'Total', 'Totale')}</span>
                <span className="font-body text-base font-medium text-dior-black">{formatLocalized(total + shipping)}</span>
              </div>
            </div>

            {/* Trust badges */}
            <div className="mt-7 pt-6 border-t border-dior-gray-200 space-y-3">
              {[
                pick4(lang, 'Pago cifrado con SSL de 256 bits', '256-bit SSL encrypted checkout', 'Paiement chiffré SSL 256 bits', 'Checkout crittografato SSL a 256 bit'),
                pick4(lang, 'Devoluciones gratis dentro de los 30 días', 'Free returns within 30 days', 'Retours gratuits sous 30 jours', 'Resi gratuiti entro 30 giorni'),
                pick4(lang, 'Envoltorio de regalo de cortesía', 'Complimentary gift wrapping', 'Emballage cadeau offert', 'Confezione regalo in omaggio'),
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
