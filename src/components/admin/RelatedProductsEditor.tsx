'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { formatPrice } from '@/lib/utils'

interface RelatedProduct {
  relationId: string
  id: string; name: string; slug: string; price: number; sortOrder: number
  images: { url: string }[]
}

interface CatalogProduct {
  id: string; name: string; slug: string; price: number
  category: { name: string }
  images: { url: string }[]
}

export function RelatedProductsEditor({
  productId, categoryId, initialRelated,
}: {
  productId:      string
  categoryId:     string
  initialRelated: RelatedProduct[]
}) {
  const [related,   setRelated]   = useState<RelatedProduct[]>(initialRelated)
  const [catalog,   setCatalog]   = useState<CatalogProduct[]>([])
  const [selected,  setSelected]  = useState<Set<string>>(new Set())
  const [loading,   setLoading]   = useState(true)
  const [adding,    setAdding]    = useState(false)
  const [removing,  setRemoving]  = useState<string | null>(null)
  const [error,     setError]     = useState('')

  useEffect(() => {
    setLoading(true)
    fetch(`/api/admin/products/by-category?categoryId=${categoryId}&excludeId=${productId}`)
      .then(r => r.json())
      .then(data => { setCatalog(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [productId, categoryId])

  const relatedIds = new Set(related.map(r => r.id))
  const available  = catalog.filter(p => !relatedIds.has(p.id))

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const selectAll   = () => setSelected(new Set(available.map(p => p.id)))
  const clearSelect = () => setSelected(new Set())

  const handleAddSelected = async () => {
    if (selected.size === 0) return
    setAdding(true); setError('')
    try {
      const added: RelatedProduct[] = []
      for (const toId of Array.from(selected)) {
        const res  = await fetch(`/api/admin/products/${productId}/relations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ toId }),
        })
        const data = await res.json()
        if (res.ok) added.push(data)
      }
      setRelated(prev => [...prev, ...added])
      setSelected(new Set())
    } catch { setError('Error de red al agregar') }
    finally { setAdding(false) }
  }

  const handleRemove = async (rel: RelatedProduct) => {
    setRemoving(rel.relationId); setError('')
    try {
      const res = await fetch(`/api/admin/products/${productId}/relations`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ relationId: rel.relationId }),
      })
      if (res.ok) setRelated(prev => prev.filter(r => r.relationId !== rel.relationId))
      else { const d = await res.json(); setError(d.error ?? 'Error al quitar') }
    } catch { setError('Error de red') }
    finally { setRemoving(null) }
  }

  return (
    <div className="space-y-6">

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2.5 font-body flex justify-between">
          {error}
          <button onClick={() => setError('')} className="label-dior text-[9px] underline ml-3">cerrar</button>
        </div>
      )}

      {/* RELACIONADOS ACTUALES */}
      <div>
        <p className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em] mb-3">
          RELACIONADOS ACTUALES ({related.length})
        </p>
        {related.length === 0 ? (
          <div className="border border-dashed border-dior-gray-300 py-6 text-center">
            <p className="font-body text-sm text-dior-gray-400">Sin productos relacionados todavia.</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {related.map(rel => (
              <div key={rel.relationId} className="relative border border-dior-gray-200 bg-white">
                <div className="relative overflow-hidden bg-dior-cream" style={{ aspectRatio: '3/4' }}>
                  {rel.images[0]
                    ? <Image src={rel.images[0].url} alt={rel.name} fill className="object-cover" sizes="110px"/>
                    : <div className="w-full h-full bg-dior-gray-100"/>}
                </div>
                <div className="p-1.5">
                  <p className="font-body text-[11px] leading-tight line-clamp-2">{rel.name}</p>
                  <p className="label-dior text-[9px] text-dior-gray-400 mt-0.5">{formatPrice(rel.price)}</p>
                </div>
                <button
                  onClick={() => handleRemove(rel)}
                  disabled={removing === rel.relationId}
                  title="Quitar"
                  className="absolute top-1 right-1 w-6 h-6 bg-white border border-dior-gray-200 hover:border-red-500 hover:text-red-500 text-dior-gray-500 flex items-center justify-center transition-colors">
                  {removing === rel.relationId
                    ? <svg className="animate-spin" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                    : <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6 6 18M6 6l12 12"/></svg>
                  }
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SELECTOR DE CATALOGO */}
      <div>
        <div className="flex items-center justify-between mb-3 gap-2">
          <p className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em]">
            MISMA CATEGORIA {!loading && `(${available.length})`}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            {available.length > 0 && (
              <button
                onClick={selected.size === available.length ? clearSelect : selectAll}
                className="label-dior text-[9px] text-dior-gray-500 hover:text-dior-black underline">
                {selected.size === available.length ? 'Ninguno' : 'Seleccionar todos'}
              </button>
            )}
            {selected.size > 0 && (
              <button
                onClick={handleAddSelected}
                disabled={adding}
                className="btn-dior px-4 py-1.5 text-[10px] disabled:opacity-50">
                {adding ? 'Agregando...' : `+ Agregar (${selected.size})`}
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="bg-dior-gray-100 animate-pulse" style={{ aspectRatio: '3/4' }}/>
            ))}
          </div>
        ) : available.length === 0 ? (
          <div className="border border-dashed border-dior-gray-300 py-8 text-center">
            <p className="font-body text-sm text-dior-gray-400">
              Todos los productos de esta categoria ya estan en la lista.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 max-h-[560px] overflow-y-auto pr-1">
            {available.map(p => {
              const sel = selected.has(p.id)
              return (
                <button
                  key={p.id}
                  onClick={() => toggleSelect(p.id)}
                  className={`relative text-left border transition-all bg-white ${
                    sel ? 'border-dior-black ring-1 ring-dior-black' : 'border-dior-gray-200 hover:border-dior-gray-400'
                  }`}>
                  {/* Checkmark */}
                  <div className={`absolute top-1.5 right-1.5 z-10 w-5 h-5 flex items-center justify-center transition-all ${
                    sel ? 'bg-dior-black' : 'bg-white border border-dior-gray-300'
                  }`}>
                    {sel && (
                      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
                        <path d="M20 6 9 17l-5-5"/>
                      </svg>
                    )}
                  </div>
                  <div className={`relative overflow-hidden bg-dior-cream ${sel ? 'opacity-75' : ''}`}
                    style={{ aspectRatio: '3/4' }}>
                    {p.images[0]
                      ? <Image src={p.images[0].url} alt={p.name} fill className="object-cover" sizes="110px"/>
                      : <div className="w-full h-full bg-dior-gray-100"/>}
                  </div>
                  <div className="p-1.5">
                    <p className="label-dior text-[8px] text-dior-gray-400 truncate">{p.category.name}</p>
                    <p className="font-body text-[11px] leading-tight line-clamp-2">{p.name}</p>
                    <p className="label-dior text-[9px] text-dior-gray-400 mt-0.5">{formatPrice(p.price)}</p>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
