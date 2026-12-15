'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Sub {
  id: string; email: string; locale: string; active: boolean; subscribedAt: string
}

export function NewsletterList({ initialSubs }: { initialSubs: Sub[] }) {
  const [subs,  setSubs]  = useState<Sub[]>(initialSubs)
  const [busy,  setBusy]  = useState<string | null>(null)
  const [error, setError] = useState('')
  const router = useRouter()

  const toggle = async (sub: Sub) => {
    setBusy(sub.id); setError('')
    try {
      const res = await fetch('/api/admin/newsletter', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: sub.id, active: !sub.active }),
      })
      if (res.ok) setSubs(prev => prev.map(s => s.id === sub.id ? { ...s, active: !s.active } : s))
    } catch { setError('Error de red') }
    finally { setBusy(null) }
  }

  const remove = async (sub: Sub) => {
    if (!confirm(`Eliminar ${sub.email}?`)) return
    setBusy(sub.id); setError('')
    try {
      const res = await fetch('/api/admin/newsletter', {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: sub.id }),
      })
      if (res.ok) { setSubs(prev => prev.filter(s => s.id !== sub.id)); router.refresh() }
    } catch { setError('Error de red') }
    finally { setBusy(null) }
  }

  if (subs.length === 0) return (
    <p className="font-body text-sm text-dior-gray-400 text-center py-16">Sin suscriptores todavia.</p>
  )

  return (
    <div>
      {error && <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 mb-4 font-body">{error}</div>}

      {/* Mobile: cards */}
      <div className="sm:hidden space-y-3">
        {subs.map(sub => (
          <div key={sub.id} className="bg-white border border-dior-gray-200 px-4 py-3 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <p className="font-body text-sm text-dior-black break-all">{sub.email}</p>
              <span className={`label-dior text-[8px] px-2 py-0.5 shrink-0 ${sub.active ? 'bg-green-100 text-green-700' : 'bg-dior-gray-100 text-dior-gray-500'}`}>
                {sub.active ? 'Activo' : 'Inactivo'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="label-dior text-[9px] bg-dior-gray-100 px-2 py-0.5">{sub.locale.toUpperCase()}</span>
              <span className="font-body text-[11px] text-dior-gray-400">
                {new Date(sub.subscribedAt).toLocaleDateString('es-AR', { day:'numeric', month:'short', year:'numeric' })}
              </span>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => toggle(sub)} disabled={busy === sub.id}
                className="label-dior text-[10px] border border-dior-gray-300 hover:border-dior-black px-3 py-1.5 flex-1 transition-colors disabled:opacity-40">
                {busy === sub.id ? '...' : sub.active ? 'Desactivar' : 'Activar'}
              </button>
              <button onClick={() => remove(sub)} disabled={busy === sub.id}
                className="label-dior text-[10px] border border-red-200 hover:border-red-500 text-red-400 hover:text-red-600 px-3 py-1.5 transition-colors disabled:opacity-40">
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: table */}
      <div className="hidden sm:block bg-white border border-dior-gray-200 overflow-x-auto">
        <table className="w-full min-w-[580px]">
          <thead>
            <tr className="border-b border-dior-gray-200 bg-dior-gray-50">
              {['Email','Idioma','Fecha','Estado','Acciones'].map(h => (
                <th key={h} className="text-left py-3 px-4 label-dior text-[9px] text-dior-gray-400 tracking-[0.1em]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {subs.map(sub => (
              <tr key={sub.id} className="border-b border-dior-gray-100 hover:bg-dior-gray-50">
                <td className="py-3 px-4 font-body text-sm text-dior-black">{sub.email}</td>
                <td className="py-3 px-4">
                  <span className="label-dior text-[9px] bg-dior-gray-100 px-2 py-0.5">{sub.locale.toUpperCase()}</span>
                </td>
                <td className="py-3 px-4 font-body text-[12px] text-dior-gray-500 whitespace-nowrap">
                  {new Date(sub.subscribedAt).toLocaleDateString('es-AR', { day:'numeric', month:'short', year:'numeric' })}
                </td>
                <td className="py-3 px-4">
                  <span className={`label-dior text-[8px] px-2 py-0.5 ${sub.active ? 'bg-green-100 text-green-700' : 'bg-dior-gray-100 text-dior-gray-500'}`}>
                    {sub.active ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <button onClick={() => toggle(sub)} disabled={busy === sub.id}
                      className="label-dior text-[10px] border border-dior-gray-300 hover:border-dior-black px-3 py-1.5 transition-colors disabled:opacity-40">
                      {busy === sub.id ? '...' : sub.active ? 'Desactivar' : 'Activar'}
                    </button>
                    <button onClick={() => remove(sub)} disabled={busy === sub.id}
                      className="label-dior text-[10px] border border-red-200 hover:border-red-500 text-red-400 hover:text-red-600 px-3 py-1.5 transition-colors disabled:opacity-40">
                      Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
