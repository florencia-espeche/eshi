'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { locales, type Locale } from '@/i18n/config'
import { Flag, LANG_NAMES } from '@/components/ui/Flag'

// Menú de idioma con banderas. En el encabezado muestra solo la bandera del idioma actual y al tocarla se abre la lista.
// variant="list" muestra la lista abierta (para el cajón del celular).
export function LangSwitcher({ currentLang, variant = 'menu' }: { currentLang: Locale; variant?: 'menu' | 'list' }) {
  const pathname = usePathname() || '/'
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Reemplaza el prefijo de idioma de la ruta actual
  const getHref = (lang: Locale) => {
    const segments = pathname.split('/')
    segments[1] = lang
    return segments.join('/') || `/${lang}`
  }

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent | TouchEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const items = (locales as readonly Locale[]).map(lang => {
    const active = currentLang === lang
    return (
      <Link
        key={lang}
        href={getHref(lang)}
        hrefLang={lang}
        onClick={() => setOpen(false)}
        aria-current={active ? 'true' : undefined}
        className={`flex items-center gap-3 px-4 py-2.5 text-[13px] hover:bg-dior-gray-50 ${active ? 'font-semibold text-dior-black' : 'text-dior-gray-600'}`}>
        <Flag lang={lang} />
        <span className="flex-1">{LANG_NAMES[lang]}</span>
        {active && <span aria-hidden="true">✓</span>}
      </Link>
    )
  })

  if (variant === 'list') return <div className="-mx-4">{items}</div>

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={LANG_NAMES[currentLang]}
        title={LANG_NAMES[currentLang]}
        className="flex items-center gap-1.5 rounded p-1.5 hover:bg-dior-gray-50">
        <Flag lang={currentLang} className="h-[15px] w-[22px]" />
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"
          className={`text-dior-gray-500 transition-transform ${open ? 'rotate-180' : ''}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-1 min-w-[170px] border border-dior-gray-200 bg-white py-1 shadow-md">
          {items}
        </div>
      )}
    </div>
  )
}
