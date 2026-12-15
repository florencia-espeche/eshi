'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { pick4 } from '@/i18n/pick'

interface Props {
  lang:             string
  subscribeDesc:    string
  emailPlaceholder: string
  subscribeLabel:   string
}

export function NewsletterForm({ lang, subscribeDesc, emailPlaceholder, subscribeLabel }: Props) {
  const { data: session, status } = useSession()
  const [loading, setLoading]     = useState(false)
  const [success, setSuccess]     = useState(false)
  const [error,   setError]       = useState('')
  const router = useRouter()

  // For logged-in users, use their session email
  const sessionEmail = session?.user?.email ?? ''
  // Allow editing email even when logged in
  const [email, setEmail] = useState('')

  // Use session email as default when available
  const effectiveEmail = email || sessionEmail

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!session?.user) {
      router.push(`/${lang}/auth/login?callbackUrl=/${lang}`)
      return
    }
    if (!effectiveEmail) return
    setLoading(true); setError('')
    try {
      const res  = await fetch('/api/newsletter', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: effectiveEmail, lang }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(res.status === 401
          ? pick4(lang, 'Debes iniciar sesión para suscribirte.', 'You must sign in to subscribe.', 'Vous devez vous connecter pour vous abonner.', 'Devi accedere per iscriverti.')
          : pick4(lang, 'Error al suscribirse', 'Failed to subscribe', 'Échec de l\'inscription', 'Iscrizione non riuscita'))
        return
      }
      setSuccess(true)
    } catch {
      setError(pick4(lang, 'Error de red.', 'Network error.', 'Erreur réseau.', 'Errore di rete.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex-1 max-w-md">
      <p className="label-dior text-[9px] text-dior-gray-400 mb-4 tracking-[0.2em] text-center md:text-left">
        {subscribeDesc}
      </p>

      {success ? (
        <div className="border border-dior-gray-700 px-4 py-3 text-center">
          <p className="font-body text-[13px] text-dior-gray-300">
            {pick4(lang, '¡Gracias! Te has suscripto correctamente.', 'Thank you! You have been subscribed.', 'Merci ! Vous êtes bien abonné(e).', 'Grazie! Ti sei iscritto correttamente.')}
          </p>
        </div>

      ) : status === 'loading' ? (
        <div className="h-12 border border-dior-gray-700 opacity-30 animate-pulse"/>

      ) : !session?.user ? (
        /* Not logged in — show sign in prompt */
        <div className="flex gap-0">
          <div className="flex-1 border border-dior-gray-700 px-4 py-3 font-body text-[12px] text-dior-gray-600 bg-transparent">
            {pick4(lang, 'Iniciá sesión para suscribirte', 'Sign in to subscribe', 'Connectez-vous pour vous abonner', 'Accedi per iscriverti')}
          </div>
          <button
            onClick={() => router.push(`/${lang}/auth/login`)}
            className="bg-white text-dior-black label-dior text-[9px] px-6 py-3 tracking-[0.2em] hover:bg-dior-gray-200 transition-colors shrink-0">
            {pick4(lang, 'INGRESAR', 'SIGN IN', 'SE CONNECTER', 'ACCEDI')}
          </button>
        </div>

      ) : (
        /* Logged in — editable input pre-filled with session email */
        <form onSubmit={handleSubmit} className="space-y-1.5">
          <div className="flex gap-0">
            <input
              type="email"
              required
              value={email || sessionEmail}
              onChange={e => setEmail(e.target.value)}
              placeholder={emailPlaceholder}
              disabled={loading}
              className="flex-1 bg-transparent border border-dior-gray-700 text-white text-[13px] px-4 py-3 outline-none focus:border-dior-gray-500 placeholder-dior-gray-600 font-body disabled:opacity-50 min-w-0"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-white text-dior-black label-dior text-[9px] px-6 py-3 tracking-[0.2em] hover:bg-dior-gray-200 transition-colors disabled:opacity-50 shrink-0">
              {loading ? '...' : subscribeLabel}
            </button>
          </div>
          {error && <p className="font-body text-[11px] text-red-400">{error}</p>}
        </form>
      )}
    </div>
  )
}
