'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Image from 'next/image'
import { ImageLightbox } from './ImageLightbox'
import { pick4 } from '@/i18n/pick'

interface ProductImage {
  id: string; url: string; alt: string | null; color: string | null; position: number; videoUrl?: string | null
}


function VideoSlot({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  return (
    <div className="relative w-full bg-dior-black overflow-hidden" style={{ aspectRatio: '3/4' }}>
      <video ref={ref} src={src} poster={poster || undefined} playsInline loop
        className="absolute inset-0 w-full h-full object-cover"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}/>
      <button onClick={() => playing ? ref.current?.pause() : ref.current?.play()}
        className="absolute inset-0 flex items-center justify-center group">
        {!playing && (
          <div className="w-16 h-16 rounded-full bg-white/20 border border-white/40 flex items-center justify-center group-hover:bg-white/30 transition-colors">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="white"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          </div>
        )}
      </button>
      <span className="absolute top-3 left-3 label-dior text-[8px] bg-dior-black/70 text-white px-2 py-1 tracking-[0.15em]">VIDEO</span>
    </div>
  )
}

function Thumb({ img, active, onClick }: { img: ProductImage; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className={`relative overflow-hidden bg-dior-cream w-full transition-all ${active ? 'ring-1 ring-dior-black' : 'opacity-50 hover:opacity-80'}`}
      style={{ aspectRatio: '3/4' }}>
      <Image src={img.url || 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=200&q=60'}
        alt={img.alt ?? ''} fill className="object-cover" sizes="64px"/>
      {img.videoUrl && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="white"><polygon points="5 3 19 12 5 21 5 3"/></svg>
        </div>
      )}
    </button>
  )
}

const ZOOM = 2.5

export function ProductGallery({ images, selectedColor, lang = 'en' }: {
  images: ProductImage[]; colors: string[]; selectedColor: string; onColorChange: (c: string) => void; lang?: string
}) {
  const [activeIdx,   setActiveIdx]   = useState(0)
  const [isHovering,  setIsHovering]  = useState(false)
  const [bgPos,       setBgPos]       = useState({ x: 50, y: 50 })
  const [viewerOpen,  setViewerOpen]  = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const colorImages = images.filter(img => img.color === selectedColor).sort((a, b) => a.position - b.position)
  useEffect(() => { setActiveIdx(0); setIsHovering(false) }, [selectedColor])

  const main    = colorImages[activeIdx] ?? colorImages[0]
  const isVideo = !!main?.videoUrl
  // Posición para el contador "2/5" (nunca más allá de la última imagen)
  const shownIdx = Math.min(activeIdx, Math.max(0, colorImages.length - 1))

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isVideo || !containerRef.current) return
    const r = containerRef.current.getBoundingClientRect()
    setBgPos({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
  }

  return (
    <>
      <div className="flex gap-3">
        {colorImages.length > 1 && (
          <div className="hidden md:flex flex-col gap-2 w-16 shrink-0">
            {colorImages.map((img, i) => (
              <Thumb key={img.id} img={img} active={activeIdx === i} onClick={() => setActiveIdx(i)}/>
            ))}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="relative">
          {isVideo ? (
            <VideoSlot src={main.videoUrl!} poster={main.url}/>
          ) : (
            <div ref={containerRef}
              className="relative w-full bg-dior-cream overflow-hidden"
              style={{ aspectRatio: '3/4', cursor: isHovering ? 'crosshair' : 'default' }}
              onMouseEnter={() => { if (!isVideo && window.matchMedia('(hover: hover)').matches) setIsHovering(true) }}
              onMouseLeave={() => setIsHovering(false)}
              onMouseMove={handleMouseMove}
              onClick={() => { if (window.innerWidth < 768 && main) setViewerOpen(true) }}>
              {main && !isHovering && (
                <Image key={main.url} src={main.url} alt={main.alt ?? ''} fill priority
                  className="object-cover object-top" sizes="(max-width:768px) 100vw,45vw"/>
              )}
              {main && isHovering && (
                <div className="absolute inset-0" style={{
                  backgroundImage: `url(${main.url})`,
                  backgroundSize: `${ZOOM * 100}%`,
                  backgroundPosition: `${bgPos.x}% ${bgPos.y}%`,
                  backgroundRepeat: 'no-repeat',
                }}/>
              )}
            </div>
          )}

          {/* Contador "2/5" sobre la foto, solo en el celular (en pantallas grandes las miniaturas ya se ven al costado).
              Se arma con las imágenes del color elegido, así que sirve para cualquier cantidad. No estorba a los toques. */}
          {colorImages.length > 1 && (
            <div role="status"
              aria-label={`${pick4(lang, 'Imagen', 'Image', 'Image', 'Immagine')} ${shownIdx + 1} ${pick4(lang, 'de', 'of', 'sur', 'di')} ${colorImages.length}`}
              className="md:hidden pointer-events-none absolute bottom-3 right-3 z-10 rounded-full bg-black/60 px-2.5 py-1 font-body text-[12px] font-semibold tracking-wide text-white tabular-nums">
              {shownIdx + 1}/{colorImages.length}
            </div>
          )}
          </div>

          {colorImages.length > 1 && (
            <div className="flex gap-2 mt-3 md:hidden overflow-x-auto pb-1">
              {colorImages.map((img, i) => (
                <div key={img.id} className="w-14 shrink-0">
                  <Thumb img={img} active={activeIdx === i} onClick={() => setActiveIdx(i)}/>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {viewerOpen && (
        <ImageLightbox lang={lang} images={colorImages} startId={main?.id}
          onClose={(id) => {
            const k = colorImages.findIndex(i => i.id === id)
            if (k >= 0) setActiveIdx(k)
            setViewerOpen(false)
          }}/>
      )}
    </>
  )
}
