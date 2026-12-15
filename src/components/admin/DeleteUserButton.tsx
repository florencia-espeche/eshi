'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

// Botón «Eliminar cuenta» de Admin > Usuarios. Abre una ventana que muestra qué se borra, qué se anonimiza y qué se conserva, y pide escribir
// ELIMINAR. NO pide la contraseña de la persona. Si tiene un pedido pagado sin entregar, avisa y pide marcar «Eliminar igual».

interface Summary {
  reviews: number; wishlist: number; sessions: number; linkedAccounts: number
  addressesDeleted: number; addressesAnonymized: number
  resetTokens: number; newsletter: number; contactMessages: number
  orders: { total: number; byStatus: Record<string, number> }
}
interface Preview {
  user: { id: string; name: string | null; email: string }
  canDelete: boolean
  reason?: 'admin' | 'already_deleted'
  summary?: Summary
  ordersInProgress: number
  ordersPending: number
}

const ERRORS: Record<string, string> = {
  admin: 'Las cuentas de administración no se eliminan desde acá.',
  not_found: 'La cuenta ya no existe.',
  unauthorized: 'Tu sesión venció. Volvé a iniciar sesión.',
  Unauthorized: 'Tu sesión venció. Volvé a iniciar sesión.',
  Forbidden: 'No tenés permiso para eliminar cuentas.',
}
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

