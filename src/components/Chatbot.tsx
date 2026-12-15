'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useParams } from 'next/navigation'
import { useSiteName } from './SiteNameProvider'
import { useMenuOpen } from './MenuContext'

interface Message {
  role:    'user' | 'assistant'
  content: string
  loading?: boolean
}

const SUGGESTIONS: Record<string, string[]> = {
  en: ['Show me handbags', 'What shoes do you have?', 'Tell me about shipping', 'New arrivals'],
  es: ['Mostrarme bolsos', '¿Qué zapatos tienen?', 'Información de envío', 'Novedades'],
}

function getGreeting(siteName: string, lang: string): string {
  if (lang === 'es')
    return `Bienvenido/a a ${siteName}. Soy tu asistente personal — puedo ayudarte a encontrar productos, consultar disponibilidad, responder preguntas sobre nuestras colecciones, envíos y más. ¿En qué puedo ayudarte hoy?`
  return `Welcome to ${siteName}. I'm your personal assistant — I can help you find products, check availability, answer questions about our collections, shipping, and more. How may I assist you today?`
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-4 py-3">
      {[0,1,2].map(i => (
        <span key={i} className="w-1.5 h-1.5 bg-dior-gray-400 rounded-full animate-bounce"
          style={{ animationDelay: `${i * 0.15}s` }}/>
      ))}
    </div>
  )
}

