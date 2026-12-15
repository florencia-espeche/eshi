'use client'

import { useState } from 'react'

interface Buyer {
  id: string; name: string | null; email: string
  orderCount: number; totalSpent: number
  lastOrder: string | null; currency: string; createdAt: string
}

interface EmailModal { buyer: Buyer; open: boolean }

const fmt = (n: number, cur: string) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: cur }).format(n)

const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })

export function BuyersClient({ buyers }: { buyers: Buyer[] }) {
  const [q,       setQ]       = useState('')
  const [modal,   setModal]   = useState<EmailModal | null>(null)
  const [subject, setSubject] = useState('')
  const [body,    setBody]    = useState('')
  const [lang,    setLang]    = useState<'en'|'es'>('es')
  const [sending, setSending] = useState(false)
  const [sent,    setSent]    = useState(false)
  const [error,   setError]   = useState('')

  const filtered = buyers.filter(b =>
    !q || b.name?.toLowerCase().includes(q.toLowerCase()) || b.email.toLowerCase().includes(q.toLowerCase())
  )

  const openModal = (buyer: Buyer) => {
    setModal({ buyer, open: true })
    setSubject(''); setBody(''); setSent(false); setError('')
  }

  const sendEmail = async () => {
    if (!modal || !subject.trim() || !body.trim()) { setError('Completa asunto y mensaje'); return }
    setSending(true); setError('')
    try {
      const res  = await fetch('/api/admin/buyers/email', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: modal.buyer.email, toName: modal.buyer.name, subject, body, lang }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Error'); return }
      setSent(true)
    } catch { setError('Error de red') }
    finally { setSending(false) }
  }

  const inp = "w-full border border-dior-gray-300 px-3 py-2.5 font-body text-sm outline-none focus:border-dior-black bg-white"

  return (
    <>
      {/* Search */}
      <div className="mb-6">
        <input value={q} onChange={e => setQ(e.target.value)}
          placeholder="Buscar por nombre o email..."
          className="w-full sm:max-w-sm border border-dior-gray-300 px-4 py-2.5 font-body text-sm outline-none focus:border-dior-black bg-white"/>
      </div>

      {/* Mobile cards */}
      <div className="sm:hidden space-y-2">
        {filtered.map(b => (
          <div key={b.id} className="bg-white border border-dior-gray-200 px-4 py-3 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-body text-sm text-dior-black truncate">{b.name ?? '—'}</p>
                <p className="font-body text-[12px] text-dior-gray-500 truncate">{b.email}</p>
              </div>
              <button onClick={() => openModal(b)}
                className="label-dior text-[10px] border border-dior-gray-300 hover:border-dior-black px-3 py-1.5 shrink-0 transition-colors">
                Email
              </button>
            </div>
            <div className="flex gap-4 text-[11px] font-body text-dior-gray-400">
              <span>{b.orderCount} {b.orderCount === 1 ? 'pedido' : 'pedidos'}</span>
              <span>{fmt(b.totalSpent, b.currency)}</span>
              {b.lastOrder && <span>Último: {fmtDate(b.lastOrder)}</span>}
            </div>
          </div>
        ))}
        {filtered.length === 0 && <p className="font-body text-sm text-dior-gray-400 text-center py-12">Sin resultados.</p>}
      </div>

      {/* Desktop table */}
      <div className="hidden sm:block bg-white border border-dior-gray-200 overflow-x-auto">
        <table className="w-full min-w-[700px]">
          <thead>
            <tr className="border-b border-dior-gray-200 bg-dior-gray-50">
              {['Cliente','Email','Pedidos','Total Gastado','Último Pedido',''].map(h => (
                <th key={h} className="text-left py-3 px-4 label-dior text-[9px] text-dior-gray-400 tracking-[0.1em]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0
              ? <tr><td colSpan={6} className="py-16 text-center font-body text-sm text-dior-gray-400">Sin resultados.</td></tr>
              : filtered.map(b => (
                <tr key={b.id} className="border-b border-dior-gray-100 hover:bg-dior-gray-50">
                  <td className="py-3 px-4 font-body text-sm text-dior-black">{b.name ?? '—'}</td>
                  <td className="py-3 px-4 font-body text-[13px] text-dior-gray-600">{b.email}</td>
                  <td className="py-3 px-4 font-body text-[13px] text-dior-gray-600">{b.orderCount}</td>
                  <td className="py-3 px-4 font-body text-[13px] text-dior-black font-medium">{fmt(b.totalSpent, b.currency)}</td>
                  <td className="py-3 px-4 font-body text-[12px] text-dior-gray-400">
                    {b.lastOrder ? fmtDate(b.lastOrder) : '—'}
                  </td>
                  <td className="py-3 px-4">
                    <button onClick={() => openModal(b)}
                      className="label-dior text-[10px] border border-dior-gray-300 hover:border-dior-black px-4 py-1.5 transition-colors">
                      Enviar Email
                    </button>
                  </td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>

      {/* Email Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4" onClick={() => setModal(null)}>
          <div className="absolute inset-0 bg-black/40"/>
          <div className="relative bg-white w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-start justify-between px-6 py-5 border-b border-dior-gray-200">
              <div>
                <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-1">ENVIAR EMAIL A</p>
                <p className="font-display text-lg font-light">{modal.buyer.name ?? modal.buyer.email}</p>
                <p className="font-body text-[12px] text-dior-gray-500">{modal.buyer.email}</p>
              </div>
              <button onClick={() => setModal(null)} className="text-dior-gray-400 hover:text-dior-black p-1">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M18 6 6 18M6 6l12 12"/>
                </svg>
              </button>
            </div>

            {/* Body */}
            <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {sent ? (
                <div className="text-center py-8">
                  <div className="w-10 h-10 border border-green-500 flex items-center justify-center mx-auto mb-4">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="1.5">
                      <path d="M20 6 9 17l-5-5"/>
                    </svg>
                  </div>
                  <p className="font-body text-sm text-dior-gray-600">Email enviado correctamente a {modal.buyer.email}</p>
                </div>
              ) : (
                <>
                  {error && <p className="font-body text-sm text-red-500">{error}</p>}

                  {/* Lang selector */}
                  <div>
                    <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] block mb-2">IDIOMA</label>
                    <div className="flex gap-3">
                      {(['en','es'] as const).map(l => (
                        <button key={l} onClick={() => setLang(l)}
                          className={`label-dior text-[10px] px-4 py-1.5 border transition-colors ${lang === l ? 'bg-dior-black text-white border-dior-black' : 'border-dior-gray-300 hover:border-dior-black'}`}>
                          {l.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] block mb-2">ASUNTO *</label>
                    <input value={subject} onChange={e => setSubject(e.target.value)}
                      placeholder="Asunto del email" className={inp}/>
                  </div>

                  <div>
                    <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] block mb-2">MENSAJE *</label>
                    <textarea rows={7} value={body} onChange={e => setBody(e.target.value)}
                      placeholder="Escribe el mensaje personalizado aquí..."
                      className={inp + ' resize-none'}/>
                    <p className="font-body text-[10px] text-dior-gray-400 mt-1">
                      El email incluirá el saludo y firma de {modal.buyer.name ? modal.buyer.name.split(' ')[0] : 'el cliente'} automáticamente.
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            {!sent && (
              <div className="flex items-center gap-4 px-6 py-4 border-t border-dior-gray-200">
                <button onClick={sendEmail} disabled={sending}
                  className="btn-dior px-8 py-2.5 text-[11px] disabled:opacity-50">
                  {sending ? '...' : 'Enviar'}
                </button>
                <button onClick={() => setModal(null)}
                  className="font-body text-sm text-dior-gray-400 hover:text-dior-black transition-colors">
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
