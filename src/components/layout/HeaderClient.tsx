'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useSession, signOut } from 'next-auth/react'
import { useCartStore } from '@/store/cart'
import { useMounted } from '@/hooks/useMounted'
import { LangSwitcher } from '@/components/ui/LangSwitcher'
import { useMenuOpen } from '@/components/MenuContext'
import type { CategoryWithChildren } from '@/lib/categories'
import { SmartSearch } from './SmartSearch'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'
import { MiniCart } from '@/components/cart/MiniCart'
import { getMenuCards } from '@/lib/categories'
import { DEFAULT_SITE_NAME } from '@/lib/site-name'
import { resolveBrand } from '@/lib/resolve-brand'

function VideoCard({ card, lang, onClose, siteName }: { card: any; lang: string; onClose: () => void; siteName: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    const v = ref.current; if (!v) return
    v.play().catch(() => {})
    const p = () => setPaused(true); const pl = () => setPaused(false)
    v.addEventListener('pause', p); v.addEventListener('play', pl)
    return () => { v.removeEventListener('pause', p); v.removeEventListener('play', pl) }
  }, [card.src])
  const toggle = (e: React.MouseEvent) => { e.preventDefault(); e.stopPropagation(); paused ? ref.current?.play() : ref.current?.pause() }
  const href = card.href?.startsWith('/') ? `/${lang}${card.href}` : (card.href ?? '#')
  return (
    <Link href={href} onClick={onClose} className="relative block w-full h-full overflow-hidden group">
      <video ref={ref} src={card.src} poster={card.poster ?? undefined} autoPlay muted loop playsInline
        className="absolute inset-0 w-full h-full object-cover"/>
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"/>
      <button onClick={toggle}
        className="absolute bottom-3 left-3 w-7 h-7 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center hover:bg-white/35 transition-colors z-10">
        {paused
          ? <svg width="8" height="9" viewBox="0 0 8 9" fill="white"><polygon points="1,0.5 7.5,4.5 1,8.5"/></svg>
          : <svg width="7" height="8" viewBox="0 0 7 8" fill="white"><rect x="0.5" y="0.5" width="2" height="7" rx="0.4"/><rect x="4" y="0.5" width="2" height="7" rx="0.4"/></svg>}
      </button>
      {card.label && (
        <span className="absolute bottom-3 right-3 font-body text-white text-[13px] font-light underline underline-offset-2 decoration-white/50 group-hover:decoration-white transition-all leading-tight max-w-[140px] text-right">
          {resolveBrand(card.label, siteName)}
        </span>
      )}
    </Link>
  )
}

function ImgCard({ card, lang, onClose, siteName }: { card: any; lang: string; onClose: () => void; siteName: string }) {
  const href = card.href?.startsWith('/') ? `/${lang}${card.href}` : (card.href ?? '#')
  return (
    <Link href={href} onClick={onClose} className="relative block w-full h-full overflow-hidden group">
      <Image src={card.src} alt={card.label ?? ''} fill
        className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
        sizes="320px"/>
      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent"/>
      {card.label && (
        <span className="absolute bottom-3 right-3 font-body text-white text-[13px] font-light underline underline-offset-2 decoration-white/50 group-hover:decoration-white transition-all leading-tight max-w-[140px] text-right">
          {resolveBrand(card.label, siteName)}
        </span>
      )}
    </Link>
  )
}

function MediaGrid({ cards, lang, onClose, siteName }: { cards: any[]; lang: string; onClose: () => void; siteName: string }) {
  const c = [...cards]
  while (c.length < 4) c.push(null)
  return (
    <div className="w-full h-full grid grid-cols-2 grid-rows-2" style={{ gap: '3px', background: '#e5e5e5' }}>
      {c.slice(0, 4).map((card, i) => (
        <div key={i} className="relative overflow-hidden bg-dior-gray-100">
          {card && (card.type === 'video'
            ? <VideoCard card={card} lang={lang} onClose={onClose} siteName={siteName}/>
            : <ImgCard   card={card} lang={lang} onClose={onClose} siteName={siteName}/>
          )}
        </div>
      ))}
    </div>
  )
}

