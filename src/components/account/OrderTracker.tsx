'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Tracking } from '@/lib/order-tracking'
import { pick4 } from '@/i18n/pick'

// Recorrido del envío con el camioncito. Dibuja tantas paradas como etapas haya (de 1 a 12).
// Cada parada ocupa 1/N del ancho. Si en un celular no entran con su ancho mínimo, el recorrido
// se desplaza de costado y el camión se acomoda a la vista solo.

const START_POS = 2
const TRAVEL_MS = 1800
// Ancho mínimo de cada parada: con menos, las etiquetas se pisan. En celular las etiquetas van en
// minúsculas de 9px (52px alcanzan para "distribución"); desde pantallas medianas, en mayúsculas con
// espaciado, y necesitan más (84px). Se define como variable CSS para que cambie con el ancho de pantalla.
const TIP_W     = 208   // ancho del globito

const NODE_BG: Record<string, string> = {
  default: 'bg-dior-black border-dior-black',
  ok:      'bg-green-700 border-green-700',
  bad:     'bg-red-600 border-red-600',
  warn:    'bg-amber-600 border-amber-600',
}

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.2 4.2L19 7" />
    </svg>
  )
}

function CrossIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"
         strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

function TruckIcon() {
  return (
    <svg width="44" height="28" viewBox="0 0 44 28" fill="none" stroke="currentColor"
         strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <rect x="1.5" y="3.5" width="25" height="16" rx="1.2" fill="#fff" />
      <path d="M26.5 8.5h7.4l5.1 5.6v5.4H26.5z" fill="#fff" />
      <path d="M29.4 10.9h3.4l2.8 3.1h-6.2z" fill="currentColor" stroke="none" />
      <path d="M5.5 8.5h13M5.5 12h13" strokeWidth="1" opacity="0.35" />
      <circle cx="10" cy="21.5" r="3.3" fill="#fff" />
      <circle cx="32.5" cy="21.5" r="3.3" fill="#fff" />
      <circle cx="10" cy="21.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="32.5" cy="21.5" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function OrderTracker({ tracking, lang }: { tracking: Tracking; lang: string }) {
  const es = lang === 'es'
  const { steps, truckIndex, returning } = tracking
  const n = Math.max(1, steps.length)
  const posOf = (i: number) => ((i + 0.5) / n) * 100
  const targetPct = truckIndex >= 0 ? posOf(truckIndex) : START_POS

  // El camión sale del punto de partida y "viaja" hasta su parada al cargar la página.
  const [pct, setPct] = useState(START_POS)
  const [moving, setMoving] = useState(false)
  const [animate, setAnimate] = useState(true)
  // Las fechas se formatean recién en el navegador: dependen de la zona horaria
  // de quien mira, y si el servidor las armara distinto, React marcaría un
  // error de hidratación.
  const [mounted, setMounted] = useState(false)
  const [hover, setHover] = useState<number | null>(null)
  const [pinned, setPinned] = useState<number | null>(null)
  const rootRef   = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const colRefs   = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    setMounted(true)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const scrollToTruck = (smooth: boolean) => {
      const w = scrollRef.current
      if (!w || w.scrollWidth <= w.clientWidth) return
      const left = Math.max(0, (targetPct / 100) * w.scrollWidth - w.clientWidth / 2)
      w.scrollTo?.({ left, behavior: smooth ? 'smooth' : 'auto' })
    }
    if (reduce) {
      setAnimate(false)
      setPct(targetPct)
      scrollToTruck(false)
      return
    }
    const start = window.setTimeout(() => {
      setMoving(true)
      setPct(targetPct)
      scrollToTruck(true)
    }, 350)
    const stop = window.setTimeout(() => setMoving(false), 350 + TRAVEL_MS + 100)
    return () => { window.clearTimeout(start); window.clearTimeout(stop) }
  }, [targetPct])

  // Cierra el globito fijado al tocar afuera o con Escape, y cualquier globito al desplazar la
  // pantalla o cambiar su tamaño (el globito se ubica en pantalla, así que quedaría desfasado).
  useEffect(() => {
    if (hover === null && pinned === null) return
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setPinned(null)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPinned(null) }
    const close = () => { setHover(null); setPinned(null) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [hover, pinned])

  const fmt = (iso: string) =>
    new Date(iso).toLocaleString(pick4(lang, 'es-AR', 'en-GB', 'fr-FR', 'it-IT'), {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
    })

  const active = hover ?? pinned
  const dateTextFor = (step: Tracking['steps'][number]) => {
    if (step.state === 'upcoming') return pick4(lang, 'Pendiente', 'Pending', 'En attente', 'In attesa')
    if (step.at) return mounted ? fmt(step.at) + (step.approximate ? (pick4(lang, ' (aprox.)', ' (approx.)', ' (env.)', ' (circa)')) : '') : ''
    return pick4(lang, 'Sin fecha registrada', 'No date recorded', 'Aucune date enregistrée', 'Nessuna data registrata')
  }
  const ease = `${TRAVEL_MS}ms cubic-bezier(0.65, 0, 0.35, 1)`
  // OJO: 'none' solo vale como valor completo. Escribir `left none` es CSS inválido: el navegador lo
  // ignora y sigue animando aunque la persona haya pedido reducir el movimiento.
  const tr = (prop: string) => (animate ? `${prop} ${ease}` : 'none')

  // Ubicación del globito: fijo en pantalla (así no lo recorta el desplazamiento lateral),
  // debajo de la parada y siempre dentro de la pantalla.
  const tipStyle = (i: number): React.CSSProperties => {
    const col = colRefs.current[i]
    const r = col?.getBoundingClientRect()
    const vw = typeof window !== 'undefined' ? window.innerWidth : 360
    const w = Math.min(TIP_W, vw - 16)
    const left = r ? Math.max(8, Math.min(r.left + r.width / 2 - w / 2, vw - w - 8)) : 8
    return { position: 'fixed', top: r ? r.bottom + 8 : 0, left, width: w }
  }

  return (
    <div ref={rootRef} className="relative w-full mx-auto" style={{ maxWidth: n > 8 ? '100%' : 672 }}>
      <style>{`@keyframes dior-truck-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.5px)}}`}</style>
      <div ref={scrollRef} className="overflow-x-auto overflow-y-hidden" data-testid="tracker-scroll">
        <div className="relative h-[100px] select-none [--slot:52px] sm:[--slot:84px]" style={{ minWidth: `calc(${n} * var(--slot))` }}>

          {/* Camino: la línea gris es el recorrido y la negra lo ya recorrido */}
          <div className="absolute left-0 right-0 top-[47px] h-[2px] bg-dior-gray-200" />
          <div
            className="absolute left-0 top-[47px] h-[2px] bg-dior-black"
            style={{ width: `${pct}%`, transition: tr('width') }}
          />

          {/* Camioncito */}
          <div
            className="absolute top-[3px] text-dior-black pointer-events-none z-10"
            style={{ left: `${pct}%`, transform: 'translateX(-50%)', transition: tr('left') }}
            aria-hidden="true"
          >
            <div
              style={{
                transform: returning ? 'scaleX(-1)' : undefined,
                animation: moving ? 'dior-truck-bob 0.4s ease-in-out infinite' : undefined,
              }}
            >
              <TruckIcon />
            </div>
          </div>

          {/* Paradas */}
          {steps.map((step, i) => {
            const upcoming = step.state === 'upcoming'
            const current  = step.state === 'current'
            const isOpen   = active === i

            const stateText = upcoming ? (pick4(lang, 'pendiente', 'pending', 'en attente', 'in attesa'))
                            : current  ? (pick4(lang, 'etapa actual', 'current stage', 'étape actuelle', 'fase attuale'))
                            : (pick4(lang, 'completada', 'completed', 'terminée', 'completata'))

            return (
              <div
                key={step.key}
                ref={el => { colRefs.current[i] = el }}
                className="absolute top-9 -translate-x-1/2 flex flex-col items-center"
                style={{ left: `${posOf(i)}%`, width: `${100 / n}%` }}
              >
                <button
                  type="button"
                  aria-label={`${step.label}: ${stateText}`}
                  aria-expanded={isOpen}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  onClick={() => setPinned(p => (p === i ? null : i))}
                  className="relative flex items-center justify-center w-6 h-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dior-black rounded-full"
                >
                  {current && step.tone !== 'ok' && step.tone !== 'bad' && (
                    <span className="absolute inset-0 rounded-full bg-dior-gray-300 animate-ping" />
                  )}
                  <span
                    className={`relative flex items-center justify-center w-6 h-6 rounded-full border-2 transition-colors duration-500 ${
                      upcoming ? 'bg-white border-dior-gray-400' : NODE_BG[step.tone]
                    }`}
                  >
                    {upcoming ? (
                      <span className="w-1.5 h-1.5 rounded-full bg-dior-gray-400" />
                    ) : step.tone === 'bad' ? (
                      <CrossIcon />
                    ) : current && step.tone === 'default' ? (
                      <span className="w-2 h-2 rounded-full bg-white" />
                    ) : (
                      <CheckIcon />
                    )}
                  </span>
                </button>

                <span
                  // No se usa label-dior acá: esa clase del sitio fija 10px y espaciado de 0.25em
                  // y gana sobre cualquier tamaño que se le ponga al lado, lo que hacía que las
                  // etiquetas se pisaran entre sí en el celular. En celular va en minúsculas de
                  // 9px (entra la palabra más larga, "distribución"); desde pantallas medianas,
                  // en mayúsculas con espaciado como el resto del sitio. tracking-normal es
                  // necesario: sin él la etiqueta hereda el espaciado de la página y se ensancha.
                  className={`font-body text-center leading-[1.2] mt-2 text-[9px] tracking-normal sm:uppercase sm:tracking-[0.12em] w-full line-clamp-3 [overflow-wrap:anywhere] ${
                    upcoming ? 'text-dior-gray-400' : 'text-dior-black'
                  } ${current ? 'font-medium' : ''}`}
                >
                  {step.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* El globito se dibuja aparte, en el cuerpo de la página: cada parada está centrada con una
          transformación, y un elemento de posición fija adentro de una transformación se ubica
          respecto de ella y no de la pantalla (los globitos salían fuera de la pantalla). */}
      {mounted && active !== null && steps[active] && createPortal(
        <div
          role="tooltip"
          style={tipStyle(active)}
          className="z-50 bg-dior-black text-white px-3 py-2.5 shadow-lg text-left tracking-normal"
        >
          <p className="font-body uppercase text-[9px] tracking-[0.15em] mb-1">{steps[active].label}</p>
          {steps[active].description && (
            <p className="font-body text-[11px] leading-snug text-white/80">{steps[active].description}</p>
          )}
          <p className="font-body text-[11px] mt-1.5 font-medium min-h-[14px]">{dateTextFor(steps[active])}</p>
        </div>,
        document.body,
      )}
    </div>
  )
}