export function DeleteUserButton({ id, name, email, isAdmin }: { id: string; name: string | null; email: string; isAdmin: boolean }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [loadError, setLoadError] = useState('')
  const [confirm, setConfirm] = useState('')
  const [force, setForce] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [inProgress, setInProgress] = useState(0)

  const load = async () => {
    setPreview(null); setLoadError('')
    try {
      const res = await fetch(`/api/admin/users/${id}`)
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setLoadError(ERRORS[data?.error] ?? 'No se pudo cargar la información de la cuenta.'); return }
      setPreview(data); setInProgress(data.ordersInProgress ?? 0)
    } catch {
      setLoadError('No se pudo cargar la información de la cuenta. Revisá la conexión.')
    }
  }

  const openModal = () => { setOpen(true); setConfirm(''); setForce(false); setError(''); load() }
  const close = () => { if (!busy) setOpen(false) }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, busy])

  if (isAdmin) {
    return <span title="Las cuentas de administración no se eliminan desde acá" className="inline-flex items-center px-3 py-1.5 border border-dior-gray-200 label-dior text-[10px] text-dior-gray-300 cursor-not-allowed">Protegida</span>
  }

  const confirmOk = confirm.trim().toUpperCase() === 'ELIMINAR'
  const canSubmit = !!preview?.canDelete && confirmOk && (inProgress === 0 || force) && !busy

  const submit = async () => {
    if (!canSubmit) return
    setBusy(true); setError('')
    try {
      const res = await fetch(`/api/admin/users/${id}${force ? '?force=1' : ''}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (res.ok) { setOpen(false); router.refresh(); return }
      if (data?.error === 'orders_in_progress') { setInProgress(Number(data.ordersInProgress) || 1); setForce(false); setError('Esta persona tiene pedidos pagados sin entregar. Marcá «Eliminar igual» si querés continuar.'); return }
      setError(ERRORS[data?.error] ?? 'No se pudo eliminar la cuenta. Intentá de nuevo.')
    } catch {
      setError('Error de red al eliminar. Intentá de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  const s = preview?.summary
  return (
    <>
      <button onClick={openModal} className="inline-flex items-center px-3 py-1.5 border border-red-200 hover:border-red-500 label-dior text-[10px] text-red-400 hover:text-red-600 transition-colors">
        Eliminar cuenta
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4" onClick={close} role="dialog" aria-modal="true" aria-label="Eliminar cuenta">
          <div className="absolute inset-0 bg-black/40" />
          <div className="relative bg-white w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl text-left" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between px-6 py-5 border-b border-dior-gray-200 shrink-0">
              <div className="min-w-0">
                <p className="label-dior text-[9px] text-red-500 tracking-[0.2em] mb-1">ELIMINAR CUENTA</p>
                <p className="font-display text-lg font-light truncate">{name ?? email}</p>
                <p className="font-body text-[12px] text-dior-gray-500 truncate">{email}</p>
              </div>
              <button onClick={close} aria-label="Cerrar" className="text-dior-gray-400 hover:text-dior-black p-1">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="px-6 py-5 space-y-4 overflow-y-auto min-h-0">
              {!preview && !loadError && <p className="font-body text-sm text-dior-gray-500">Cargando</p>}
              {loadError && (
                <div>
                  <p role="alert" className="font-body text-sm text-red-600 mb-3">{loadError}</p>
                  <button onClick={load} className="btn-dior-outline px-5 py-2 text-[10px]">Reintentar</button>
                </div>
              )}

              {preview && !preview.canDelete && (
                <p className="font-body text-sm text-dior-gray-600">
                  {preview.reason === 'admin' ? ERRORS.admin : 'Esta cuenta ya fue eliminada.'}
                </p>
              )}

              {preview?.canDelete && s && (
                <>
                  <div>
                    <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-2">SE BORRA</p>
                    <ul className="font-body text-[13px] text-dior-gray-600 space-y-1 list-disc pl-5">
                      <li>Nombre, correo, teléfono, foto y contraseña (la cuenta queda anonimizada).</li>
                      <li>{plural(s.reviews, 'reseña', 'reseñas')} · {plural(s.wishlist, 'favorito', 'favoritos')} · {plural(s.sessions, 'sesión abierta', 'sesiones abiertas')}{s.linkedAccounts ? ' · vínculo con Google' : ''}.</li>
                      <li>{plural(s.addressesDeleted, 'dirección guardada', 'direcciones guardadas')} sin pedidos.</li>
                      <li>{s.newsletter ? 'Su suscripción al newsletter' : 'Sin suscripción al newsletter'} · {plural(s.contactMessages, 'mensaje de contacto', 'mensajes de contacto')} con su correo.</li>
                    </ul>
                  </div>
                  <div>
                    <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-2">SE CONSERVA</p>
                    <p className="font-body text-[13px] text-dior-gray-600 leading-relaxed">
                      {plural(s.orders.total, 'pedido', 'pedidos')} sin datos personales (importes, productos, fechas y estado).
                      {s.addressesAnonymized > 0 && ` ${plural(s.addressesAnonymized, 'dirección de envío', 'direcciones de envío')} de esos pedidos ${s.addressesAnonymized === 1 ? 'pasa' : 'pasan'} a «Eliminado».`}
                    </p>
                  </div>

                  {preview.ordersPending > 0 && (
                    <p className="font-body text-[12px] text-dior-gray-500 bg-dior-gray-50 border border-dior-gray-200 px-3 py-2">
                      {plural(preview.ordersPending, 'pedido sin pagar se cancela', 'pedidos sin pagar se cancelan')} automáticamente (vuelve el stock).
                    </p>
                  )}

                  {inProgress > 0 && (
                    <div className="bg-amber-50 border border-amber-200 px-4 py-3">
                      <p className="font-body text-[13px] font-medium text-amber-900 mb-1">Tiene {plural(inProgress, 'pedido pagado sin entregar', 'pedidos pagados sin entregar')}</p>
                      <p className="font-body text-[12px] text-amber-800 leading-relaxed mb-3">
                        Si eliminás igual, la dirección de envío de {inProgress === 1 ? 'ese pedido' : 'esos pedidos'} se anonimiza y no vas a poder enviarlo{inProgress === 1 ? '' : 's'} con estos datos. Conviene entregarlo{inProgress === 1 ? '' : 's'} o cancelarlo{inProgress === 1 ? '' : 's'} antes.
                      </p>
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input type="checkbox" checked={force} onChange={e => setForce(e.target.checked)} className="mt-0.5" />
                        <span className="font-body text-[12px] text-amber-900">Eliminar igual</span>
                      </label>
                    </div>
                  )}

                  <div>
                    <label htmlFor={`del-user-${id}`} className="label-dior text-[9px] text-dior-gray-500 mb-2 block tracking-[0.2em]">Para confirmar, escribí ELIMINAR</label>
                    <input id={`del-user-${id}`} value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="off" placeholder="ELIMINAR"
                      className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors bg-white" />
                  </div>

                  <p className="font-body text-[11px] text-dior-gray-400 leading-relaxed">
                    No se pide la contraseña de la persona. Si lo pidió por contacto, confirmá antes que el pedido venga del correo de su cuenta.
                  </p>
                </>
              )}

              {error && <p role="alert" className="font-body text-[12px] text-red-600 bg-red-50 border border-red-200 px-3 py-2">{error}</p>}
            </div>

            <div className="flex gap-3 px-6 py-4 border-t border-dior-gray-200 shrink-0">
              <button onClick={close} disabled={busy} className="btn-dior-outline flex-1 py-3 text-[10px] disabled:opacity-40">Cancelar</button>
              <button onClick={submit} disabled={!canSubmit}
                className="flex-1 py-3 text-[10px] font-body tracking-[0.15em] uppercase bg-red-700 text-white hover:bg-red-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                {busy ? 'Eliminando' : 'Eliminar cuenta'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
