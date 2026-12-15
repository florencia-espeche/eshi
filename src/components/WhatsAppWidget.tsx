'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useMenuOpen } from './MenuContext'
import { useDraggableFab } from './useDraggableFab'

const MESSAGES: Record<string, string> = {
  en: 'Hello! I would like to know more about your products.',
  es: 'Hola! Me gustaria obtener mas informacion sobre sus productos.',
}
const TOOLTIPS: Record<string, string> = {
  en: 'Chat with us on WhatsApp',
  es: 'Chatea con nosotros por WhatsApp',
}

interface Props { phoneNumber: string }

export function WhatsAppWidget({ phoneNumber }: Props) {
  const { menuOpen }               = useMenuOpen()
  const params                     = useParams()
  const lang                       = (params?.lang as string) ?? 'en'
  const [visible,  setVisible]     = useState(false)
  const [showTip,  setShowTip]     = useState(false)
  const fab                        = useDraggableFab('osri-fab-wa')

  useEffect(() => {
    const t1 = setTimeout(() => setVisible(true),  800)
    const t2 = setTimeout(() => setShowTip(true),  1800)
    const t3 = setTimeout(() => setShowTip(false), 5000)
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [])

  const href = `https://wa.me/${phoneNumber.replace(/\D/g,'')}?text=${encodeURIComponent(MESSAGES[lang] ?? MESSAGES.en)}`

  return (
    <div {...fab.handlers}
      className={`osri-fab-wa fixed z-30 flex flex-col items-end gap-2 transition-all duration-500 ${
        menuOpen || !visible ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ bottom: 'max(24px, env(safe-area-inset-bottom, 24px))', right: '88px', ...fab.style }}>
      <style>{`@keyframes osriGlow{0%,100%{box-shadow:0 0 12px 2px var(--g)}50%{box-shadow:0 0 26px 8px var(--g)}}@keyframes osriRing{0%{transform:scale(1);opacity:.6}100%{transform:scale(1.75);opacity:0}}@keyframes osriShimmer{0%{background-position:0% 50%}100%{background-position:200% 50%}}.osri-fab-btn{border-radius:9999px !important;border:2px solid rgba(255,255,255,.6) !important;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);background-size:200% 200% !important;animation:osriGlow 2.6s ease-in-out infinite,osriShimmer 3.5s linear infinite}.osri-fab-btn::after{content:'';position:absolute;inset:-2px;border-radius:9999px;border:2px solid var(--g);animation:osriRing 2.2s ease-out infinite;pointer-events:none}.osri-fab-wa-btn{position:relative;--g:rgba(37,211,102,.75);background-image:linear-gradient(135deg,rgba(52,232,121,.9),rgba(18,140,126,.85),rgba(120,255,170,.9),rgba(52,232,121,.9)) !important}.osri-fab-chat-btn{--g:rgba(232,65,44,.7);background-image:linear-gradient(135deg,rgba(34,34,34,.9),rgba(232,65,44,.88),rgba(255,140,90,.85),rgba(34,34,34,.9)) !important}@media (prefers-reduced-motion:reduce){.osri-fab-btn,.osri-fab-btn::after{animation:none}}@media (max-width:767px){.osri-fab-wa{bottom:calc(192px + env(safe-area-inset-bottom,0px)) !important;right:12px !important}}`}</style>

      {/* Tooltip */}
      {showTip && (
        <div className="bg-white text-dior-black font-body text-[12px] px-3 py-2 shadow-lg border border-dior-gray-200 whitespace-nowrap">
          {TOOLTIPS[lang] ?? TOOLTIPS.en}
        </div>
      )}

      {/* Button */}
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"
        className="osri-fab-btn osri-fab-wa-btn w-14 h-14 flex items-center justify-center shadow-lg transition-colors">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="white">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
      </a>
    </div>
  )
}