function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user'
  // Parse markdown links [text](url) and **bold**
  const formatted = msg.content
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="underline underline-offset-2 hover:opacity-70" target="_self">$1</a>')
    .replace(/\n/g, '<br/>')

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3`}>
      {!isUser && (
        <div className="w-7 h-7 shrink-0 bg-dior-black flex items-center justify-center mr-2 mt-0.5">
          <span className="label-dior text-[7px] text-white tracking-[0.15em]">D</span>
        </div>
      )}
      <div className={`max-w-[80%] px-4 py-3 ${
        isUser
          ? 'bg-dior-black text-white'
          : 'bg-dior-gray-50 border border-dior-gray-200 text-dior-black'
      }`}>
        {msg.loading ? <TypingDots/> : (
          <p className="font-body text-[13px] leading-relaxed"
            dangerouslySetInnerHTML={{ __html: formatted }}/>
        )}
      </div>
    </div>
  )
}

export function Chatbot() {
  const params     = useParams()
  const lang       = (params?.lang as string) ?? 'en'
  const siteName   = useSiteName()
  const { menuOpen } = useMenuOpen()
  const [open,     setOpen]     = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: getGreeting(siteName, lang) },
  ])
  const [input,    setInput]    = useState('')
  const [loading,  setLoading]  = useState(false)
  const [showSugg, setShowSugg] = useState(true)
  const bottomRef  = useRef<HTMLDivElement>(null)
  const inputRef   = useRef<HTMLInputElement>(null)
  const sugg       = SUGGESTIONS[lang] ?? SUGGESTIONS.en

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 100)
  }, [open])

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || loading) return
    setShowSugg(false)
    const userMsg: Message = { role: 'user', content: text.trim() }
    const newMessages = [...messages, userMsg]
    setMessages([...newMessages, { role: 'assistant', content: '', loading: true }])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          lang,
          messages: newMessages.map(m => ({ role: m.role, content: m.content })),
        }),
      })

      if (!res.ok) throw new Error('Chat error')

      const reader  = res.body!.getReader()
      const decoder = new TextDecoder()
      let   full    = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value)
        for (const line of chunk.split('\n')) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6)
          if (data === '[DONE]') break
          try {
            const parsed = JSON.parse(data)
            if (parsed.text) {
              full += parsed.text
              setMessages(prev => [
                ...prev.slice(0, -1),
                { role: 'assistant', content: full },
              ])
            }
          } catch {}
        }
      }
    } catch (err) {
      setMessages(prev => [
        ...prev.slice(0, -1),
        { role: 'assistant', content: lang === 'es'
          ? 'Lo siento, ocurrió un error. Por favor intentá de nuevo.'
          : 'Sorry, an error occurred. Please try again.' },
      ])
    } finally {
      setLoading(false)
    }
  }, [messages, loading, lang])

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); sendMessage(input) }
  const handleSugg   = (s: string)            => sendMessage(s)
  const handleReset  = () => {
    setMessages([{ role: 'assistant', content: getGreeting(siteName, lang) }])
    setShowSugg(true)
  }

  return (
    <>
      {/* Floating button */}
      <button onClick={() => setOpen(o => !o)}
        className={`fixed z-30 w-14 h-14 shadow-xl flex items-center justify-center transition-all duration-300 ${menuOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'} ${
          open ? 'bg-dior-gray-800 rotate-0' : 'bg-dior-black hover:bg-dior-gray-800'
        }`}
        style={{ bottom: 'max(24px, env(safe-area-inset-bottom, 24px))', right: '16px' }}
        aria-label="Chat assistant">
        {open ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5">
            <path d="M18 6 6 18M6 6l12 12"/>
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
        )}
      </button>

      {/* Chat panel */}
      {open && (
        <div className="fixed z-30 w-[360px] max-w-[calc(100vw-32px)] bg-white shadow-2xl border border-dior-gray-200 flex flex-col"
          style={{ bottom: 'max(88px, calc(env(safe-area-inset-bottom, 0px) + 88px))', right: '16px', maxHeight: 'calc(100vh - 120px)', animation: 'chatIn 0.25s cubic-bezier(0.16,1,0.3,1)' }}>
          <style>{`@keyframes chatIn{from{opacity:0;transform:translateY(12px) scale(0.97)}to{opacity:1;transform:none}}`}</style>

          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 bg-dior-black text-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 border border-white/30 flex items-center justify-center">
                <span className="label-dior text-[9px] tracking-[0.2em]">D</span>
              </div>
              <div>
                <p className="font-display text-sm font-light tracking-[0.1em]">{siteName}</p>
                <p className="label-dior text-[8px] text-white/50 tracking-[0.15em]">
                  {lang === 'es' ? 'Asistente Personal' : 'Personal Assistant'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={handleReset} title={lang === 'es' ? 'Nueva conversacion' : 'New conversation'}
                className="text-white/50 hover:text-white transition-colors">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>
                </svg>
              </button>
              <button onClick={() => setOpen(false)} className="text-white/50 hover:text-white transition-colors">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M18 6 6 18M6 6l12 12"/>
                </svg>
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
            {messages.map((msg, i) => <MessageBubble key={i} msg={msg}/>)}

            {/* Suggestions */}
            {showSugg && messages.length === 1 && (
              <div className="flex flex-wrap gap-2 mt-3 pl-9">
                {sugg.map(s => (
                  <button key={s} onClick={() => handleSugg(s)}
                    className="font-body text-[12px] text-dior-black border border-dior-gray-300 hover:border-dior-black px-3 py-1.5 transition-colors text-left">
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div ref={bottomRef}/>
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit}
            className="flex items-center gap-2 px-4 py-3 border-t border-dior-gray-200 shrink-0">
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              disabled={loading}
              placeholder={lang === 'es' ? 'Escribe tu consulta...' : 'Type your question...'}
              className="flex-1 font-body text-sm outline-none text-dior-black placeholder-dior-gray-400 bg-transparent disabled:opacity-50"
            />
            <button type="submit" disabled={loading || !input.trim()}
              className="w-8 h-8 bg-dior-black text-white flex items-center justify-center hover:bg-dior-gray-800 transition-colors disabled:opacity-30 shrink-0">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m22 2-7 20-4-9-9-4 20-7z"/>
              </svg>
            </button>
          </form>

          {/* Footer */}
          <p className="text-center font-body text-[10px] text-dior-gray-400 pb-2 shrink-0">
            {lang === 'es' ? `Powered by IA · ${siteName}` : `Powered by AI · ${siteName}`}
          </p>
        </div>
      )}
    </>
  )
}
