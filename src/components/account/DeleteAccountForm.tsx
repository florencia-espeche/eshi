'use client'

import { useState } from 'react'
import Link from 'next/link'
import { signOut } from 'next-auth/react'

type Lang = 'es' | 'en'

const T = {
  es: {
    admin: 'Esta es una cuenta de administrador y no se puede eliminar desde acá.',
    blockedTitle: 'Todavía no podemos eliminar tu cuenta',
    blocked: (n: number) => `Tenés ${n} pedido${n === 1 ? '' : 's'} pagado${n === 1 ? '' : 's'} que todavía no se ${n === 1 ? 'entregó' : 'entregaron'}. Necesitamos tu dirección para enviar${n === 1 ? 'lo' : 'los'}. Cuando ${n === 1 ? 'se entregue o se cancele' : 'se entreguen o se cancelen'}, volvé a esta página.`,
    orders: 'Ver mis pedidos',
    password: 'Tu contraseña', confirmLabel: 'Para confirmar, escribí ELIMINAR', confirmWord: 'ELIMINAR', confirmPlaceholder: 'ELIMINAR',
    submit: 'Eliminar mi cuenta definitivamente', working: 'Eliminando',
    done: 'Tu cuenta fue eliminada. Gracias por haber sido parte.',
    errors: {
      invalid_password: 'La contraseña no es correcta.',
      invalid_confirmation: 'Escribí la palabra ELIMINAR para confirmar.',
      too_many_attempts: 'Demasiados intentos. Probá de nuevo en 15 minutos.',
      admin: 'Esta es una cuenta de administrador y no se puede eliminar desde acá.',
      unauthorized: 'Tu sesión venció. Iniciá sesión de nuevo e intentá otra vez.',
      generic: 'No se pudo eliminar la cuenta. Intentá de nuevo en unos minutos.',
    } as Record<string, string>,
  },
  en: {
    admin: 'This is an administrator account and cannot be deleted from here.',
    blockedTitle: "We can't delete your account yet",
    blocked: (n: number) => `You have ${n} paid order${n === 1 ? '' : 's'} that ${n === 1 ? 'has' : 'have'} not been delivered yet. We need your address to ship ${n === 1 ? 'it' : 'them'}. Once ${n === 1 ? 'it is delivered or cancelled' : 'they are delivered or cancelled'}, come back to this page.`,
    orders: 'View my orders',
    password: 'Your password', confirmLabel: 'To confirm, type DELETE', confirmWord: 'DELETE', confirmPlaceholder: 'DELETE',
    submit: 'Permanently delete my account', working: 'Deleting',
    done: 'Your account has been deleted. Thank you for being part of it.',
    errors: {
      invalid_password: 'The password is not correct.',
      invalid_confirmation: 'Type the word DELETE to confirm.',
      too_many_attempts: 'Too many attempts. Please try again in 15 minutes.',
      admin: 'This is an administrator account and cannot be deleted from here.',
      unauthorized: 'Your session has expired. Sign in again and retry.',
      generic: 'The account could not be deleted. Please try again in a few minutes.',
    } as Record<string, string>,
  },
}

const inputCls = 'w-full border border-dior-gray-200 px-4 py-3.5 font-body text-sm text-dior-black outline-none focus:border-dior-black transition-colors bg-white'
const labelCls = 'label-dior text-[9px] text-dior-gray-500 mb-2 block tracking-[0.2em]'

// Formulario para eliminar la propia cuenta. Pide la contraseña (si la cuenta tiene) y escribir la palabra de confirmación.
// `onDeleted` es opcional: por defecto cierra la sesión y vuelve al inicio.
export function DeleteAccountForm({ lang, hasPassword, ordersInProgress, isAdmin, onDeleted }: {
  lang: Lang
  hasPassword: boolean
  ordersInProgress: number
  isAdmin: boolean
  onDeleted?: () => void
}) {
  const t = T[lang === 'es' ? 'es' : 'en']
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [blockedCount, setBlockedCount] = useState(ordersInProgress)

  if (isAdmin) return <p className="font-body text-sm text-dior-gray-600 bg-dior-gray-50 border border-dior-gray-200 px-4 py-4">{t.admin}</p>

  if (blockedCount > 0) {
    return (
      <div className="bg-amber-50 border border-amber-200 px-5 py-5">
        <p className="font-body text-sm font-medium text-amber-900 mb-2">{t.blockedTitle}</p>
        <p className="font-body text-sm text-amber-800 leading-relaxed mb-4">{t.blocked(blockedCount)}</p>
        <Link href={`/${lang}/account/orders`} className="btn-dior-outline px-6 py-3 text-[10px] inline-block">{t.orders}</Link>
      </div>
    )
  }

  if (done) return <p role="status" className="font-body text-sm text-green-700 bg-green-50 border border-green-200 px-4 py-4">{t.done}</p>

  const confirmOk = confirm.trim().toUpperCase() === t.confirmWord
  const canSubmit = confirmOk && (!hasPassword || password.length > 0) && !loading

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmit) return
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: confirm.trim(), ...(hasPassword ? { password } : {}) }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setDone(true)
        if (onDeleted) onDeleted()
        else signOut({ redirect: false }).then(() => { window.location.href = `/${lang}/` })
        return
      }
      if (data?.error === 'orders_in_progress') { setBlockedCount(Number(data.ordersInProgress) || 1); return }
      setError(t.errors[data?.error] ?? t.errors.generic)
    } catch {
      setError(t.errors.generic)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 px-4 py-3">
          <p className="font-body text-xs text-red-600">{error}</p>
        </div>
      )}
      {hasPassword && (
        <div>
          <label htmlFor="del-password" className={labelCls}>{t.password}</label>
          <input id="del-password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} className={inputCls} />
        </div>
      )}
      <div>
        <label htmlFor="del-confirm" className={labelCls}>{t.confirmLabel}</label>
        <input id="del-confirm" type="text" autoComplete="off" autoCapitalize="characters" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder={t.confirmPlaceholder} className={inputCls} />
      </div>
      <button type="submit" disabled={!canSubmit} className="w-full py-4 text-[11px] font-body tracking-[0.15em] uppercase bg-red-700 text-white hover:bg-red-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
        {loading ? `${t.working}…` : t.submit}
      </button>
    </form>
  )
}
