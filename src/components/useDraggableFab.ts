'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const MOBILE = '(max-width: 767px)'

/** Hace movible un boton flotante con el dedo (solo en telefono).
 *  Un toque corto sigue siendo un clic; si se arrastro, el clic se anula. */
export function useDraggableFab(storageKey: string) {
  const [off, setOff] = useState({ x: 0, y: 0 })
  const ref = useRef<any>(null)
  const st = useRef({ down: false, moved: false, sx: 0, sy: 0, ox: 0, oy: 0, rect: null as DOMRect | null })

  useEffect(() => {
    try {
      const v = JSON.parse(sessionStorage.getItem('v2:' + storageKey) || 'null')
      if (v && typeof v.x === 'number' && typeof v.y === 'number') setOff(v)
    } catch {}
  }, [storageKey])

  // Si la posicion guardada deja el boton fuera de la pantalla, vuelve a su lugar.
  useEffect(() => {
    const check = () => {
      const el = document.querySelector('.' + storageKey) as HTMLElement | null
      if (!el) return
      const r = el.getBoundingClientRect()
      const out = r.width > 0 && (r.top < 0 || r.left < 0 || r.bottom > window.innerHeight || r.right > window.innerWidth)
      if (out && (off.x !== 0 || off.y !== 0)) {
        setOff({ x: 0, y: 0 })
        try { sessionStorage.removeItem('v2:' + storageKey) } catch {}
      }
    }
    const id = window.setTimeout(check, 50)
    window.addEventListener('resize', check)
    return () => { window.clearTimeout(id); window.removeEventListener('resize', check) }
  }, [off, storageKey])

  const isMobile = () => typeof window !== 'undefined' && window.matchMedia(MOBILE).matches

  const onPointerDown = useCallback((e: any) => {
    if (!isMobile()) return
    const el = e.currentTarget as HTMLElement
    st.current = { down: true, moved: false, sx: e.clientX, sy: e.clientY, ox: off.x, oy: off.y, rect: el.getBoundingClientRect() }
  }, [off])

  const onPointerMove = useCallback((e: any) => {
    const s = st.current
    if (!s.down || !s.rect) return
    const dx = e.clientX - s.sx, dy = e.clientY - s.sy
    if (!s.moved && Math.hypot(dx, dy) < 8) return
    if (!s.moved) { s.moved = true; try { e.currentTarget.setPointerCapture(e.pointerId) } catch {} }
    const minX = -s.rect.left + 4 + s.ox, maxX = window.innerWidth - s.rect.right - 4 + s.ox
    const minY = -s.rect.top + 4 + s.oy, maxY = window.innerHeight - s.rect.bottom - 4 + s.oy
    setOff({ x: Math.min(maxX, Math.max(minX, s.ox + dx)), y: Math.min(maxY, Math.max(minY, s.oy + dy)) })
  }, [])

  const end = useCallback(() => {
    const s = st.current
    s.down = false
    if (s.moved) { try { sessionStorage.setItem('v2:' + storageKey, JSON.stringify(off)) } catch {} }
  }, [off, storageKey])

  const onClickCapture = useCallback((e: any) => {
    if (st.current.moved) { e.preventDefault(); e.stopPropagation(); st.current.moved = false }
  }, [])

  return {
    ref,
    style: { transform: `translate(${off.x}px, ${off.y}px)`, touchAction: 'none' as const },
    handlers: { onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end, onClickCapture },
  }
}
