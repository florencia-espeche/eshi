'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'

export interface HeroSlide {
  key: string
  image: string
  video?: string | null
  eyebrow: string | null
  title: string | null
  href?: string | null
  cta?: string | null
}

// Slider central de la Home: deslizable con el dedo, flechas, puntos y avance automatico cada 5 segundos.
export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const n = slides.length

  const goTo = (i: number) => {
    const el = ref.current
    if (!el) return
    const k = (i + n) % n
    el.scrollTo({ left: k * el.clientWidth, behavior: 'smooth' })
    setIdx(k)
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onScroll = () => setIdx(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (paused || n < 2) return
    const t = setInterval(() => {
      const el = ref.current
      if (!el) return
      const next = (Math.round(el.scrollLeft / Math.max(1, el.clientWidth)) + 1) % n
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' })
    }, 5000)
    return () => clearInterval(t)
  }, [paused, n])

  if (n === 0) return null
  const arrow = 'absolute top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-dior-black hover:bg-white md:flex'

  return (
    <div className="relative h-full w-full overflow-hidden bg-dior-black"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onTouchStart={() => setPaused(true)}>
      <div ref={ref} className="no-scrollbar flex h-full w-full snap-x snap-mandatory overflow-x-auto">
        {slides.map((s, i) => (
          <div key={s.key} className="relative h-full w-full shrink-0 snap-start">
            {s.video
              ? <video autoPlay muted loop playsInline poster={s.image} className="absolute inset-0 h-full w-full object-cover"><source src={s.video} type="video/mp4" /></video>
              : <Image src={s.image} alt={s.title ?? ''} fill priority={i === 0} className="object-cover" sizes="(max-width: 768px) 100vw, 55vw" />}
            <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/15 to-transparent" />
            <div className="absolute inset-0 flex flex-col items-start justify-center px-6 text-white md:px-12">
              {s.eyebrow && <p className="mb-1 text-[12px] font-semibold md:mb-2 md:text-[16px]">{s.eyebrow}</p>}
              {s.title && <h2 className="max-w-[14ch] text-[26px] font-extrabold leading-[1.05] md:text-[52px]">{s.title}</h2>}
              {s.href && s.cta && (
                <Link href={s.href}
                  className="mt-3 inline-flex border border-dior-black bg-white px-5 py-2 text-[12px] font-semibold uppercase text-dior-black hover:bg-dior-gray-100 md:mt-6 md:px-8 md:py-2.5 md:text-[14px]">
                  {s.cta}
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>

      {n > 1 && (
        <>
          <button type="button" aria-label="Previous" onClick={() => goTo(idx - 1)} className={`${arrow} left-2`}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
          </button>
          <button type="button" aria-label="Next" onClick={() => goTo(idx + 1)} className={`${arrow} right-2`}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
          </button>
          <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center gap-2">
            {slides.map((s, i) => (
              <button key={s.key} type="button" aria-label={`${i + 1}/${n}`} onClick={() => goTo(i)}
                className={`h-2 rounded-full transition-all ${i === idx ? 'w-6 bg-white' : 'w-2 bg-white/60'}`} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
