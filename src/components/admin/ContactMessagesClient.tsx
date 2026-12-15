'use client'

import { useState } from 'react'

interface Message {
  id: string; name: string; email: string
  subject: string | null; message: string
  lang: string; read: boolean; createdAt: string
}

const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export function ContactMessagesClient({ initialMessages }: { initialMessages: Message[] }) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [selected, setSelected] = useState<Message | null>(null)
  const [tab,      setTab]      = useState<'all'|'unread'|'read'>('unread')
  const [busy,     setBusy]     = useState<string | null>(null)

  const filtered = messages.filter(m =>
    tab === 'all' ? true : tab === 'unread' ? !m.read : m.read
  )

  const markRead = async (id: string, read: boolean) => {
    await fetch('/api/admin/contact', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, read }),
    })
    setMessages(prev => prev.map(m => m.id === id ? { ...m, read } : m))
    if (selected?.id === id) setSelected(s => s ? { ...s, read } : null)
  }

  const remove = async (id: string) => {
    if (!confirm('¿Eliminar este mensaje?')) return
    setBusy(id)
    await fetch('/api/admin/contact', {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    setMessages(prev => prev.filter(m => m.id !== id))
    if (selected?.id === id) setSelected(null)
    setBusy(null)
  }

  const openMessage = (m: Message) => {
    setSelected(m)
    if (!m.read) markRead(m.id, true)
  }

  const unread  = messages.filter(m => !m.read).length
  const read    = messages.filter(m => m.read).length

  return (
    <div className="flex flex-col lg:flex-row gap-6 min-h-[500px]">

      {/* Left: list */}
      <div className="lg:w-[380px] shrink-0">
        {/* Tabs */}
        <div className="flex gap-0 mb-4 border-b border-dior-gray-200">
          {[
            { key: 'unread', label: `Sin leer (${unread})` },
            { key: 'read',   label: `Leídos (${read})` },
            { key: 'all',    label: `Todos (${messages.length})` },
          ].map(t => (
            <button key={t.key} onClick={() => setTab(t.key as any)}
              className={`px-4 py-2 label-dior text-[10px] tracking-[0.1em] border-b-2 transition-colors ${
                tab === t.key ? 'border-dior-black text-dior-black' : 'border-transparent text-dior-gray-400 hover:text-dior-black'
              }`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Message list */}
        <div className="space-y-1">
          {filtered.length === 0 && (
            <p className="font-body text-sm text-dior-gray-400 text-center py-12">Sin mensajes.</p>
          )}
          {filtered.map(m => (
            <button key={m.id} onClick={() => openMessage(m)}
              className={`w-full text-left px-4 py-3 border transition-colors ${
                selected?.id === m.id
                  ? 'border-dior-black bg-dior-black text-white'
                  : m.read
                    ? 'border-dior-gray-200 bg-white hover:border-dior-gray-400'
                    : 'border-dior-gray-300 bg-white hover:border-dior-black'
              }`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {!m.read && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"/>}
                    <p className={`font-body text-sm truncate ${!m.read ? 'font-medium' : ''} ${selected?.id === m.id ? 'text-white' : 'text-dior-black'}`}>
                      {m.name}
                    </p>
                  </div>
                  <p className={`font-body text-[11px] truncate ${selected?.id === m.id ? 'text-white/70' : 'text-dior-gray-500'}`}>
                    {m.subject || m.message.slice(0, 40)}
                  </p>
                </div>
                <p className={`font-body text-[10px] shrink-0 ${selected?.id === m.id ? 'text-white/60' : 'text-dior-gray-400'}`}>
                  {new Date(m.createdAt).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Right: message detail */}
      <div className="flex-1 min-w-0">
        {!selected ? (
          <div className="h-full flex items-center justify-center border border-dior-gray-200 bg-white">
            <p className="font-body text-sm text-dior-gray-300">
              Selecciona un mensaje para leerlo
            </p>
          </div>
        ) : (
          <div className="bg-white border border-dior-gray-200 h-full flex flex-col">
            {/* Header */}
            <div className="px-6 py-5 border-b border-dior-gray-200">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h2 className="font-display text-xl font-light">{selected.subject || 'Sin asunto'}</h2>
                  <p className="font-body text-[13px] text-dior-gray-600 mt-1">
                    <span className="font-medium text-dior-black">{selected.name}</span>
                    {' · '}<a href={`mailto:${selected.email}`} className="hover:underline">{selected.email}</a>
                  </p>
                  <p className="font-body text-[11px] text-dior-gray-400 mt-0.5">
                    {fmtDate(selected.createdAt)} · {selected.lang.toUpperCase()}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <a href={`mailto:${selected.email}?subject=Re: ${selected.subject || ''}`}
                    className="btn-dior px-5 py-2 text-[11px]">
                    Responder
                  </a>
                  <button onClick={() => markRead(selected.id, !selected.read)}
                    className="label-dior text-[10px] border border-dior-gray-300 hover:border-dior-black px-4 py-2 transition-colors">
                    {selected.read ? 'Marcar sin leer' : 'Marcar leído'}
                  </button>
                  <button onClick={() => remove(selected.id)} disabled={busy === selected.id}
                    className="label-dior text-[10px] border border-red-200 hover:border-red-500 text-red-400 hover:text-red-600 px-4 py-2 transition-colors disabled:opacity-40">
                    Eliminar
                  </button>
                </div>
              </div>
            </div>
            {/* Body */}
            <div className="px-6 py-6 flex-1 overflow-y-auto">
              <p className="font-body text-[14px] text-dior-gray-700 leading-relaxed whitespace-pre-wrap">
                {selected.message}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
