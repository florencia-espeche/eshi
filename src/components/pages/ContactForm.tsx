'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'

interface Props { lang: string; supportEmail?: string; supportPhone?: string; whatsapp?: string }

const inp = "w-full border border-dior-gray-300 px-4 py-3 font-body text-sm outline-none focus:border-dior-black bg-white transition-colors placeholder-dior-gray-400"

export function ContactForm({ lang, supportEmail, supportPhone, whatsapp }: Props) {
  const { data: session } = useSession()
  const isEs = lang === 'es'

  const [name,    setName]    = useState(session?.user?.name ?? '')
  const [email,   setEmail]   = useState(session?.user?.email ?? '')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sent,    setSent]    = useState(false)
  const [error,   setError]   = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSending(true); setError('')
    try {
      const res  = await fetch('/api/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message, lang }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Error'); return }
      setSent(true)
    } catch { setError(isEs ? 'Error de red.' : 'Network error.') }
    finally { setSending(false) }
  }

  if (sent) return (
    <div className="text-center py-16">
      <div className="w-12 h-12 border border-dior-black flex items-center justify-center mx-auto mb-6">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
      <h3 className="font-display text-2xl font-light mb-3">
        {isEs ? 'Mensaje Enviado' : 'Message Sent'}
      </h3>
      <p className="font-body text-sm text-dior-gray-500">
        {isEs
          ? 'Hemos recibido tu consulta. Te responderemos a la brevedad.'
          : 'We have received your inquiry. We will get back to you shortly.'}
      </p>
    </div>
  )

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-16 lg:gap-24">

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 font-body">{error}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] block mb-2">
              {isEs ? 'NOMBRE *' : 'NAME *'}
            </label>
            <input required value={name} onChange={e => setName(e.target.value)}
              placeholder={isEs ? 'Tu nombre' : 'Your name'} className={inp}/>
          </div>
          <div>
            <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] block mb-2">
              {isEs ? 'EMAIL *' : 'EMAIL *'}
            </label>
            <input required type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder={isEs ? 'Tu email' : 'Your email'} className={inp}/>
          </div>
        </div>

        <div>
          <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] block mb-2">
            {isEs ? 'ASUNTO' : 'SUBJECT'}
          </label>
          <input value={subject} onChange={e => setSubject(e.target.value)}
            placeholder={isEs ? 'Motivo de tu consulta' : 'Reason for your inquiry'} className={inp}/>
        </div>

        <div>
          <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] block mb-2">
            {isEs ? 'MENSAJE *' : 'MESSAGE *'}
          </label>
          <textarea required rows={6} value={message} onChange={e => setMessage(e.target.value)}
            placeholder={isEs ? '¿En qué podemos ayudarte?' : 'How can we help you?'}
            className={inp + ' resize-none'}/>
        </div>

        <div className="flex items-center gap-6">
          <button type="submit" disabled={sending}
            className="btn-dior px-10 py-3.5 text-[11px] disabled:opacity-50">
            {sending ? '...' : (isEs ? 'ENVIAR MENSAJE' : 'SEND MESSAGE')}
          </button>
          <p className="font-body text-[11px] text-dior-gray-400">
            {isEs ? '* Campos obligatorios' : '* Required fields'}
          </p>
        </div>
      </form>

      {/* Contact info sidebar */}
      <aside className="space-y-10">
        {/* Support hours */}
        <div>
          <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-4">
            {isEs ? 'ATENCIÓN AL CLIENTE' : 'CLIENT SERVICES'}
          </p>
          <p className="font-body text-[13px] text-dior-gray-500 leading-relaxed">
            {isEs
              ? 'Nuestro equipo está disponible para asistirte de lunes a viernes de 9:00 a 18:00 hs.'
              : 'Our team is available to assist you Monday to Friday, 9:00 AM to 6:00 PM.'}
          </p>
        </div>

        {/* Email */}
        {supportEmail && (
          <div>
            <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-3">EMAIL</p>
            <a href={`mailto:${supportEmail}`}
              className="font-body text-[13px] text-dior-black hover:text-dior-gray-500 transition-colors">
              {supportEmail}
            </a>
          </div>
        )}

        {/* Phone */}
        {supportPhone && (
          <div>
            <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-3">
              {isEs ? 'TELÉFONO' : 'TELEPHONE'}
            </p>
            <a href={`tel:${supportPhone}`}
              className="font-body text-[13px] text-dior-black hover:text-dior-gray-500 transition-colors">
              {supportPhone}
            </a>
          </div>
        )}

        {/* WhatsApp */}
        {whatsapp && (
          <div>
            <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-3">WHATSAPP</p>
            <a href={`https://wa.me/${whatsapp.replace(/\D/g,'')}`}
              target="_blank" rel="noopener noreferrer"
              className="font-body text-[13px] text-dior-black hover:text-dior-gray-500 transition-colors">
              {whatsapp}
            </a>
          </div>
        )}

        {/* Divider */}
        <div className="border-t border-dior-gray-200 pt-8">
          <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-3">
            {isEs ? 'TIEMPO DE RESPUESTA' : 'RESPONSE TIME'}
          </p>
          <p className="font-body text-[13px] text-dior-gray-500 leading-relaxed">
            {isEs
              ? 'Respondemos todos los mensajes dentro de las 24 horas hábiles.'
              : 'We respond to all messages within 24 business hours.'}
          </p>
        </div>
      </aside>
    </div>
  )
}
