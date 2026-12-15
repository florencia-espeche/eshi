'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useParams } from 'next/navigation'
import { useSiteName } from './SiteNameProvider'
import { useMenuOpen } from './MenuContext'
import { useDraggableFab } from './useDraggableFab'
import { pick4 } from '@/i18n/pick'

interface Message {
  role:    'user' | 'assistant'
  content: string
  loading?: boolean
}

const SUGGESTIONS: Record<string, string[]> = {
  en: ['Show me handbags', 'What shoes do you have?', 'Tell me about shipping', 'New arrivals'],
  es: ['Mostrarme bolsos', '¿Qué zapatos tienen?', 'Información de envío', 'Novedades'],
  fr: ['Montrez-moi des sacs', 'Quelles chaussures avez-vous ?', 'Infos sur la livraison', 'Nouveautés'],
  it: ['Mostrami le borse', 'Che scarpe avete?', 'Informazioni sulla spedizione', 'Novità'],
}

function getGreeting(siteName: string, lang: string): string {
  return pick4(lang,
    `Bienvenido/a a ${siteName}. Soy tu asistente personal — puedo ayudarte a encontrar productos, consultar disponibilidad, responder preguntas sobre nuestras colecciones, envíos y más. ¿En qué puedo ayudarte hoy?`,
    `Welcome to ${siteName}. I'm your personal assistant — I can help you find products, check availability, answer questions about our collections, shipping, and more. How may I assist you today?`,
    `Bienvenue chez ${siteName}. Je suis votre assistant personnel — je peux vous aider à trouver des produits, vérifier leur disponibilité, répondre à vos questions sur nos collections, la livraison et plus encore. Comment puis-je vous aider aujourd'hui ?`,
    `Benvenuto su ${siteName}. Sono il tuo assistente personale: posso aiutarti a trovare prodotti, verificare la disponibilità, rispondere a domande sulle nostre collezioni, sulla spedizione e altro. Come posso aiutarti oggi?`)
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
  const fab        = useDraggableFab('osri-fab-chat')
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
        { role: 'assistant', content: pick4(lang,
          'Lo siento, ocurrió un error. Por favor intentá de nuevo.',
          'Sorry, an error occurred. Please try again.',
          'Désolé, une erreur s\'est produite. Veuillez réessayer.',
          'Spiacente, si è verificato un errore. Riprova.') },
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
      <style>{`@keyframes osriGlow{0%,100%{box-shadow:0 0 12px 2px var(--g)}50%{box-shadow:0 0 26px 8px var(--g)}}@keyframes osriRing{0%{transform:scale(1);opacity:.6}100%{transform:scale(1.75);opacity:0}}@keyframes osriShimmer{0%{background-position:0% 50%}100%{background-position:200% 50%}}.osri-fab-btn{border-radius:9999px !important;border:2px solid rgba(255,255,255,.6) !important;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);background-size:200% 200% !important;animation:osriGlow 2.6s ease-in-out infinite,osriShimmer 3.5s linear infinite}.osri-fab-btn::after{content:'';position:absolute;inset:-2px;border-radius:9999px;border:2px solid var(--g);animation:osriRing 2.2s ease-out infinite;pointer-events:none}.osri-fab-wa-btn{position:relative;--g:rgba(37,211,102,.75);background-image:linear-gradient(135deg,rgba(52,232,121,.9),rgba(18,140,126,.85),rgba(120,255,170,.9),rgba(52,232,121,.9)) !important}.osri-fab-chat-btn{--g:rgba(232,65,44,.7);background-image:linear-gradient(135deg,rgba(34,34,34,.9),rgba(232,65,44,.88),rgba(255,140,90,.85),rgba(34,34,34,.9)) !important}@media (prefers-reduced-motion:reduce){.osri-fab-btn,.osri-fab-btn::after{animation:none}}@media (max-width:767px){.osri-fab-chat{bottom:calc(124px + env(safe-area-inset-bottom,0px)) !important;right:12px !important}.osri-chat-panel{bottom:calc(192px + env(safe-area-inset-bottom,0px)) !important;max-height:calc(100vh - 230px) !important}}`}</style>
      <button onClick={() => setOpen(o => !o)} {...fab.handlers}
        className={`osri-fab-chat osri-fab-btn osri-fab-chat-btn fixed z-30 w-14 h-14 shadow-xl flex items-center justify-center transition-all duration-300 ${menuOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'} ${
          open ? 'bg-dior-gray-800 rotate-0' : 'bg-dior-black hover:bg-dior-gray-800'
        }`}
        style={{ bottom: 'max(24px, env(safe-area-inset-bottom, 24px))', right: '16px', ...fab.style }}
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
        <div className="osri-chat-panel fixed z-30 w-[360px] max-w-[calc(100vw-32px)] bg-white shadow-2xl border border-dior-gray-200 flex flex-col"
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
                  {pick4(lang, 'Asistente Personal', 'Personal Assistant', 'Assistant personnel', 'Assistente personale')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={handleReset} title={pick4(lang, 'Nueva conversacion', 'New conversation', 'Nouvelle conversation', 'Nuova conversazione')}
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
              placeholder={pick4(lang, 'Escribe tu consulta...', 'Type your question...', 'Écrivez votre question...', 'Scrivi la tua domanda...')}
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
            {pick4(lang, `Powered by IA · ${siteName}`, `Powered by AI · ${siteName}`, `Propulsé par l'IA · ${siteName}`, `Powered by AI · ${siteName}`)}
          </p>
        </div>
      )}
    </>
  )
}
