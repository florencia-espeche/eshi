'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useFormatPrice } from '@/hooks/useFormatPrice'
import { pick4 } from '@/i18n/pick'

interface Product {
  id: string; name: string; slug: string; price: number
  images: { url: string }[]
}

interface Props { products: Product[]; lang: string; title: string; subtitle?: string }

function useVisible() {
  const [v, setV] = useState(4)
  useEffect(() => {
    const fn = () => setV(window.innerWidth < 640 ? 2 : window.innerWidth < 1024 ? 3 : 4)
    fn(); window.addEventListener('resize', fn); return () => window.removeEventListener('resize', fn)
  }, [])
  return v
}

export function RelatedProductsCarousel({ products, lang, title, subtitle }: Props) {
  const formatPrice = useFormatPrice()
  const [idx,      setIdx]      = useState(0)
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef<number | null>(null)
  const trackRef  = useRef<HTMLDivElement>(null)
  const visible   = useVisible()
  const total     = products.length

  // Circular navigation
  const prev = useCallback(() => setIdx(i => (i - 1 + total) % total), [total])
  const next = useCallback(() => setIdx(i => (i + 1) % total), [total])

  useEffect(() => { setIdx(i => i % total) }, [visible, total])

  // Drag / swipe
  const onDragStart = (x: number) => { dragStart.current = x; setDragging(false) }
  const onDragMove  = (x: number) => { if (dragStart.current !== null && Math.abs(x - dragStart.current) > 5) setDragging(true) }
  const onDragEnd   = (x: number) => {
    if (dragStart.current === null) return
    const delta = dragStart.current - x
    if (Math.abs(delta) > 40) delta > 0 ? next() : prev()
    dragStart.current = null
    setTimeout(() => setDragging(false), 0)
  }

  const cardWidthPct = 100 / visible
  // Arrow top = 50% of image height. Image aspect = 3/4, so image height = cardWidth * 0.75 / 2
  const arrowTop = `calc(${(cardWidthPct * 0.75) / 2}% - 32px)`

  // Build visible window wrapping around
  const displayed = Array.from({ length: visible }, (_, i) => products[(idx + i) % total])

  return (
    <section className="border-t border-dior-gray-200 pt-14 pb-20">
      <div className="px-6 md:px-10 lg:px-16 max-w-screen-xl mx-auto mb-8">
        <h2 className="font-display text-3xl font-light">{title}</h2>
        {subtitle && <p className="font-body text-[11px] text-dior-gray-400 mt-1">{subtitle}</p>}
      </div>

      <div className="relative max-w-screen-xl mx-auto px-6 md:px-10 lg:px-16">

        {/* Left arrow */}
        {total > visible && (
          <button onClick={prev} aria-label={pick4(lang, 'Anterior', 'Previous', 'Précédent', 'Precedente')}
            className="absolute left-0 z-10 w-14 h-16 flex items-center justify-center group"
            style={{ top: arrowTop }}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
              className="text-dior-black/70 group-hover:text-dior-black transition-colors drop-shadow-sm">
              <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        )}

        {/* Right arrow */}
        {total > visible && (
          <button onClick={next} aria-label={pick4(lang, 'Siguiente', 'Next', 'Suivant', 'Successivo')}
            className="absolute right-0 z-10 w-14 h-16 flex items-center justify-center group"
            style={{ top: arrowTop }}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
              className="text-dior-black/70 group-hover:text-dior-black transition-colors drop-shadow-sm">
              <path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        )}

        <div className="overflow-hidden">
          <div
            ref={trackRef}
            className="flex"
            onMouseDown={e => onDragStart(e.clientX)}
            onMouseMove={e => onDragMove(e.clientX)}
            onMouseUp={e => onDragEnd(e.clientX)}
            onMouseLeave={e => { if (dragStart.current !== null) onDragEnd(e.clientX) }}
            onTouchStart={e => onDragStart(e.touches[0].clientX)}
            onTouchMove={e => onDragMove(e.touches[0].clientX)}
            onTouchEnd={e => onDragEnd(e.changedTouches[0].clientX)}>
            {displayed.map((p, i) => {
              const img1 = p.images[0]; const img2 = p.images[1]
              return (
                <div key={`${p.id}-${i}`} className="shrink-0 pr-4 transition-all duration-500"
                  style={{ width: `${cardWidthPct}%`, userSelect: 'none' }}>
                  <Link href={`/${lang}/product/${p.slug}`} className="group block"
                    onClick={e => { if (dragging) e.preventDefault() }} draggable={false}>
                    <div className="relative overflow-hidden bg-dior-cream mb-3" style={{ aspectRatio: '3/4' }}>
                      {img1 && <Image src={img1.url} alt={p.name} fill draggable={false}
                        className="object-cover transition-all duration-700 group-hover:scale-[1.04]"
                        sizes="(max-width:640px) 50vw,(max-width:1024px) 33vw,25vw"/>}
                      {img2 && <Image src={img2.url} alt={p.name} fill draggable={false}
                        className="object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                        sizes="(max-width:640px) 50vw,(max-width:1024px) 33vw,25vw"/>}
                    </div>
                    <p className="font-display text-sm font-light text-dior-black mb-0.5 group-hover:opacity-60 transition-opacity line-clamp-2">{p.name}</p>
                    <p className="font-body text-sm text-dior-gray-500">{formatPrice(p.price)}</p>
                  </Link>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Dots */}
      {total > visible && (
        <div className="flex items-center justify-center gap-1.5 mt-8">
          {products.map((_, i) => (
            <button key={i} onClick={() => setIdx(i)}
              className={`transition-all duration-300 rounded-full ${
                i === idx ? 'w-6 h-1 bg-dior-black' : 'w-1 h-1 bg-dior-gray-300 hover:bg-dior-gray-500'
              }`}/>
          ))}
        </div>
      )}
    </section>
  )
}
