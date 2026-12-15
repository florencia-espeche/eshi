'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useCartStore } from '@/store/cart'
import { useMounted } from '@/hooks/useMounted'
import { useFormatPrice } from '@/hooks/useFormatPrice'
import { translateColor } from '@/lib/color-translations'
import { pick4 } from '@/i18n/pick'

interface Props { lang: string }

export function MiniCart({ lang }: Props) {
  const formatPrice = useFormatPrice()
  const items      = useCartStore(s => s.items)
  const removeItem = useCartStore(s => s.removeItem)
  const openCart   = useCartStore(s => s.openCart)
  const mounted    = useMounted()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Compute derived values outside selector
  const itemCount = items.reduce((n, i) => n + i.quantity, 0)
  const subtotal  = items.reduce((s, i) => s + i.price * i.quantity, 0)

  // Close on click outside
  useEffect(() => {
    const fn = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [])

  // Close on Escape
  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [])

  const count = mounted ? itemCount : 0

  return (
    <div ref={ref} className="relative">
      {/* Cart icon button */}
      <button
        onClick={() => setOpen(o => !o)}
        className="relative p-1 text-dior-gray-600 hover:text-dior-black transition-colors"
        aria-label={pick4(lang, 'Bolsa', 'Cart', 'Panier', 'Carrello')}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
          <line x1="3" y1="6" x2="21" y2="6"/>
          <path d="M16 10a4 4 0 0 1-8 0"/>
        </svg>
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-[14px] h-[14px] bg-dior-black text-white text-[8px] flex items-center justify-center rounded-full leading-none">
            {count}
          </span>
        )}
      </button>

      {/* Mini-cart dropdown */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-32px)] bg-white border border-dior-gray-200 shadow-2xl z-50"
          style={{ animation: 'hdrPanel 0.2s ease both' }}>

          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-dior-gray-100">
            <p className="label-dior text-[10px] tracking-[0.2em]">
              {pick4(lang, 'MI BOLSA', 'MY BAG', 'MON PANIER', 'IL MIO CARRELLO')}
              {count > 0 && <span className="ml-2 text-dior-gray-400">({count})</span>}
            </p>
            <button onClick={() => setOpen(false)} className="text-dior-gray-400 hover:text-dior-black transition-colors">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M18 6 6 18M6 6l12 12"/>
              </svg>
            </button>
          </div>

          {/* Items */}
          {items.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="mx-auto mb-3 text-dior-gray-300">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 0 1-8 0"/>
              </svg>
              <p className="font-body text-sm text-dior-gray-400">
                {pick4(lang, 'Tu bolsa está vacía', 'Your bag is empty', 'Votre panier est vide', 'Il tuo carrello è vuoto')}
              </p>
              <Link href={`/${lang}/collections`} onClick={() => setOpen(false)}
                className="inline-block mt-4 label-dior text-[10px] border border-dior-gray-300 hover:border-dior-black px-5 py-2 transition-colors">
                {pick4(lang, 'EXPLORAR', 'EXPLORE', 'EXPLORER', 'ESPLORA')}
              </Link>
            </div>
          ) : (
            <>
              {/* Product list - max 3 items */}
              <div className="max-h-72 overflow-y-auto divide-y divide-dior-gray-100" style={{ scrollbarWidth: 'none' } as React.CSSProperties}>
                {items.slice(0, 4).map(item => (
                  <div key={item.variantId} className="flex items-start gap-3 px-5 py-3.5">
                    {/* Image */}
                    <div className="relative w-14 h-18 bg-dior-cream shrink-0 overflow-hidden" style={{ minWidth: '56px', height: '72px' }}>
                      {item.image
                        ? <Image src={item.image} alt={item.name} fill className="object-cover object-top" sizes="56px"/>
                        : <div className="w-full h-full bg-dior-gray-100"/>}
                    </div>
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-display text-[13px] font-light text-dior-black line-clamp-2 leading-snug">{item.name}</p>
                      {(item.size || item.color) && (
                        <p className="font-body text-[11px] text-dior-gray-400 mt-0.5">
                          {[item.size, translateColor(item.color, lang)].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      <div className="flex items-center justify-between mt-1.5">
                        <p className="font-body text-[12px] text-dior-gray-600">{formatPrice(item.price)}</p>
                        <p className="font-body text-[11px] text-dior-gray-400">× {item.quantity}</p>
                      </div>
                    </div>
                    {/* Remove */}
                    <button onClick={() => removeItem(item.id)}
                      className="text-dior-gray-300 hover:text-dior-black transition-colors shrink-0 mt-0.5">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M18 6 6 18M6 6l12 12"/>
                      </svg>
                    </button>
                  </div>
                ))}
                {items.length > 4 && (
                  <p className="px-5 py-2 font-body text-[11px] text-dior-gray-400 text-center">
                    +{items.length - 4} {pick4(lang, 'más', 'more', 'de plus', 'altri')}
                  </p>
                )}
              </div>

              {/* Footer */}
              <div className="px-5 py-4 border-t border-dior-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <span className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em]">
                    {pick4(lang, 'SUBTOTAL', 'SUBTOTAL', 'SOUS-TOTAL', 'SUBTOTALE')}
                  </span>
                  <span className="font-display text-base font-light">{formatPrice(subtotal)}</span>
                </div>
                <div className="space-y-2">
                  <button
                    onClick={() => { setOpen(false); openCart() }}
                    className="w-full border border-dior-black text-dior-black label-dior text-[10px] tracking-[0.2em] py-3 hover:bg-dior-gray-50 transition-colors">
                    {pick4(lang, 'VER BOLSA', 'VIEW BAG', 'VOIR LE PANIER', 'VEDI IL CARRELLO')}
                  </button>
                  <Link
                    href={`/${lang}/checkout`}
                    onClick={() => setOpen(false)}
                    className="block w-full bg-dior-black text-white label-dior text-[10px] tracking-[0.2em] py-3 text-center hover:bg-dior-gray-800 transition-colors">
                    {pick4(lang, 'FINALIZAR COMPRA', 'CHECKOUT', 'PASSER LA COMMANDE', 'PROCEDI ALL\'ACQUISTO')}
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
