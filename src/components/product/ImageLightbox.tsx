'use client'

import { useEffect, useRef, useState } from 'react'
import { pick4 } from '@/i18n/pick'

export interface LightboxImage { id: string; url: string; alt: string | null; videoUrl?: string | null }

// Visor de fotos a pantalla completa con fondo blanco, para el celular:
//  - Se abre al tocar la foto del producto (ese es el primer TAP).
//  - Un TAP con un dedo sobre la foto hace zoom en el punto tocado; otro TAP vuelve al tamaño normal.
//  - Con la foto ampliada, un dedo la mueve; con dos dedos se amplia o se reduce.
//  - Con la foto ampliada, al llegar al borde y seguir deslizando (o con un deslizamiento rapido) se pasa a la
//    foto siguiente o anterior, que aparece tambien ampliada. Un TAP vuelve al tamaño normal.
//  - Con la foto en tamaño normal, deslizar a izquierda/derecha pasa a la foto siguiente o anterior.

const ZOOM_TAP = 2.5
const ZOOM_MAX = 5
const EDGE_SLOW = 50      // px que hay que pasarse del borde con un deslizamiento lento
const EDGE_FAST = 12      // ... y con uno rapido
const FAST_V = 0.8        // px por milisegundo
const TAP_MOVE = 8        // px
const TAP_TIME = 350      // ms

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

type Mode = 'none' | 'pan' | 'swipe' | 'pinch'
interface Gesture {
  mode: Mode
  sx: number; sy: number; t0: number
  stx: number; sty: number
  moved: boolean
  dragX: number
  lastX: number; lastT: number; vx: number
  d0: number; s0: number
}

