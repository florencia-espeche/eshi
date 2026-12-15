'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import type { Dictionary } from '@/i18n/dictionaries'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { pick4 } from '@/i18n/pick'

export function RegisterForm({ lang, dict }: { lang: string; dict: Dictionary['auth'] }) {
  const [form, setForm]       = useState({ firstName:'', lastName:'', email:'', password:'' })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent]       = useState(false)  // verification email sent state
  const router = useRouter()
  const isEs   = lang === 'es'
  const set    = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [k]: e.target.value }))
  const inp    = "w-full border border-dior-gray-300 px-4 py-3.5 font-body text-sm outline-none focus:border-dior-black bg-white"

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError('')
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${form.firstName} ${form.lastName}`.trim(),
          email: form.email, password: form.password, lang,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setError(res.status === 409
          ? pick4(lang, 'Ya existe una cuenta con este email.', 'An account with this email already exists.', 'Un compte existe déjà avec cet e-mail.', 'Esiste già un account con questa email.')
          : pick4(lang, 'Error al registrarse', 'Registration failed', 'Échec de l\'inscription', 'Registrazione non riuscita')); return }
      // Show "check your email" screen instead of auto-login
      setSent(true)
    } catch {
      setError(pick4(lang, 'Error de red. Intentalo de nuevo.', 'Network error. Please try again.', 'Erreur réseau. Veuillez réessayer.', 'Errore di rete. Riprova.'))
    } finally {
      setLoading(false)
    }
  }

  // ── Success state: email sent ──────────────────────────────────────────
  if (sent) return (
    <div className="text-center space-y-6 py-4">
      <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-green-700">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
        </svg>
      </div>
      <h2 className="font-display text-2xl font-light">
        {pick4(lang, 'Revisa tu email', 'Check your email', 'Vérifiez votre e-mail', 'Controlla la tua email')}
      </h2>
      <p className="font-body text-sm text-dior-gray-500 leading-relaxed max-w-sm mx-auto">
        {pick4(lang,
          `Enviamos un link de verificacion a ${form.email}. Hace click en el link para activar tu cuenta.`,
          `We sent a verification link to ${form.email}. Click the link to activate your account.`,
          `Nous avons envoyé un lien de vérification à ${form.email}. Cliquez sur le lien pour activer votre compte.`,
          `Abbiamo inviato un link di verifica a ${form.email}. Clicca sul link per attivare il tuo account.`)
        }
      </p>
      <p className="font-body text-[11px] text-dior-gray-400">
        {pick4(lang, 'El link expira en 24 horas. Si no lo ves, revisa tu carpeta de spam.', "The link expires in 24 hours. If you don't see it, check your spam folder.", 'Le lien expire dans 24 heures. Si vous ne le voyez pas, vérifiez votre dossier spam.', 'Il link scade tra 24 ore. Se non lo vedi, controlla la cartella spam.')
        }
      </p>
      <button
        onClick={() => router.push(`/${lang}/auth/login`)}
        className="btn-dior px-10 py-3 text-[11px] mt-4">
        {pick4(lang, 'Ir a Iniciar Sesion', 'Go to Sign In', 'Aller à la connexion', 'Vai all\'accesso')}
      </button>
    </div>
  )

  // ── Registration form ──────────────────────────────────────────────────
  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <p className="font-body text-xs text-red-500 text-center">{error}</p>}
      <div className="grid grid-cols-2 gap-4">
        {[['firstName', dict.firstName], ['lastName', dict.lastName]].map(([k, label]) => (
          <div key={k}>
            <label className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em] block mb-2">{(label as string).toUpperCase()}</label>
            <input required value={(form as any)[k]} onChange={set(k)}
              className="w-full border border-dior-gray-300 px-4 py-3.5 font-body text-sm outline-none focus:border-dior-black bg-white"/>
          </div>
        ))}
      </div>
      {[['email', dict.email, 'email'], ['password', dict.password, 'password']].map(([k, label, type]) => (
        <div key={k}>
          <label className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em] block mb-2">{(label as string).toUpperCase()}</label>
          {type === 'password'
            ? <PasswordInput required value={(form as any)[k]} onChange={set(k)} className={inp}/>
            : <input type={type} required value={(form as any)[k]} onChange={set(k)} className={inp}/>}
        </div>
      ))}
      <button type="submit" disabled={loading} className="btn-dior w-full py-4 text-[11px] disabled:opacity-60">
        {loading ? '...' : dict.register}
      </button>
      <div className="text-center">
        <p className="font-body text-[12px] text-dior-gray-500">
          {dict.haveAccount}{' '}
          <Link href={`/${lang}/auth/login`} className="text-dior-black underline underline-offset-2">{dict.signIn}</Link>
        </p>
      </div>
    </form>
  )
}
