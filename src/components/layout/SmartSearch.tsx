'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { formatPrice } from '@/lib/utils'
import { pick4 } from '@/i18n/pick'

interface Product {
  id: string; name: string; slug: string; price: number
  category: string; image: string | null; isNew: boolean
}
interface Category { id: string; name: string; slug: string }
interface Page { slug: string; title: string }

interface Results {
  products:    Product[]
  categories:  Category[]
  pages:       Page[]
  suggestions: string[]
  total:       number
}

interface Props {
  lang:        string
  placeholder: string
  closeLabel:  string
  onClose:     () => void
}

export function SmartSearch({ lang, placeholder, closeLabel, onClose }: Props) {
  const [query,   setQuery]   = useState('')
  const [results, setResults] = useState<Results | null>(null)
  const [loading, setLoading] = useState(false)
  const [focused, setFocused] = useState(false)
  const inputRef   = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const router     = useRouter()
  const isEs       = lang === 'es'
  const l          = (p: string) => `/${lang}${p}`

  // Auto-focus on mount
  useEffect(() => { inputRef.current?.focus() }, [])

  const search = useCallback(async (q: string) => {
    if (q.length < 2) { setResults(null); setLoading(false); return }
    setLoading(true)
    try {
      const res  = await fetch(`/api/search?q=${encodeURIComponent(q)}&lang=${lang}`)
      const data = await res.json()
      setResults(data)
    } catch { setResults(null) }
    finally { setLoading(false) }
  }, [lang])

  const handleChange = (q: string) => {
    setQuery(q)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => search(q), 220)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    router.push(l(`/search?q=${encodeURIComponent(query.trim())}`))
    onClose()
  }

  const handleSuggestion = (s: string) => { setQuery(s); search(s) }

  const hasResults = results && results.total > 0
  const showPanel  = focused && (query.length >= 2)

  return (
    <div className="flex flex-col h-full">

      {/* ── Search input ── */}
      <form onSubmit={handleSubmit}
        className="flex items-center gap-4 px-6 md:px-10 py-5 border-b border-dior-gray-100">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
          className="text-dior-gray-400 shrink-0">
          <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
        </svg>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={e => handleChange(e.target.value)}
          onFocus={() => setFocused(true)}
          placeholder={placeholder}
          className="flex-1 outline-none font-body text-base text-dior-black placeholder-dior-gray-300 bg-transparent"
          autoComplete="off"
          spellCheck="false"
        />
        {loading && (
          <svg className="animate-spin shrink-0 text-dior-gray-400" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
          </svg>
        )}
        {query && (
          <button type="button" onClick={() => { setQuery(''); setResults(null); inputRef.current?.focus() }}
            className="text-dior-gray-400 hover:text-dior-black transition-colors shrink-0">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        )}
        <button type="button" onClick={onClose}
          className="label-dior text-[9px] text-dior-gray-400 hover:text-dior-black transition-colors tracking-[0.2em] shrink-0">
          {closeLabel.toUpperCase()}
        </button>
      </form>

      {/* ── Results panel ── */}
      <div className="flex-1 overflow-y-auto">
        {!query && (
          // Empty state - trending / recent
          <div className="px-6 md:px-10 py-8">
            <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-5">
              {pick4(lang, 'BUSQUEDAS POPULARES', 'POPULAR SEARCHES', 'RECHERCHES POPULAIRES', 'RICERCHE POPOLARI')}
            </p>
            <div className="flex flex-wrap gap-2">
              {(({
                es: ['Bolsos', 'Vestidos', 'Zapatos de tacon', 'Perfume', 'Joyeria', 'Bolsos de mano', 'Coleccion Otoño'],
                en: ['Bags', 'Ready-To-Wear', 'Pumps', 'Perfume', 'Jewelry', 'Handbags', 'Fall Collection'],
                fr: ['Sacs', 'Prêt-à-porter', 'Escarpins', 'Parfum', 'Bijoux', 'Sacs à main', 'Collection automne'],
                it: ['Borse', 'Abbigliamento', 'Décolleté', 'Profumo', 'Gioielli', 'Borsette', 'Collezione autunno'],
              } as Record<string, string[]>)[lang] ?? ['Bags', 'Ready-To-Wear', 'Pumps', 'Perfume', 'Jewelry', 'Handbags', 'Fall Collection']).map(term => (
                <button key={term} onClick={() => handleChange(term)}
                  className="font-body text-sm text-dior-gray-600 hover:text-dior-black border border-dior-gray-200 hover:border-dior-black px-4 py-2 transition-colors">
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        {query.length >= 2 && !loading && !hasResults && results && (
          <div className="px-6 md:px-10 py-12 text-center">
            <p className="font-display text-2xl font-light text-dior-gray-300 mb-3">
              {pick4(lang, 'Sin resultados', 'No results found', 'Aucun résultat', 'Nessun risultato')}
            </p>
            <p className="font-body text-sm text-dior-gray-400 mb-8">
              {pick4(lang, `No encontramos resultados para "${query}"`, `No results found for "${query}"`, `Aucun résultat pour « ${query} »`, `Nessun risultato per "${query}"`)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {(({
                es: ['Bolsos', 'Ready-To-Wear', 'Zapatos', 'Accesorios'],
                en: ['Bags', 'Ready-To-Wear', 'Shoes', 'Accessories'],
                fr: ['Sacs', 'Prêt-à-porter', 'Chaussures', 'Accessoires'],
                it: ['Borse', 'Abbigliamento', 'Scarpe', 'Accessori'],
              } as Record<string, string[]>)[lang] ?? ['Bags', 'Ready-To-Wear', 'Shoes', 'Accessories']).map(s => (
                <button key={s} onClick={() => handleChange(s)}
                  className="font-body text-sm text-dior-gray-500 hover:text-dior-black border border-dior-gray-200 hover:border-dior-black px-4 py-2 transition-colors">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {hasResults && (
          <div className="px-6 md:px-10 py-6 space-y-8">

            {/* Suggestions */}
            {results.suggestions.length > 0 && (
              <div>
                <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-3">
                  {pick4(lang, 'SUGERENCIAS', 'SUGGESTIONS', 'SUGGESTIONS', 'SUGGERIMENTI')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {results.suggestions.map(s => (
                    <button key={s} onClick={() => handleSuggestion(s)}
                      className="font-body text-[13px] text-dior-gray-600 hover:text-dior-black border border-dior-gray-200 hover:border-dior-black px-3 py-1.5 transition-colors">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Categories */}
            {results.categories.length > 0 && (
              <div>
                <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-3">
                  {pick4(lang, 'COLECCIONES', 'COLLECTIONS', 'COLLECTIONS', 'COLLEZIONI')}
                </p>
                <div className="space-y-1">
                  {results.categories.map(cat => (
                    <Link key={cat.id} href={l(`/collections/${cat.slug}`)} onClick={onClose}
                      className="flex items-center justify-between py-2.5 px-3 hover:bg-dior-gray-50 transition-colors group">
                      <span className="font-body text-sm text-dior-black group-hover:text-dior-gray-600 transition-colors">
                        {cat.name}
                      </span>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-dior-gray-400 group-hover:translate-x-0.5 transition-transform">
                        <path d="m9 18 6-6-6-6"/>
                      </svg>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Products */}
            {results.products.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em]">
                    {pick4(lang, 'PRODUCTOS', 'PRODUCTS', 'PRODUITS', 'PRODOTTI')}
                  </p>
                  <Link href={l(`/search?q=${encodeURIComponent(query)}`)} onClick={onClose}
                    className="label-dior text-[9px] text-dior-gray-500 hover:text-dior-black transition-colors tracking-[0.1em]">
                    {pick4(lang, 'VER TODOS', 'SEE ALL', 'TOUT VOIR', 'VEDI TUTTO')}
                  </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {results.products.map(p => (
                    <Link key={p.id} href={l(`/product/${p.slug}`)} onClick={onClose} className="group block">
                      <div className="relative overflow-hidden bg-dior-cream mb-3" style={{ aspectRatio: '3/4' }}>
                        {p.image
                          ? <Image src={p.image} alt={p.name} fill className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" sizes="200px"/>
                          : <div className="w-full h-full bg-dior-gray-100"/>}
                        {p.isNew && (
                          <span className="absolute top-2 left-2 label-dior text-[8px] bg-dior-black text-white px-2 py-0.5">NEW</span>
                        )}
                      </div>
                      <p className="font-display text-sm font-light text-dior-black leading-snug line-clamp-2 mb-1 group-hover:opacity-60 transition-opacity">
                        {p.name}
                      </p>
                      {p.category && (
                        <p className="label-dior text-[9px] text-dior-gray-400 mb-0.5">{p.category}</p>
                      )}
                      <p className="font-body text-[13px] text-dior-gray-600">{formatPrice(p.price)}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Pages */}
            {results.pages.length > 0 && (
              <div>
                <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-3">
                  {pick4(lang, 'PAGINAS', 'PAGES', 'PAGES', 'PAGINE')}
                </p>
                {results.pages.map(page => (
                  <Link key={page.slug} href={l(`/${page.slug}`)} onClick={onClose}
                    className="flex items-center gap-3 py-2.5 hover:text-dior-gray-600 transition-colors group">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-dior-gray-400 shrink-0">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
                    </svg>
                    <span className="font-body text-sm text-dior-black group-hover:text-dior-gray-600 transition-colors">{page.title}</span>
                  </Link>
                ))}
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  )
}