let _k = 0
function Slide({ children, dir }: { children: React.ReactNode; dir: 'r' | 'l' }) {
  _k++
  return (
    <div key={_k} style={{ animation: `hdrSlide${dir === 'r' ? 'R' : 'L'} 0.22s cubic-bezier(0.16,1,0.3,1) both` }}>
      {children}
    </div>
  )
}

function ScrollableNav({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [canUp,   setCanUp]   = useState(false)
  const [canDown, setCanDown] = useState(false)

  const check = () => {
    const el = ref.current; if (!el) return
    setCanUp(el.scrollTop > 5)
    setCanDown(el.scrollTop + el.clientHeight < el.scrollHeight - 5)
  }

  useEffect(() => {
    const el = ref.current; if (!el) return
    const t = setTimeout(check, 50)
    el.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    return () => { clearTimeout(t); el.removeEventListener('scroll', check); window.removeEventListener('resize', check) }
  }, [children])

  const scroll = (dir: 'up' | 'down') => {
    ref.current?.scrollBy({ top: dir === 'up' ? -160 : 160, behavior: 'smooth' })
  }

  return (
    <>
      {/* Mobile: no internal scroll, outer panel scrolls */}
      <div className="sm:hidden">{children}</div>

      {/* Desktop: internal scroll with fashion buttons */}
      <div className="hidden sm:flex relative flex-1 flex-col min-h-0">
        {canUp && (
          <button onClick={() => scroll('up')}
            className="absolute top-0 left-0 right-0 z-20 flex justify-center items-center pointer-events-auto"
            style={{ height: '36px', background: 'linear-gradient(to bottom, #f5f4f1 60%, transparent)' }}>
            <span className="flex flex-col items-center gap-0.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-dior-black">
                <path d="m18 15-6-6-6 6"/>
              </svg>
              <span className="label-dior text-[7px] text-dior-gray-500 tracking-[0.2em]">DESPLAZAR</span>
            </span>
          </button>
        )}
        <div ref={ref} className="flex-1 overflow-y-auto overscroll-contain"
          style={{ scrollbarWidth: 'none' } as React.CSSProperties}>
          {children}
        </div>
        {canDown && (
          <button onClick={() => scroll('down')}
            className="absolute bottom-0 left-0 right-0 z-20 flex justify-center items-center pointer-events-auto"
            style={{ height: '36px', background: 'linear-gradient(to top, #f5f4f1 60%, transparent)' }}>
            <span className="flex flex-col items-center gap-0.5">
              <span className="label-dior text-[7px] text-dior-gray-500 tracking-[0.2em]">DESPLAZAR</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-dior-black">
                <path d="m6 9 6 6 6-6"/>
              </svg>
            </span>
          </button>
        )}
      </div>
    </>
  )
}

export function HeaderClient({
  categories, lang, dict, siteName = DEFAULT_SITE_NAME,
}: {
  categories: CategoryWithChildren[]
  lang: Locale
  dict: Dictionary['nav']
  siteName?: string
}) {
  const [open,  setOpen]  = useState(false)
  const { setMenuOpen }   = useMenuOpen()

  const setOpenAndSync = useCallback((v: boolean) => {
    setOpen(v); setMenuOpen(v)
  }, [setMenuOpen])

  const [depth, setDepth] = useState(0)
  const [dir,   setDir]   = useState<'r' | 'l'>('r')
  const [root,  setRoot]  = useState<CategoryWithChildren | null>(null)
  const [sub,   setSub]   = useState<CategoryWithChildren | null>(null)
  const [stack, setStack] = useState<CategoryWithChildren[]>([])
  const [srch,  setSrch]  = useState(false)
  const [query, setQuery] = useState('')
  const { data: session } = useSession()

  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpenAndSync(false); setSrch(false) } }
    window.addEventListener('keydown', fn); return () => window.removeEventListener('keydown', fn)
  }, [])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  const closeAll = useCallback(() => {
    setOpenAndSync(false); setDepth(0); setRoot(null); setSub(null); setStack([])
  }, [setOpenAndSync])

  const goBack = useCallback(() => {
    setDir('l')
    setStack(prev => {
      const next = prev.slice(0, -1)
      if (next.length === 0) { setSub(null); setRoot(null); setDepth(0) }
      else if (next.length === 1) { setSub(null); setRoot(next[0]); setDepth(1) }
      else { setSub(next[next.length - 1]); setDepth(next.length) }
      return next
    })
  }, [])

  const goRoot = useCallback((c: CategoryWithChildren) => {
    setDir('r'); setRoot(c); setSub(null); setDepth(1); setStack([c])
  }, [])

  const goSub = useCallback((c: CategoryWithChildren) => {
    setDir('r'); setSub(c); setDepth(prev => prev + 1); setStack(prev => [...prev, c])
  }, [])

  const displayCards = (() => {
    for (let i = stack.length - 1; i >= 0; i--) {
      const cards = getMenuCards(stack[i], lang)
      if (cards.length > 0) return cards
    }
    return []
  })()

  const backLabel       = stack.length > 0 ? stack[stack.length - 1].name : ''
  const currentNode     = stack.length > 0 ? stack[stack.length - 1] : null
  const mainChildren    = currentNode?.children ?? root?.children ?? []
  const highlightItems  = depth === 1 ? mainChildren.filter(c => c.children.length === 0).slice(-3) : []
  const primaryChildren = depth === 1 ? mainChildren.filter(c => !highlightItems.includes(c)) : mainChildren
  const l = (path: string) => `/${lang}${path}`

  return (
    <>
      {/* Header bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-dior-gray-200" style={{ height: '56px' }}>
        <div className="relative flex items-center justify-between h-full px-3 sm:px-6 md:px-8">

          {/* Hamburger */}
          <button onClick={() => open ? closeAll() : setOpenAndSync(true)}
            className="flex flex-col justify-center gap-[5px] w-7 h-7 shrink-0 z-10" aria-expanded={open}>
            <span className={`block h-px bg-dior-black transition-all duration-300 origin-center ${open ? 'rotate-45 translate-y-[7px] w-5' : 'w-5'}`}/>
            <span className={`block h-px bg-dior-black transition-all duration-300 ${open ? 'opacity-0 w-5' : 'w-[14px]'}`}/>
            <span className={`block h-px bg-dior-black transition-all duration-300 origin-center ${open ? '-rotate-45 -translate-y-[7px] w-5' : 'w-5'}`}/>
          </button>

          {/* Logo — long names are nudged left so the wide letter-spacing
              doesn't run into the language switcher and icons on the right */}
          <Link href={l('/')} onClick={closeAll}
            style={siteName.length > 4 ? { marginLeft: '-80px' } : undefined}
            className="absolute left-1/2 -translate-x-1/2 font-display text-base sm:text-lg tracking-[0.35em] sm:tracking-[0.4em] text-dior-black hover:opacity-70 transition-opacity select-none whitespace-nowrap uppercase">
            {siteName}
          </Link>

          {/* Right icons */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            <div className="hidden sm:block"><LangSwitcher currentLang={lang}/></div>
            <Link href={lang === 'en' ? '/es' : '/en'}
              className="sm:hidden font-body text-[11px] text-dior-gray-500 hover:text-dior-black transition-colors tracking-widest shrink-0">
              {lang === 'en' ? 'ES' : 'EN'}
            </Link>
            <button onClick={() => { setSrch(v => !v); closeAll() }} aria-label="Search"
              className="p-1 text-dior-gray-600 hover:text-dior-black transition-colors">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
            </button>
            {session ? (
              <div className="relative group">
                <Link href={l('/account')} className="p-1 text-dior-gray-600 hover:text-dior-black transition-colors block">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                  </svg>
                </Link>
                <div className="absolute right-0 top-full pt-2 hidden group-hover:block z-50">
                  <div className="bg-white border border-dior-gray-200 shadow-sm py-1 min-w-[160px]">
                    <Link href={l('/account')}          className="block px-4 py-2.5 label-dior text-[9px] hover:bg-dior-gray-50">{dict.myAccount}</Link>
                    <Link href={l('/account/orders')}   className="block px-4 py-2.5 label-dior text-[9px] hover:bg-dior-gray-50">{dict.myOrders}</Link>
                    <Link href={l('/account/wishlist')} className="block px-4 py-2.5 label-dior text-[9px] hover:bg-dior-gray-50">{dict.wishlist}</Link>
                    <button onClick={() => signOut({ redirect: false }).then(() => { window.location.href = `/${lang}/` })} className="block w-full text-left px-4 py-2.5 label-dior text-[9px] hover:bg-dior-gray-50">{dict.signOut}</button>
                  </div>
                </div>
              </div>
            ) : (
              <Link href={l('/auth/login')} className="p-1 text-dior-gray-600 hover:text-dior-black transition-colors">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                </svg>
              </Link>
            )}
            <MiniCart lang={lang}/>
          </div>
        </div>

        {/* Search overlay */}
        {srch && (
          <div className="fixed inset-x-0 bg-white z-50 shadow-lg flex flex-col"
            style={{ top: '56px', maxHeight: 'calc(100vh - 56px)', animation: 'hdrPanel 0.25s ease both' }}>
            <SmartSearch lang={lang} placeholder={dict.search} closeLabel={dict.close}
              onClose={() => { setSrch(false); setQuery('') }}/>
          </div>
        )}
      </header>

      {/* Backdrop */}
      {open && (
        <div className="fixed inset-0 z-30 bg-[rgba(40,38,35,0.55)] backdrop-blur-[1px] sm:bg-[rgba(40,38,35,0.96)] sm:backdrop-blur-[14px]" onClick={closeAll}
          style={{ top: '56px', animation: 'hdrFade 0.25s ease both' }}/>
      )}

      {/* Mega-menu */}
      {open && (
        <div className="fixed z-40" style={{ top: '56px', left: '16px', width: 'min(880px, calc(100vw - 32px))', animation: 'hdrPanel 0.28s cubic-bezier(0.16,1,0.3,1) both' }}>
          <div className="flex flex-col sm:flex-row max-h-[min(calc(100vh-80px),640px)] overflow-y-auto sm:max-h-none sm:h-[calc(100vh-72px)] sm:overflow-y-hidden"
            style={{ borderRadius: '8px', boxShadow: '0 8px 40px rgba(0,0,0,0.18)', border: '1px solid rgba(0,0,0,0.08)', background: '#f5f4f1', overflowX: 'hidden', scrollbarWidth: 'none' as any }}>

            {/* Left panel */}
            <div className="flex flex-col shrink-0" style={{ width: 'min(340px, 100%)', background: '#f5f4f1', flex: '0 0 auto' }}>

              {/* Top bar */}
              <div className="flex items-center shrink-0 px-6" style={{ height: '56px' }}>
                {depth === 0 ? (
                  <button onClick={closeAll} className="flex items-center gap-2 group">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 6 6 18M6 6l12 12"/></svg>
                    <span className="font-body text-[13px] text-dior-black group-hover:text-dior-gray-500 transition-colors">{dict.close}</span>
                  </button>
                ) : (
                  <button onClick={goBack} className="flex items-center gap-2 group">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m15 18-6-6 6-6"/></svg>
                    <span className="font-body text-[13px] text-dior-black font-medium group-hover:text-dior-gray-500 transition-colors truncate" style={{ maxWidth: '240px' }}>{resolveBrand(backLabel, siteName)}</span>
                  </button>
                )}
              </div>

              <div className="h-px bg-dior-gray-200 shrink-0"/>

              {/* Scrollable nav */}
              <ScrollableNav>
                {depth === 0 && (
                  <Slide dir={dir}>
                    <ul className="py-3">
                      {categories.map(cat => (
                        <li key={cat.id}>
                          <button onClick={() => goRoot(cat)}
                            className="w-full flex items-center justify-between px-6 py-[7px] hover:bg-white/60 transition-colors group text-left">
                            <span className="font-body text-[15px] text-dior-black group-hover:text-dior-gray-500 transition-colors">{resolveBrand(cat.name, siteName)}</span>
                            <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-dior-gray-400 shrink-0"><path d="m9 18 6-6-6-6"/></svg>
                          </button>
                        </li>
                      ))}
                    </ul>
                    <div className="mx-6 mt-1 pt-3 border-t border-dior-gray-200 pb-4">
                      {session ? (
                        <>
                          <Link href={l('/account')}          onClick={closeAll} className="block py-1.5 label-dior text-[9px] text-dior-gray-500 hover:text-dior-black transition-colors">{dict.myAccount}</Link>
                          <Link href={l('/account/orders')}   onClick={closeAll} className="block py-1.5 label-dior text-[9px] text-dior-gray-500 hover:text-dior-black transition-colors">{dict.myOrders}</Link>
                          <Link href={l('/account/wishlist')} onClick={closeAll} className="block py-1.5 label-dior text-[9px] text-dior-gray-500 hover:text-dior-black transition-colors">{dict.wishlist}</Link>
                          <button onClick={() => { signOut({ redirect: false }).then(() => { window.location.href = `/${lang}/` }); closeAll() }} className="block py-1.5 label-dior text-[9px] text-dior-gray-500 hover:text-dior-black transition-colors">{dict.signOut}</button>
                        </>
                      ) : (
                        <>
                          <Link href={l('/auth/login')}    onClick={closeAll} className="block py-1.5 label-dior text-[9px] text-dior-gray-500 hover:text-dior-black transition-colors">{dict.signIn}</Link>
                          <Link href={l('/auth/register')} onClick={closeAll} className="block py-1.5 label-dior text-[9px] text-dior-gray-500 hover:text-dior-black transition-colors">{dict.createAccount}</Link>
                        </>
                      )}
                      <div className="sm:hidden mt-3 pt-3 border-t border-dior-gray-200">
                        <p className="label-dior text-[8px] text-dior-gray-400 tracking-[0.2em] mb-2">IDIOMA</p>
                        <LangSwitcher currentLang={lang}/>
                      </div>
                    </div>
                  </Slide>
                )}

                {depth >= 1 && currentNode && (
                  <Slide dir={dir}>
                    <Link href={l(`/collections/${currentNode.slug}`)} onClick={closeAll}
                      className="flex items-center px-6 py-[9px] font-body text-[15px] text-dior-black hover:bg-white/60 hover:text-dior-gray-500 transition-colors">
                      {dict.explore} {resolveBrand(currentNode.name, siteName)}
                    </Link>
                    <div className="h-px bg-dior-gray-200 mx-0"/>
                    <ul className="py-2">
                      {currentNode.children.map(child => (
                        <li key={child.id}>
                          {child.children.length > 0 ? (
                            <button onClick={() => goSub(child)}
                              className="w-full flex items-center justify-between px-6 py-[7px] hover:bg-white/60 transition-colors group text-left">
                              <span className="font-body text-[15px] text-dior-black group-hover:text-dior-gray-500 transition-colors">{resolveBrand(child.name, siteName)}</span>
                              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-dior-gray-400 shrink-0"><path d="m9 18 6-6-6-6"/></svg>
                            </button>
                          ) : (
                            <Link href={l(`/collections/${child.slug}`)} onClick={closeAll}
                              className="flex items-center px-6 py-[7px] font-body text-[15px] text-dior-black hover:bg-white/60 hover:text-dior-gray-500 transition-colors">
                              {child.name}
                            </Link>
                          )}
                        </li>
                      ))}
                    </ul>
                    {depth === 1 && highlightItems.length > 0 && (
                      <div className="px-6 pt-4 pb-5 border-t border-dior-gray-200">
                        <p className="font-body text-[13px] text-dior-gray-400 mb-3">Highlights</p>
                        {highlightItems.map(item => (
                          <Link key={item.id} href={l(`/collections/${item.slug}`)} onClick={closeAll}
                            className="block py-[9px] font-body text-[15px] text-dior-black hover:text-dior-gray-500 transition-colors">
                            {item.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </Slide>
                )}
              </ScrollableNav>
            </div>

            {/* Right panel: cards */}
            {displayCards.length > 0 && depth > 0 ? (
              <>
                <div className="hidden sm:block flex-1 overflow-hidden"
                  style={{ borderRadius: '0 7px 7px 0', minWidth: '300px', transition: 'opacity 0.35s ease' }}>
                  <MediaGrid cards={displayCards} lang={lang} onClose={closeAll} siteName={siteName}/>
                </div>
                <div className="sm:hidden border-t border-dior-gray-200">
                  <div style={{ aspectRatio: '16/9' }}>
                    <MediaGrid cards={displayCards} lang={lang} onClose={closeAll} siteName={siteName}/>
                  </div>
                </div>
              </>
            ) : (
              <div className="hidden sm:block flex-1 overflow-hidden"
                style={{ borderRadius: '0 7px 7px 0', minWidth: '300px', background: '#f5f4f1', opacity: depth > 0 ? 1 : 0 }}/>
            )}
          </div>
        </div>
      )}
    </>
  )
}
