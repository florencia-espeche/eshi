'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Review {
  id: string; rating: number; title: string | null; body: string
  verified: boolean; approved: boolean; createdAt: string
  user: { name: string | null; email: string } | null
  product: { name: string; slug: string }
}

const STARS = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n)

export function AdminReviewsClient({ initialReviews }: { initialReviews: Review[] }) {
  const [reviews, setReviews] = useState<Review[]>(initialReviews)
  const [tab,     setTab]     = useState<'all' | 'pending' | 'approved'>('pending')
  const [busy,    setBusy]    = useState<string | null>(null)

  const filtered = reviews.filter(r =>
    tab === 'all' ? true : tab === 'pending' ? !r.approved : r.approved
  )

  const approve = async (id: string, approved: boolean) => {
    setBusy(id)
    await fetch('/api/admin/reviews', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, approved }),
    })
    setReviews(prev => prev.map(r => r.id === id ? { ...r, approved } : r))
    setBusy(null)
  }

  const remove = async (id: string) => {
    if (!confirm('¿Eliminar esta reseña?')) return
    setBusy(id)
    await fetch('/api/admin/reviews', {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    setReviews(prev => prev.filter(r => r.id !== id))
    setBusy(null)
  }

  const pending  = reviews.filter(r => !r.approved).length
  const approved = reviews.filter(r => r.approved).length

  return (
    <div>
      {/* Tabs */}
      <div className="flex gap-0 mb-6 border-b border-dior-gray-200">
        {[
          { key: 'pending',  label: `Pendientes (${pending})` },
          { key: 'approved', label: `Aprobadas (${approved})` },
          { key: 'all',      label: `Todas (${reviews.length})` },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key as any)}
            className={`px-5 py-2.5 label-dior text-[10px] tracking-[0.1em] border-b-2 transition-colors ${
              tab === t.key ? 'border-dior-black text-dior-black' : 'border-transparent text-dior-gray-400 hover:text-dior-black'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Mobile cards */}
      <div className="sm:hidden space-y-3">
        {filtered.map(r => (
          <div key={r.id} className="bg-white border border-dior-gray-200 p-4 space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-body text-[11px] text-amber-500 tracking-widest">{STARS(r.rating)}</p>
                <p className="font-body text-sm font-medium text-dior-black mt-0.5">{r.title ?? '—'}</p>
                <p className="font-body text-[12px] text-dior-gray-600 mt-1 line-clamp-2">{r.body}</p>
              </div>
              <span className={`label-dior text-[8px] px-2 py-0.5 shrink-0 ml-2 ${r.approved ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                {r.approved ? 'Aprobada' : 'Pendiente'}
              </span>
            </div>
            <p className="font-body text-[11px] text-dior-gray-400">
              <Link href={`/en/product/${r.product.slug}`} className="hover:underline">{r.product.name}</Link>
              {' · '}{r.user?.name ?? r.user?.email ?? 'Anon'}
              {r.verified && ' ✓'}
            </p>
            <div className="flex gap-2 flex-wrap">
              {!r.approved
                ? <button onClick={() => approve(r.id, true)} disabled={busy === r.id}
                    className="label-dior text-[10px] border border-green-300 hover:border-green-600 text-green-600 px-3 py-1.5 transition-colors disabled:opacity-40">
                    Aprobar
                  </button>
                : <button onClick={() => approve(r.id, false)} disabled={busy === r.id}
                    className="label-dior text-[10px] border border-dior-gray-300 hover:border-dior-black px-3 py-1.5 transition-colors disabled:opacity-40">
                    Ocultar
                  </button>
              }
              <button onClick={() => remove(r.id)} disabled={busy === r.id}
                className="label-dior text-[10px] border border-red-200 hover:border-red-500 text-red-400 hover:text-red-600 px-3 py-1.5 transition-colors disabled:opacity-40">
                Eliminar
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <p className="font-body text-sm text-dior-gray-400 text-center py-12">Sin reseñas en esta sección.</p>}
      </div>

      {/* Desktop table */}
      <div className="hidden sm:block bg-white border border-dior-gray-200 overflow-x-auto">
        <table className="w-full min-w-[800px]">
          <thead>
            <tr className="border-b border-dior-gray-200 bg-dior-gray-50">
              {['Producto','Cliente','Puntuacion','Reseña','Estado','Acciones'].map(h => (
                <th key={h} className="text-left py-3 px-4 label-dior text-[9px] text-dior-gray-400 tracking-[0.1em]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0
              ? <tr><td colSpan={6} className="py-16 text-center font-body text-sm text-dior-gray-400">Sin reseñas.</td></tr>
              : filtered.map(r => (
                <tr key={r.id} className="border-b border-dior-gray-100 hover:bg-dior-gray-50 align-top">
                  <td className="py-3 px-4">
                    <Link href={`/en/product/${r.product.slug}`} className="font-body text-[13px] text-dior-black hover:underline line-clamp-1">
                      {r.product.name}
                    </Link>
                  </td>
                  <td className="py-3 px-4 font-body text-[12px] text-dior-gray-600">
                    {r.user?.name ?? r.user?.email ?? 'Anon'}
                    {r.verified && <span className="label-dior text-[8px] bg-green-100 text-green-700 px-1 ml-1">✓</span>}
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-amber-500 tracking-widest text-[13px]">{STARS(r.rating)}</span>
                  </td>
                  <td className="py-3 px-4 max-w-xs">
                    {r.title && <p className="font-body text-[13px] font-medium text-dior-black mb-0.5">{r.title}</p>}
                    <p className="font-body text-[12px] text-dior-gray-600 line-clamp-2">{r.body}</p>
                    <p className="font-body text-[10px] text-dior-gray-400 mt-1">
                      {new Date(r.createdAt).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`label-dior text-[8px] px-2 py-0.5 ${r.approved ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                      {r.approved ? 'Aprobada' : 'Pendiente'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      {!r.approved
                        ? <button onClick={() => approve(r.id, true)} disabled={busy === r.id}
                            className="label-dior text-[10px] border border-green-300 hover:border-green-600 text-green-600 px-3 py-1.5 transition-colors disabled:opacity-40">
                            Aprobar
                          </button>
                        : <button onClick={() => approve(r.id, false)} disabled={busy === r.id}
                            className="label-dior text-[10px] border border-dior-gray-300 hover:border-dior-black px-3 py-1.5 transition-colors disabled:opacity-40">
                            Ocultar
                          </button>
                      }
                      <button onClick={() => remove(r.id)} disabled={busy === r.id}
                        className="label-dior text-[10px] border border-red-200 hover:border-red-500 text-red-400 hover:text-red-600 px-3 py-1.5 transition-colors disabled:opacity-40">
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>
    </div>
  )
}
