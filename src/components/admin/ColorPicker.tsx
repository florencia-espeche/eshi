'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { COLOR_CATALOG, colorHex, findColor, normalizeColorName } from '@/lib/colors'

// Campo de color con un menú que SIEMPRE ofrece los 171 colores del catálogo, sin importar lo que ya esté escrito.
// (La lista nativa del navegador, <datalist>, filtra por el texto del campo: con "Black" ya escrito solo mostraba "Black".)
//  - Al hacer foco o tocar la flecha se ven todos los colores, con su tono y su nombre en español y en inglés.
//  - Al escribir, el menú se filtra (ignora mayúsculas y acentos; busca en español y en inglés).
//  - Sigue siendo un campo de texto libre: se puede escribir un color que no esté en el catálogo.
//  - Se dibuja encima de la página (portal), así no lo recorta ningún contenedor, y se abre hacia arriba si abajo no hay lugar.
//  - Teclado: flechas para moverse, Enter para elegir, Escape para cerrar.

const PANEL_MAX = 320

// Palabras de cada color (español e inglés, sin acentos), calculadas una sola vez
const SEARCH_INDEX = COLOR_CATALOG.map(color => ({ color, words: normalizeColorName(color.es + ' ' + color.en).split(' ') }))

export function ColorPicker({ value, onChange, inputClassName = '', placeholder = 'Black' }: {
  value: string
  onChange: (value: string) => void
  inputClassName?: string
  placeholder?: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')            // lo que se escribió para buscar; vacío = se ven todos
  const [active, setActive] = useState(-1)
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; maxH: number } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // Se busca por COMIENZO de palabra, en español y en inglés: «azul» encuentra «Azul Marino» y «Verde Azulado», pero no
  // «Lapislázuli» (que sin acentos tiene «azul» en el medio). Con varias palabras, todas tienen que coincidir.
  const items = useMemo(() => {
    const tokens = normalizeColorName(query).split(' ').filter(Boolean)
    if (tokens.length === 0) return COLOR_CATALOG
    return SEARCH_INDEX.filter(e => tokens.every(t => e.words.some(w => w.startsWith(t)))).map(e => e.color)
  }, [query])

  const selectedEn = findColor(value)?.en ?? null

  const place = () => {
    const r = inputRef.current?.getBoundingClientRect()
    if (!r) return
    const below = window.innerHeight - r.bottom - 8
    const above = r.top - 8
    const up = below < 220 && above > below
    setPos({
      left: Math.max(8, Math.min(r.left, window.innerWidth - 268)),
      width: Math.max(r.width, 260),
      ...(up ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }),
      maxH: Math.max(120, Math.min(PANEL_MAX, up ? above : below)),
    })
  }

  const openAll = () => { setQuery(''); setActive(-1); place(); setOpen(true) }
  const close = () => { setOpen(false); setActive(-1) }

  // Mientras está abierto, el menú acompaña al campo si se desplaza o se cambia el tamaño de la página
  useEffect(() => {
    if (!open) return
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => { window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place) }
  }, [open])

  // Al abrir con un color ya elegido, la lista arranca posicionada en ese color
  useEffect(() => {
    if (!open || query || !panelRef.current) return
    const el = panelRef.current.querySelector<HTMLElement>('[aria-selected="true"]')
    if (el) panelRef.current.scrollTop = Math.max(0, el.offsetTop - panelRef.current.clientHeight / 2 + el.clientHeight / 2)
  }, [open, pos !== null])

  useEffect(() => {
    if (active < 0 || !panelRef.current) return
    panelRef.current.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView?.({ block: 'nearest' })
  }, [active])

  const choose = (en: string) => { onChange(en); setQuery(''); close() }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') { if (open) { e.preventDefault(); close() } return }
    if (e.key === 'Tab') { close(); return }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) { openAll(); return }
      if (items.length === 0) return
      setActive(a => e.key === 'ArrowDown' ? (a + 1) % items.length : (a <= 0 ? items.length - 1 : a - 1))
      return
    }
    // Enter solo elige si se movió con las flechas; sin eso deja que el formulario se comporte como siempre
    if (e.key === 'Enter' && open && active >= 0 && items[active]) { e.preventDefault(); choose(items[active].en) }
  }

  return (
    <div className="relative">
      <span aria-hidden="true" className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border border-dior-gray-300"
        style={{ background: value.trim() ? colorHex(value) : 'transparent' }} />
      <input
        ref={inputRef}
        value={value}
        placeholder={placeholder}
        className={inputClassName + ' pl-7 pr-7'}
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        autoComplete="off"
        onFocus={openAll}
        onChange={e => { onChange(e.target.value); setQuery(e.target.value); setActive(-1); if (!open) { place(); setOpen(true) } }}
        onBlur={close}
        onKeyDown={onKeyDown}
      />
      <button type="button" tabIndex={-1} aria-label="Ver todos los colores"
        onMouseDown={e => e.preventDefault()}
        onClick={() => { inputRef.current?.focus(); if (open) close(); else openAll() }}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center text-dior-gray-400 hover:text-dior-black">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>

      {open && pos && typeof document !== 'undefined' && createPortal(
        <div
          ref={panelRef}
          role="listbox"
          // Con el mouse apretado dentro del menú el campo no pierde el foco: si lo perdiera, el menú se cerraría antes de elegir
          onMouseDown={e => e.preventDefault()}
          style={{ position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxH }}
          className="z-[1000] overflow-y-auto bg-white border border-dior-gray-300 shadow-lg"
        >
          {items.length === 0 ? (
            <p className="px-3 py-3 font-body text-[12px] text-dior-gray-500">
              No hay un color con ese nombre. Se guarda tal cual lo escribiste.
            </p>
          ) : items.map((c, i) => {
            const selected = c.en === selectedEn
            return (
              <button
                key={c.en}
                type="button"
                role="option"
                aria-selected={selected}
                data-i={i}
                onClick={() => choose(c.en)}
                onMouseEnter={() => setActive(i)}
                className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-left ${i === active ? 'bg-dior-gray-100' : selected ? 'bg-dior-cream' : 'hover:bg-dior-gray-50'}`}
              >
                <span aria-hidden="true" className="shrink-0 w-4 h-4 rounded-full border border-dior-gray-300" style={{ background: c.hex }} />
                <span className={`font-body text-[13px] text-dior-black ${selected ? 'font-medium' : ''}`}>{c.es}</span>
                <span className="font-body text-[11px] text-dior-gray-400">{c.en}</span>
                {selected && <span className="ml-auto text-[12px] text-dior-black" aria-hidden="true">✓</span>}
              </button>
            )
          })}
        </div>,
        document.body,
      )}
    </div>
  )
}