export function ImageLightbox({ images, startId, onClose, lang = 'en' }: {
  images: LightboxImage[]
  startId?: string
  onClose: (lastId?: string) => void
  lang?: string
}) {
  const n = images.length
  const startIndex = Math.max(0, images.findIndex(i => i.id === startId))
  const [index, setIndex] = useState(startIndex)

  const stageRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const imgRefs = useRef<(HTMLElement | null)[]>([])
  const [playingId, setPlayingId] = useState<string | null>(null)
  const indexRef = useRef(startIndex)
  const st = useRef({ s: 1, x: 0, y: 0 })     // zoom y posicion de la foto activa
  const zoomMode = useRef(false)              // si el usuario dejo el visor en modo ampliado
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const g = useRef<Gesture>({ mode: 'none', sx: 0, sy: 0, t0: 0, stx: 0, sty: 0, moved: false, dragX: 0, lastX: 0, lastT: 0, vx: 0, d0: 0, s0: 1 })

  // ---- dibujo directo en el DOM (sin pasar por el estado de React en cada movimiento) ----
  const applyImg = (animate: boolean, el = imgRefs.current[indexRef.current]) => {
    if (!el) return
    el.style.transition = animate ? 'transform 220ms ease-out' : 'none'
    el.style.transform = `translate3d(${st.current.x}px,${st.current.y}px,0) scale(${st.current.s})`
  }
  const applyTrack = (dragX: number, animate: boolean) => {
    const el = trackRef.current
    if (!el) return
    el.style.transition = animate ? 'transform 280ms ease-out' : 'none'
    el.style.transform = `translate3d(calc(${-indexRef.current * 100}% + ${dragX}px),0,0)`
  }
  const limits = (s: number) => {
    const el = imgRefs.current[indexRef.current]
    const stage = stageRef.current
    if (!el || !stage) return { maxX: 0, maxY: 0 }
    return {
      maxX: Math.max(0, (s * el.offsetWidth - stage.clientWidth) / 2),
      maxY: Math.max(0, (s * el.offsetHeight - stage.clientHeight) / 2),
    }
  }

  const goTo = (dir: 1 | -1, keepZoom: boolean) => {
    const next = indexRef.current + dir
    if (next < 0 || next >= n) { applyTrack(0, true); return }
    const old = imgRefs.current[indexRef.current]
    if (old instanceof HTMLVideoElement) old.pause()
    indexRef.current = next
    setIndex(next)
    applyTrack(0, true)
    // la foto que se va vuelve a su tamaño normal cuando termina el deslizamiento
    window.setTimeout(() => { if (old) { old.style.transition = 'none'; old.style.transform = '' } }, 400)
    if (keepZoom) {
      st.current = { s: ZOOM_TAP, x: 0, y: 0 }
      applyImg(true)
    } else {
      st.current = { s: 1, x: 0, y: 0 }
      zoomMode.current = false
    }
  }

  // ---- gestos ----
  const down = (e: React.PointerEvent) => {
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) } catch { /* sin captura */ }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const now = performance.now()
    if (pointers.current.size === 1) {
      g.current = { mode: 'none', sx: e.clientX, sy: e.clientY, t0: now, stx: st.current.x, sty: st.current.y, moved: false, dragX: 0, lastX: e.clientX, lastT: now, vx: 0, d0: 0, s0: st.current.s }
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      g.current.mode = 'pinch'
      g.current.moved = true
      g.current.d0 = Math.hypot(a.x - b.x, a.y - b.y) || 1
      g.current.s0 = st.current.s
      applyTrack(0, false)
    }
  }

  const move = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const gs = g.current
    if (pointers.current.size >= 2 && gs.mode === 'pinch') {
      const [a, b] = [...pointers.current.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      st.current.s = clamp(gs.s0 * (d / gs.d0), 0.8, ZOOM_MAX)
      applyImg(false)
      return
    }
    if (pointers.current.size !== 1) return
    const dx = e.clientX - gs.sx
    const dy = e.clientY - gs.sy
    const now = performance.now()
    if (now > gs.lastT) gs.vx = (e.clientX - gs.lastX) / (now - gs.lastT)
    gs.lastX = e.clientX; gs.lastT = now
    if (!gs.moved && Math.hypot(dx, dy) > TAP_MOVE) gs.moved = true
    if (!gs.moved) return
    if (st.current.s > 1.01) {
      gs.mode = 'pan'
      st.current.x = gs.stx + dx
      st.current.y = gs.sty + dy
      applyImg(false)
    } else if (gs.mode === 'swipe' || (gs.mode === 'none' && Math.abs(dx) > Math.abs(dy))) {
      gs.mode = 'swipe'
      gs.dragX = dx
      applyTrack(dx, false)
    }
  }

  const finish = (tapAllowed: boolean, x: number, y: number) => {
    const gs = g.current
    const stage = stageRef.current
    if (tapAllowed && !gs.moved && performance.now() - gs.t0 < TAP_TIME && stage) {
      const cur = imgRefs.current[indexRef.current]
      if (st.current.s > 1.01) {
        st.current = { s: 1, x: 0, y: 0 }
        zoomMode.current = false
      } else if (cur instanceof HTMLVideoElement) {
        // en un video, el TAP reproduce o pausa; para ampliar se usan dos dedos
        if (cur.paused) void cur.play().catch(() => {}); else cur.pause()
        gs.mode = 'none'; gs.moved = false; gs.dragX = 0
        return
      } else {
        const r = stage.getBoundingClientRect()
        const px = x - (r.left + r.width / 2)
        const py = y - (r.top + r.height / 2)
        const { maxX, maxY } = limits(ZOOM_TAP)
        st.current = { s: ZOOM_TAP, x: clamp(-px * (ZOOM_TAP - 1), -maxX, maxX), y: clamp(-py * (ZOOM_TAP - 1), -maxY, maxY) }
        zoomMode.current = true
      }
      applyImg(true)
    } else if (gs.mode === 'swipe') {
      const W = stage ? stage.clientWidth : 360
      const fast = Math.abs(gs.vx) > FAST_V
      if (Math.abs(gs.dragX) > W * 0.2 || (fast && Math.abs(gs.dragX) > 30)) goTo(gs.dragX < 0 ? 1 : -1, false)
      else applyTrack(0, true)
    } else if (gs.mode === 'pan') {
      const { maxX, maxY } = limits(st.current.s)
      const cx = clamp(st.current.x, -maxX, maxX)
      const cy = clamp(st.current.y, -maxY, maxY)
      const over = st.current.x - cx
      const fast = Math.abs(gs.vx) > FAST_V
      if (Math.abs(over) > (fast ? EDGE_FAST : EDGE_SLOW)) {
        st.current = { s: st.current.s, x: cx, y: cy }
        applyImg(true)
        goTo(over < 0 ? 1 : -1, true)
      } else {
        st.current = { s: st.current.s, x: cx, y: cy }
        applyImg(true)
      }
    } else if (gs.mode === 'pinch') {
      if (st.current.s <= 1.02) {
        st.current = { s: 1, x: 0, y: 0 }
        zoomMode.current = false
      } else {
        const { maxX, maxY } = limits(st.current.s)
        st.current = { s: st.current.s, x: clamp(st.current.x, -maxX, maxX), y: clamp(st.current.y, -maxY, maxY) }
        zoomMode.current = true
      }
      applyImg(true)
    }
    gs.mode = 'none'
    gs.moved = false
    gs.dragX = 0
  }

  const up = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.delete(e.pointerId)
    if (pointers.current.size === 0) {
      finish(e.type === 'pointerup', e.clientX, e.clientY)
    } else if (pointers.current.size === 1 && g.current.mode === 'pinch') {
      // se levanto un dedo de dos: se cierra el pellizco y el dedo que queda sigue moviendo la foto
      finish(false, e.clientX, e.clientY)
      const rest = [...pointers.current.values()][0]
      const now = performance.now()
      g.current = { mode: 'none', sx: rest.x, sy: rest.y, t0: now, stx: st.current.x, sty: st.current.y, moved: true, dragX: 0, lastX: rest.x, lastT: now, vx: 0, d0: 0, s0: st.current.s }
    }
  }

  // ---- teclado, bloqueo del desplazamiento de la pagina de fondo ----
  const keyRef = useRef<(k: string) => void>(() => {})
  keyRef.current = (k: string) => {
    if (k === 'Escape') onClose(images[indexRef.current]?.id)
    else if (k === 'ArrowRight' && st.current.s <= 1.01) goTo(1, false)
    else if (k === 'ArrowLeft' && st.current.s <= 1.01) goTo(-1, false)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyRef.current(e.key)
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    applyTrack(0, false)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (n === 0) return null

  const es = lang === 'es'
  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-white select-none"
      role="dialog" aria-modal="true" aria-label={pick4(lang, 'Fotos del producto', 'Product photos', 'Photos du produit', 'Foto del prodotto')}>
      <div className="flex items-center justify-between px-4 pb-2"
        style={{ paddingTop: 'max(10px, env(safe-area-inset-top))' }}>
        {n > 1 ? (
          <div role="status"
            aria-label={`${pick4(lang, 'Imagen', 'Image', 'Image', 'Immagine')} ${index + 1} ${pick4(lang, 'de', 'of', 'sur', 'di')} ${n}`}
            className="rounded-full bg-black/10 px-2.5 py-1 text-[12px] font-semibold tracking-wide text-black tabular-nums">
            {index + 1}/{n}
          </div>
        ) : <div />}
        <button type="button" onClick={() => onClose(images[indexRef.current]?.id)}
          aria-label={pick4(lang, 'Cerrar', 'Close', 'Fermer', 'Chiudi')}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-black/10 text-[18px] text-black">
          ✕
        </button>
      </div>

      <div ref={stageRef} data-testid="stage" className="relative flex-1 overflow-hidden"
        style={{ touchAction: 'none', paddingBottom: 'env(safe-area-inset-bottom)' }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div ref={trackRef} className="absolute inset-0 flex" style={{ willChange: 'transform' }}>
          {images.map((img, i) => (
            <div key={img.id} className="h-full w-full shrink-0 overflow-hidden">
              {img.videoUrl ? (
                <div className="relative h-full w-full">
                  <video ref={el => { imgRefs.current[i] = el }} src={img.videoUrl} poster={img.url || undefined}
                    playsInline loop preload="metadata"
                    onPlay={() => setPlayingId(img.id)} onPause={() => setPlayingId(p => (p === img.id ? null : p))}
                    className="h-full w-full object-contain pointer-events-none bg-white"
                    style={{ transformOrigin: 'center center', willChange: 'transform' }} />
                  {playingId !== img.id && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-black/50">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="white"><polygon points="5 3 19 12 5 21 5 3" /></svg>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img ref={el => { imgRefs.current[i] = el }} src={img.url} alt={img.alt ?? ''}
                    draggable={false}
                    className="h-full w-full object-contain pointer-events-none"
                    style={{ transformOrigin: 'center center', willChange: 'transform' }} />
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
