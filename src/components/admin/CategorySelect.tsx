'use client'

import { useState, useRef, useEffect } from 'react'

export interface CatOption {
  id: string
  name: string
  depth: number
}

interface Props {
  value:       string
  onChange:    (id: string) => void
  options:     CatOption[]
  placeholder?: string
  disabled?:   boolean
}

export function CategorySelect({ value, onChange, options, placeholder = '-- Categoria raiz --', disabled }: Props) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const selected = options.find(o => o.id === value)

  // Close on click outside
  useEffect(() => {
    const fn = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [])

  const pick = (id: string) => { onChange(id); setOpen(false) }

  const INDENT = 20 // px per depth level

  return (
    <div ref={ref} className="relative w-full">
      {/* Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between border border-dior-gray-300 px-3 py-2.5 bg-white text-left focus:outline-none focus:border-dior-black transition-colors disabled:opacity-50">
        <span className={`font-body text-sm truncate ${selected ? 'text-dior-black' : 'text-dior-gray-400'}`}>
          {selected ? selected.name : placeholder}
        </span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
          className={`shrink-0 ml-2 transition-transform text-dior-gray-400 ${open ? 'rotate-180' : ''}`}>
          <path d="m6 9 6 6 6-6"/>
        </svg>
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute left-0 right-0 top-full z-50 bg-white border border-dior-gray-300 border-t-0 shadow-lg max-h-72 overflow-y-auto">
          {/* Empty / root option */}
          <button type="button" onClick={() => pick('')}
            className={`w-full text-left px-3 py-2.5 font-body text-sm transition-colors ${
              value === '' ? 'bg-dior-black text-white' : 'text-dior-gray-500 hover:bg-dior-gray-50'
            }`}>
            {placeholder}
          </button>

          {/* Indented options */}
          {options.map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => pick(opt.id)}
              className={`w-full text-left py-2.5 font-body text-sm transition-colors flex items-center gap-2 ${
                value === opt.id ? 'bg-dior-black text-white' : 'text-dior-black hover:bg-dior-gray-50'
              }`}
              style={{ paddingLeft: `${12 + opt.depth * INDENT}px` }}>
              {/* Visual depth indicator */}
              {opt.depth > 0 && (
                <span className={`shrink-0 ${value === opt.id ? 'text-white/60' : 'text-dior-gray-300'}`}>
                  {'└'}
                </span>
              )}
              {opt.depth === 0 && (
                <span className={`shrink-0 font-medium ${value === opt.id ? 'text-white' : 'text-dior-black'}`}>
                  ▸
                </span>
              )}
              <span className={opt.depth === 0 ? 'font-medium' : ''}>{opt.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
