'use client'
import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import type { Dictionary } from '@/i18n/dictionaries'
import { oauthErrorMessage } from '@/lib/oauth-errors'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { pick4 } from '@/i18n/pick'

export function LoginForm({ lang, dict, oauthError }: { lang: string; dict: Dictionary['auth']; oauthError?: string }) {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState(oauthErrorMessage(oauthError, lang))
  const [loading,  setLoading]  = useState(false)
  const [notVerified, setNotVerified] = useState(false)
  const [resending,   setResending]   = useState(false)
  const [resent,      setResent]      = useState(false)
  const router = useRouter()
  const isEs   = lang === 'es'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true); setError(''); setNotVerified(false); setResent(false)

    // Pre-flight: check if email is verified before calling NextAuth
    const check = await fetch('/api/auth/check-verified', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }).then(r => r.json()).catch(() => ({ ok: true }))

    if (!check.ok && check.reason === 'EMAIL_NOT_VERIFIED') {
      setNotVerified(true); setLoading(false); return
    }

    const res = await signIn('credentials', { email, password, redirect: false })
    setLoading(false)
    if (!res?.error) { router.push(`/${lang}/account`); router.refresh(); return }
    setError(pick4(lang, 'Email o contrasena incorrectos.', 'Invalid email or password.', 'E-mail ou mot de passe incorrect.', 'Email o password non corretti.'))
  }

  const handleResend = async () => {
    setResending(true)
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, lang }),
      })
      if (res.ok) setResent(true)
      else setError(pick4(lang, 'Error al reenviar. Intentalo de nuevo.', 'Failed to resend. Please try again.', 'Échec du renvoi. Veuillez réessayer.', 'Invio non riuscito. Riprova.'))
    } catch {
      setError(pick4(lang, 'Error de red.', 'Network error.', 'Erreur réseau.', 'Errore di rete.'))
    } finally {
      setResending(false)
    }
  }

  const inp = "w-full border border-dior-gray-300 px-4 py-3.5 font-body text-sm outline-none focus:border-dior-black transition-colors bg-white"

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <p className="font-body text-xs text-red-500 text-center">{error}</p>}

      {/* Email not verified banner */}
      {notVerified && (
        <div className="bg-amber-50 border border-amber-300 px-4 py-3 space-y-2">
          <p className="font-body text-[12px] text-amber-800 font-medium">
            {pick4(lang, 'Email no verificado', 'Email not verified', 'E-mail non vérifié', 'Email non verificata')}
          </p>
          <p className="font-body text-[12px] text-amber-700">
            {pick4(lang, 'Necesitas verificar tu direccion de email antes de iniciar sesion.', 'You need to verify your email address before signing in.', 'Vous devez vérifier votre adresse e-mail avant de vous connecter.', 'Devi verificare il tuo indirizzo email prima di accedere.')}
          </p>
          {!resent ? (
            <button type="button" onClick={handleResend} disabled={resending}
              className="label-dior text-[10px] text-amber-800 underline underline-offset-2 disabled:opacity-50">
              {resending
                ? (pick4(lang, 'Enviando...', 'Sending...', 'Envoi...', 'Invio...'))
                : (pick4(lang, 'Reenviar email de verificacion', 'Resend verification email', 'Renvoyer l\'e-mail de vérification', 'Invia di nuovo l\'email di verifica'))}
            </button>
          ) : (
            <p className="font-body text-[12px] text-green-700">
              {pick4(lang, 'Email reenviado. Revisa tu bandeja de entrada.', 'Email resent. Check your inbox.', 'E-mail renvoyé. Consultez votre boîte de réception.', 'Email inviata di nuovo. Controlla la posta in arrivo.')}
            </p>
          )}
        </div>
      )}

      <div>
        <label className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em] block mb-2">{dict.email.toUpperCase()}</label>
        <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className={inp}/>
      </div>
      <div>
        <label className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em] block mb-2">{dict.password.toUpperCase()}</label>
        <PasswordInput required value={password} onChange={e => setPassword(e.target.value)} className={inp}/>
      </div>
      <div className="text-right">
        <Link href={`/${lang}/auth/forgot-password`} className="font-body text-[11px] text-dior-gray-400 hover:text-dior-black transition-colors">
          {dict.forgotPassword}
        </Link>
      </div>
      <button type="submit" disabled={loading} className="btn-dior w-full py-4 text-[11px] disabled:opacity-60">
        {loading ? '...' : dict.signIn}
      </button>
      <div className="text-center">
        <p className="font-body text-[12px] text-dior-gray-500">
          {dict.noAccount}{' '}
          <Link href={`/${lang}/auth/register`} className="text-dior-black underline underline-offset-2">{dict.createOne}</Link>
        </p>
      </div>
      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-dior-gray-200"/></div>
        <div className="relative text-center"><span className="bg-dior-cream px-4 font-body text-[11px] text-dior-gray-400">{dict.orContinue}</span></div>
      </div>
      <button type="button" onClick={() => signIn('google', { callbackUrl: `/${lang}/account` })}
        className="btn-dior-outline w-full py-4 text-[11px] flex items-center justify-center gap-3">
        <svg width="16" height="16" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
        Google
      </button>
    </form>
  )
}
