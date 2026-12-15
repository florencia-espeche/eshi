'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useSession, signOut } from 'next-auth/react'
import { LangSwitcher } from '@/components/ui/LangSwitcher'
import { useMenuOpen } from '@/components/MenuContext'
import type { CategoryWithChildren } from '@/lib/categories'
import { SmartSearch } from './SmartSearch'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'
import { MiniCart } from '@/components/cart/MiniCart'
import { DEFAULT_SITE_NAME } from '@/lib/site-name'
import { resolveBrand } from '@/lib/resolve-brand'
import { pick4 } from '@/i18n/pick'

export interface MenuPick { key: string; name: string; href: string; image: string | null }

const Icon = {
  search: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>,
  user: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>,
  heart: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" /></svg>,
  menu: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>,
  close: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>,
  chevron: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>,
}

export function HeaderClient({
  categories, images, picks, lang, dict, siteName = DEFAULT_SITE_NAME,
}: {
  categories: CategoryWithChildren[]
  images: Record<string, string>
  picks: Record<string, MenuPick[]>
  lang: Locale
  dict: Dictionary['nav']
  siteName?: string
}) {
  const es = lang === 'es'
  const { setMenuOpen } = useMenuOpen()
  const { data: session } = useSession()
  const [drawer, setDrawer] = useState(false)
  const [srch, setSrch] = useState(false)
  const [open, setOpen] = useState(false)                       // panel grande de categorias (escritorio)
  const [active, setActive] = useState<string | null>(null)   // categoria raiz resaltada: se comparte entre la barra, la lista y los paneles
  const [acc, setAcc] = useState<string | null>(null)          // categoria abierta en el cajon (celular)
  const l = (p: string) => `/${lang}${p}`
  const L = (s: string) => resolveBrand(s, siteName)
  const viewAll = (dict as any).explore ?? (pick4(lang, 'Ver todo', 'View all', 'Tout voir', 'Vedi tutto'))

  const closeAll = useCallback(() => { setDrawer(false); setSrch(false); setOpen(false); setMenuOpen(false) }, [setMenuOpen])
  const openDrawer = () => { setDrawer(true); setMenuOpen(true) }

  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') closeAll() }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [closeAll])
  useEffect(() => {
    document.body.style.overflow = drawer || srch ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [drawer, srch])

  const activeCat = categories.find(c => c.id === active) ?? categories[0] ?? null
  const circle = 'relative block h-[84px] w-[84px] overflow-hidden rounded-full bg-dior-gray-100'

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-dior-gray-200 bg-white" onMouseLeave={() => setOpen(false)}>
        {/* Fila 1: logo, buscador, cuenta, carrito */}
        <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-3 md:h-16 md:gap-6 md:px-6">
          <button onClick={openDrawer} aria-label="Menu" className="-ml-1 p-1 text-dior-black md:hidden">{Icon.menu}</button>

          <Link href={l('/')} onClick={closeAll}
            className="select-none font-display text-[26px] font-extrabold uppercase leading-none tracking-tight text-dior-black md:text-[30px]">
            {siteName}
          </Link>

          <button onClick={() => setSrch(true)} aria-label={dict.search}
            className="mx-auto hidden h-10 max-w-[560px] flex-1 items-center justify-between rounded-full border border-dior-gray-800 pl-5 pr-1 text-left text-[13px] text-dior-gray-500 hover:border-dior-black md:flex">
            <span className="truncate">{dict.search}</span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-dior-black text-white">{Icon.search}</span>
          </button>

          <div className="ml-auto flex items-center gap-1 md:gap-4">
            <button onClick={() => setSrch(true)} aria-label={dict.search} className="p-1.5 text-dior-black md:hidden">{Icon.search}</button>
            <LangSwitcher currentLang={lang} />
            {session ? (
              <div className="group relative">
                <Link href={l('/account')} aria-label={dict.myAccount} className="block p-1.5 text-dior-black">{Icon.user}</Link>
                <div className="absolute right-0 top-full z-50 hidden pt-2 group-hover:block">
                  <div className="min-w-[180px] border border-dior-gray-200 bg-white py-1 shadow-md">
                    <Link href={l('/account')} className="block px-4 py-2.5 text-[13px] hover:bg-dior-gray-50">{dict.myAccount}</Link>
                    <Link href={l('/account/orders')} className="block px-4 py-2.5 text-[13px] hover:bg-dior-gray-50">{dict.myOrders}</Link>
                    <Link href={l('/account/wishlist')} className="block px-4 py-2.5 text-[13px] hover:bg-dior-gray-50">{dict.wishlist}</Link>
                    <Link href={l('/account/addresses')} className="block px-4 py-2.5 text-[13px] hover:bg-dior-gray-50">{pick4(lang, 'Mis direcciones', 'My addresses', 'Mes adresses', 'I miei indirizzi')}</Link>
                    <Link href={l('/account/reviews')} className="block px-4 py-2.5 text-[13px] hover:bg-dior-gray-50">{pick4(lang, 'Mis reseñas', 'My reviews', 'Mes avis', 'Le mie recensioni')}</Link>
                    <Link href={l('/account/profile')} className="block px-4 py-2.5 text-[13px] hover:bg-dior-gray-50">{pick4(lang, 'Mi perfil', 'My profile', 'Mon profil', 'Il mio profilo')}</Link>
                    <Link href={l('/account/profile#newsletter')} className="block px-4 py-2.5 text-[13px] hover:bg-dior-gray-50">{pick4(lang, 'Newsletter', 'Newsletter', 'Newsletter', 'Newsletter')}</Link>
                    <button onClick={() => signOut({ redirect: false }).then(() => { window.location.href = `/${lang}/` })}
                      className="block w-full px-4 py-2.5 text-left text-[13px] hover:bg-dior-gray-50">{dict.signOut}</button>
                  </div>
                </div>
              </div>
            ) : (
              <Link href={l('/auth/login')} aria-label={dict.signIn} className="p-1.5 text-dior-black">{Icon.user}</Link>
            )}
            <Link href={l('/account/wishlist')} aria-label={dict.wishlist} className="hidden p-1.5 text-dior-black sm:block">{Icon.heart}</Link>
            <MiniCart lang={lang} />
          </div>
        </div>

        {/* Fila 2 (escritorio): "Categorias" + barra de categorias. Pasar el mouse por la barra o por la lista de la izquierda
            resalta la misma categoria y cambia los dos paneles de la derecha */}
        <nav className="hidden border-t border-dior-gray-100 md:block" aria-label="Categories">
          <ul className="no-scrollbar mx-auto flex h-11 max-w-[1600px] items-center gap-1 overflow-x-auto px-6">
            <li className="shrink-0">
              <button type="button" onMouseEnter={() => setOpen(true)} onClick={() => setOpen(v => !v)} aria-expanded={open}
                className={`flex items-center gap-1 px-3 py-[10px] text-[13px] font-bold ${open ? 'bg-dior-black text-white' : 'text-dior-black'}`}>
                {pick4(lang, 'Categorías', 'Categories', 'Catégories', 'Categorie')}
                <span className={`transition-transform ${open ? 'rotate-180' : ''}`}>{Icon.chevron}</span>
              </button>
            </li>
            {categories.map(cat => (
              <li key={cat.id} className="shrink-0" onMouseEnter={() => { setActive(cat.id); setOpen(true) }}>
                <Link href={l(`/collections/${cat.slug}`)} onClick={closeAll}
                  className={`block px-3 py-[10px] text-[13px] font-semibold transition-colors ${open && activeCat?.id === cat.id ? 'bg-dior-gray-100 text-dior-black' : 'text-dior-gray-700 hover:text-dior-black'}`}>
                  {L(cat.name)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Panel grande: lista | Comprar por categoria | Para ti */}
        {open && activeCat && (
          <div className="absolute inset-x-0 top-full hidden border-t border-dior-gray-200 bg-white shadow-lg md:block">
            <div className="mx-auto flex max-w-[1600px]" style={{ height: 'min(460px, calc(100vh - 250px))' }}>
              {/* Izquierda: lista vertical de categorias */}
              <ul className="w-[300px] shrink-0 overflow-y-auto py-2" style={{ scrollbarWidth: 'thin' }}>
                {categories.map(cat => (
                  <li key={cat.id} onMouseEnter={() => setActive(cat.id)}>
                    <Link href={l(`/collections/${cat.slug}`)} onClick={closeAll}
                      className={`mx-3 flex items-center justify-between px-3 py-3 text-[14px] ${activeCat.id === cat.id ? 'bg-dior-gray-200 font-semibold text-dior-black' : 'text-dior-gray-700'}`}>
                      <span className="truncate">{L(cat.name)}</span>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-dior-gray-400"><path d="m9 18 6-6-6-6" /></svg>
                    </Link>
                  </li>
                ))}
              </ul>

              {/* Centro: Comprar por categoria */}
              <div className="w-[440px] shrink-0 overflow-y-auto border-l border-dior-gray-200 px-6 py-5" style={{ scrollbarWidth: 'thin' }}>
                <p className="mb-4 flex items-center gap-2 text-[15px] font-bold uppercase text-dior-gold">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" /></svg>
                  {pick4(lang, 'Comprar por categoría', 'Shop by category', 'Acheter par catégorie', 'Acquista per categoria')}
                </p>
                <div className="grid grid-cols-3 gap-x-3 gap-y-4">
                  <Link href={l(`/collections/${activeCat.slug}`)} onClick={closeAll} className="group flex flex-col items-center text-center">
                    <span className={`${circle} flex items-center justify-center`}>
                      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>
                    </span>
                    <span className="mt-2 text-[13px] text-dior-gray-800 group-hover:underline">{viewAll}</span>
                  </Link>
                  {activeCat.children.map(ch => {
                    const img = images[ch.id] ?? images[activeCat.id]
                    return (
                      <Link key={ch.id} href={l(`/collections/${ch.slug}`)} onClick={closeAll} className="group flex flex-col items-center text-center">
                        <span className={circle}>{img && <Image src={img} alt={ch.name} fill className="object-cover" sizes="84px" />}</span>
                        <span className="mt-2 line-clamp-2 text-[13px] leading-tight text-dior-gray-800 group-hover:underline">{L(ch.name)}</span>
                      </Link>
                    )
                  })}
                </div>
              </div>

              {/* Derecha: Para ti */}
              <div className="min-w-0 flex-1 overflow-y-auto border-l border-dior-gray-200 px-6 py-5" style={{ scrollbarWidth: 'thin' }}>
                <p className="mb-4 text-[15px] font-bold uppercase text-dior-black">{pick4(lang, 'Para ti', 'Picks for you', 'Pour vous', 'Per te')}</p>
                <div className="grid gap-x-3 gap-y-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))' }}>
                  {(picks[activeCat.id] ?? []).map(pk => (
                    <Link key={pk.key} href={l(pk.href)} onClick={closeAll} className="group flex flex-col items-center text-center">
                      <span className={circle}>{pk.image && <Image src={pk.image} alt={pk.name} fill className="object-cover" sizes="84px" />}</span>
                      <span className="mt-2 line-clamp-2 text-[13px] leading-tight text-dior-gray-800 group-hover:underline">{L(pk.name)}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Fila 2 (celular): categorias en una tira que se desliza */}
        <nav className="border-t border-dior-gray-100 md:hidden" aria-label="Categories">
          <ul className="no-scrollbar flex h-10 items-center gap-5 overflow-x-auto px-3">
            {categories.map(cat => (
              <li key={cat.id} className="shrink-0">
                <Link href={l(`/collections/${cat.slug}`)} className="block py-2 text-[13px] font-semibold text-dior-gray-700">{L(cat.name)}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {/* Fondo atenuado del panel de escritorio */}
      {open && (
        <div className="fixed inset-0 z-30 hidden bg-black/30 md:block" onMouseEnter={() => setOpen(false)} />
      )}

      {/* Buscador a pantalla completa */}
      {srch && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white">
          <SmartSearch lang={lang} placeholder={dict.search} closeLabel={dict.close} onClose={() => setSrch(false)} />
        </div>
      )}

      {/* Cajon de menu (celular) */}
      {drawer && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={closeAll} />
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-[360px] flex-col bg-white shadow-xl">
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-dior-gray-200 px-4">
              <span className="font-display text-[24px] font-extrabold uppercase tracking-tight">{siteName}</span>
              <button onClick={closeAll} aria-label={dict.close} className="p-1">{Icon.close}</button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <ul>
                {categories.map(cat => (
                  <li key={cat.id} className="border-b border-dior-gray-100">
                    <div className="flex items-center">
                      <Link href={l(`/collections/${cat.slug}`)} onClick={closeAll}
                        className="flex-1 px-4 py-3.5 text-[14px] font-semibold">{L(cat.name)}</Link>
                      {cat.children.length > 0 && (
                        <button onClick={() => setAcc(acc === cat.id ? null : cat.id)} aria-label={L(cat.name)}
                          className="px-4 py-3.5 text-dior-gray-500">
                          <span className={`block transition-transform ${acc === cat.id ? 'rotate-180' : ''}`}>{Icon.chevron}</span>
                        </button>
                      )}
                    </div>
                    {acc === cat.id && (
                      <ul className="bg-dior-gray-50 pb-2">
                        {cat.children.map(child => (
                          <li key={child.id}>
                            <Link href={l(`/collections/${child.slug}`)} onClick={closeAll}
                              className="block px-6 py-2.5 text-[13px] font-medium text-dior-gray-800">{L(child.name)}</Link>
                            {child.children.map(g => (
                              <Link key={g.id} href={l(`/collections/${g.slug}`)} onClick={closeAll}
                                className="block px-9 py-2 text-[13px] text-dior-gray-600">{L(g.name)}</Link>
                            ))}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
              <div className="space-y-1 px-4 py-4">
                {session ? (
                  <>
                    <Link href={l('/account')} onClick={closeAll} className="block py-2 text-[13px]">{dict.myAccount}</Link>
                    <Link href={l('/account/orders')} onClick={closeAll} className="block py-2 text-[13px]">{dict.myOrders}</Link>
                    <Link href={l('/account/wishlist')} onClick={closeAll} className="block py-2 text-[13px]">{dict.wishlist}</Link>
                    <Link href={l('/account/addresses')} onClick={closeAll} className="block py-2 text-[13px]">{pick4(lang, 'Mis direcciones', 'My addresses', 'Mes adresses', 'I miei indirizzi')}</Link>
                    <Link href={l('/account/reviews')} onClick={closeAll} className="block py-2 text-[13px]">{pick4(lang, 'Mis reseñas', 'My reviews', 'Mes avis', 'Le mie recensioni')}</Link>
                    <Link href={l('/account/profile')} onClick={closeAll} className="block py-2 text-[13px]">{pick4(lang, 'Mi perfil', 'My profile', 'Mon profil', 'Il mio profilo')}</Link>
                    <Link href={l('/account/profile#newsletter')} onClick={closeAll} className="block py-2 text-[13px]">{pick4(lang, 'Newsletter', 'Newsletter', 'Newsletter', 'Newsletter')}</Link>
                    <button onClick={() => { signOut({ redirect: false }).then(() => { window.location.href = `/${lang}/` }); closeAll() }}
                      className="block py-2 text-[13px]">{dict.signOut}</button>
                  </>
                ) : (
                  <>
                    <Link href={l('/auth/login')} onClick={closeAll} className="block py-2 text-[13px] font-semibold">{dict.signIn}</Link>
                    <Link href={l('/auth/register')} onClick={closeAll} className="block py-2 text-[13px]">{dict.createAccount}</Link>
                  </>
                )}
                <div className="border-t border-dior-gray-200 pt-2"><LangSwitcher currentLang={lang} variant="list" /></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
