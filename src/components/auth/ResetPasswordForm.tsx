'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { pick4 } from '@/i18n/pick'

export function ResetPasswordForm({ lang, token, email, source }: {
  lang: string; token: string; email: string; source?: string
}) {
  const [password,  setPassword]  = useState('')
  const [confirm,   setConfirm]   = useState('')
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')
  const [done,      setDone]      = useState(false)
  const router = useRouter()
  const isEs   = lang === 'es'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 6) {
      setError(pick4(lang, 'La contrasena debe tener al menos 6 caracteres.', 'Password must be at least 6 characters.', 'Le mot de passe doit contenir au moins 6 caractères.', 'La password deve contenere almeno 6 caratteri.'))
      return
    }
    if (password !== confirm) {
      setError(pick4(lang, 'Las contrasenas no coinciden.', 'Passwords do not match.', 'Les mots de passe ne correspondent pas.', 'Le password non coincidono.'))
      return
    }
    setLoading(true)
    try {
      const res  = await fetch('/api/auth/reset-password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token, password }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (data.error === 'expired') {
          setError(pick4(lang, 'El link expiro. Solicita uno nuevo.', 'The link has expired. Please request a new one.', 'Le lien a expiré. Veuillez en demander un nouveau.', 'Il link è scaduto. Richiedine uno nuovo.'))
        } else {
          setError(pick4(lang, 'El link no es valido.', 'The link is not valid.', 'Le lien n\'est pas valide.', 'Il link non è valido.'))
        }
        return
      }
      setDone(true)
      if (source !== 'mobile') {
        setTimeout(() => router.push(`/${lang}/auth/login`), 3000)
      }
    } catch {
      setError(pick4(lang, 'Error de red.', 'Network error.', 'Erreur réseau.', 'Errore di rete.'))
    } finally {
      setLoading(false)
    }
  }

  if (done) return (
    <div className="text-center space-y-6">
      <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-green-700">
          <path d="M20 6 9 17l-5-5"/>
        </svg>
      </div>
      <h2 className="font-display text-xl font-light">
        {pick4(lang, 'Contrasena actualizada', 'Password updated', 'Mot de passe mis à jour', 'Password aggiornata')}
      </h2>
      <p className="font-body text-sm text-dior-gray-500">
        {source === 'mobile'
          ? (pick4(lang, 'Tu contrasena fue actualizada correctamente. Ya podes volver a la app e iniciar sesion.', 'Your password has been updated. You can go back to the app and sign in.', 'Votre mot de passe a été mis à jour. Vous pouvez retourner dans l\'application et vous connecter.', 'La tua password è stata aggiornata. Puoi tornare all\'app e accedere.'))
          : (pick4(lang, 'Tu contrasena fue actualizada correctamente. Redirigiendo al login...', 'Your password has been updated. Redirecting to sign in...', 'Votre mot de passe a été mis à jour. Redirection vers la connexion...', 'La tua password è stata aggiornata. Reindirizzamento all\'accesso...'))}
      </p>
      {source !== 'mobile' && (
        <Link href={`/${lang}/auth/login`} className="btn-dior px-10 py-3 text-[11px] inline-block">
          {pick4(lang, 'Iniciar Sesion', 'Sign In', 'Se connecter', 'Accedi')}
        </Link>
      )}
    </div>
  )

  const inp = "w-full border border-dior-gray-300 px-4 py-3.5 font-body text-sm outline-none focus:border-dior-black transition-colors bg-white"

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="bg-red-50 border border-red-200 px-4 py-3">
          <p className="font-body text-xs text-red-600">{error}</p>
          {error.includes('expir') && (
            <Link href={`/${lang}/auth/forgot-password`} className="label-dior text-[10px] text-red-600 underline mt-1 block">
              {pick4(lang, 'Solicitar nuevo link', 'Request a new link', 'Demander un nouveau lien', 'Richiedi un nuovo link')}
            </Link>
          )}
        </div>
      )}
      <div>
        <label className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em] block mb-2">
          {pick4(lang, 'NUEVA CONTRASENA', 'NEW PASSWORD', 'NOUVEAU MOT DE PASSE', 'NUOVA PASSWORD')}
        </label>
        <PasswordInput required minLength={6} value={password}
          onChange={e => setPassword(e.target.value)} className={inp}/>
        <p className="font-body text-[11px] text-dior-gray-400 mt-1">
          {pick4(lang, 'Minimo 6 caracteres', 'Minimum 6 characters', '6 caractères minimum', 'Minimo 6 caratteri')}
        </p>
      </div>
      <div>
        <label className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em] block mb-2">
          {pick4(lang, 'CONFIRMAR CONTRASENA', 'CONFIRM PASSWORD', 'CONFIRMER LE MOT DE PASSE', 'CONFERMA PASSWORD')}
        </label>
        <PasswordInput required value={confirm}
          onChange={e => setConfirm(e.target.value)} className={inp}/>
      </div>
      <button type="submit" disabled={loading} className="btn-dior w-full py-4 text-[11px] disabled:opacity-60">
        {loading ? '...' : (pick4(lang, 'Cambiar Contrasena', 'Change Password', 'Changer le mot de passe', 'Cambia password'))}
      </button>
    </form>
  )
}
