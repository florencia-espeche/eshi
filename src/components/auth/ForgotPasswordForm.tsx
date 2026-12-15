'use client'
import { useState } from 'react'
import Link from 'next/link'
import { pick4 } from '@/i18n/pick'

export function ForgotPasswordForm({ lang }: { lang: string }) {
  const [email,   setEmail]   = useState('')
  const [loading, setLoading] = useState(false)
  const [sent,    setSent]    = useState(false)
  const [error,   setError]   = useState('')
  const isEs = lang === 'es'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, lang }),
      })
      if (res.ok) { setSent(true); return }
      const data = await res.json()
      setError(res.status === 400
        ? pick4(lang, 'Email inválido.', 'Invalid email.', 'E-mail invalide.', 'Email non valida.')
        : pick4(lang, 'Error al enviar', 'Failed to send', 'Échec de l\'envoi', 'Invio non riuscito'))
    } catch {
      setError(pick4(lang, 'Error de red.', 'Network error.', 'Erreur réseau.', 'Errore di rete.'))
    } finally {
      setLoading(false)
    }
  }

  if (sent) return (
    <div className="text-center space-y-6">
      <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-green-700">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.19 14.9a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.1 4h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 11.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
        </svg>
      </div>
      <h2 className="font-display text-xl font-light">
        {pick4(lang, 'Email enviado', 'Email sent', 'E-mail envoyé', 'Email inviata')}
      </h2>
      <p className="font-body text-sm text-dior-gray-500 leading-relaxed">
        {pick4(lang,
          `Si existe una cuenta con ${email}, recibirás un link para restablecer tu contrasena. Revisa también tu carpeta de spam.`,
          `If an account exists for ${email}, you will receive a password reset link. Check your spam folder too.`,
          `Si un compte existe pour ${email}, vous recevrez un lien pour réinitialiser votre mot de passe. Vérifiez aussi votre dossier spam.`,
          `Se esiste un account per ${email}, riceverai un link per reimpostare la password. Controlla anche la cartella spam.`)
        }
      </p>
      <p className="font-body text-[11px] text-dior-gray-400">
        {pick4(lang, 'El link expira en 1 hora.', 'The link expires in 1 hour.', 'Le lien expire dans 1 heure.', 'Il link scade tra 1 ora.')}
      </p>
      <Link href={`/${lang}/auth/login`} className="btn-dior px-10 py-3 text-[11px] inline-block mt-2">
        {pick4(lang, 'Volver al login', 'Back to Sign In', 'Retour à la connexion', 'Torna all\'accesso')}
      </Link>
    </div>
  )

  const inp = "w-full border border-dior-gray-300 px-4 py-3.5 font-body text-sm outline-none focus:border-dior-black transition-colors bg-white"

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <p className="font-body text-xs text-red-500 text-center">{error}</p>}
      <div>
        <label className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em] block mb-2">
          {pick4(lang, 'EMAIL', 'EMAIL', 'E-MAIL', 'EMAIL')}
        </label>
        <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className={inp}/>
      </div>
      <button type="submit" disabled={loading} className="btn-dior w-full py-4 text-[11px] disabled:opacity-60">
        {loading ? '...' : (pick4(lang, 'Enviar link', 'Send reset link', 'Envoyer le lien', 'Invia il link'))}
      </button>
      <div className="text-center">
        <Link href={`/${lang}/auth/login`} className="font-body text-[12px] text-dior-gray-400 hover:text-dior-black transition-colors">
          {pick4(lang, 'Volver al login', 'Back to Sign In', 'Retour à la connexion', 'Torna all\'accesso')}
        </Link>
      </div>
    </form>
  )
}
