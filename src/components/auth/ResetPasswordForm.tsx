'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { PasswordInput } from '@/components/auth/PasswordInput'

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
      setError(isEs ? 'La contrasena debe tener al menos 6 caracteres.' : 'Password must be at least 6 characters.')
      return
    }
    if (password !== confirm) {
      setError(isEs ? 'Las contrasenas no coinciden.' : 'Passwords do not match.')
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
          setError(isEs ? 'El link expiro. Solicita uno nuevo.' : 'The link has expired. Please request a new one.')
        } else {
          setError(isEs ? 'El link no es valido.' : 'The link is not valid.')
        }
        return
      }
      setDone(true)
      if (source !== 'mobile') {
        setTimeout(() => router.push(`/${lang}/auth/login`), 3000)
      }
    } catch {
      setError(isEs ? 'Error de red.' : 'Network error.')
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
        {isEs ? 'Contrasena actualizada' : 'Password updated'}
      </h2>
      <p className="font-body text-sm text-dior-gray-500">
        {source === 'mobile'
          ? (isEs
              ? 'Tu contrasena fue actualizada correctamente. Ya podes volver a la app e iniciar sesion.'
              : 'Your password has been updated. You can go back to the app and sign in.')
          : (isEs
              ? 'Tu contrasena fue actualizada correctamente. Redirigiendo al login...'
              : 'Your password has been updated. Redirecting to sign in...')}
      </p>
      {source !== 'mobile' && (
        <Link href={`/${lang}/auth/login`} className="btn-dior px-10 py-3 text-[11px] inline-block">
          {isEs ? 'Iniciar Sesion' : 'Sign In'}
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
              {isEs ? 'Solicitar nuevo link' : 'Request a new link'}
            </Link>
          )}
        </div>
      )}
      <div>
        <label className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em] block mb-2">
          {isEs ? 'NUEVA CONTRASENA' : 'NEW PASSWORD'}
        </label>
        <PasswordInput required minLength={6} value={password}
          onChange={e => setPassword(e.target.value)} className={inp}/>
        <p className="font-body text-[11px] text-dior-gray-400 mt-1">
          {isEs ? 'Minimo 6 caracteres' : 'Minimum 6 characters'}
        </p>
      </div>
      <div>
        <label className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em] block mb-2">
          {isEs ? 'CONFIRMAR CONTRASENA' : 'CONFIRM PASSWORD'}
        </label>
        <PasswordInput required value={confirm}
          onChange={e => setConfirm(e.target.value)} className={inp}/>
      </div>
      <button type="submit" disabled={loading} className="btn-dior w-full py-4 text-[11px] disabled:opacity-60">
        {loading ? '...' : (isEs ? 'Cambiar Contrasena' : 'Change Password')}
      </button>
    </form>
  )
}
