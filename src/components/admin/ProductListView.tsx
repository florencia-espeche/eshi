'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ProductRow, type ProductListItem } from './ProductRow'

interface CategoryOption { id: string; name: string }

export function ProductListView({ categories }: { categories: CategoryOption[] }) {
  const [products, setProducts]     = useState<ProductListItem[]>([])
  const [total, setTotal]           = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage]             = useState(1)
  const [query, setQuery]           = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [loading, setLoading]       = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError]           = useState('')
  const router = useRouter()

  const load = useCallback(async (p: number, q: string, catId: string) => {
    setLoading(true); setError('')
    try {
      const params = new URLSearchParams()
      if (q)     params.set('q', q)
      if (catId) params.set('categoryId', catId)
      params.set('page', String(p))
      const res  = await fetch(`/api/admin/products?${params}`)
      if (!res.ok) { setError(`Error cargando productos (${res.status})`); setLoading(false); return }
      const data = await res.json()
      setProducts(data.products ?? [])
      setTotal(data.total ?? 0)
      setTotalPages(data.totalPages ?? 1)
    } catch {
      setError('Error de red al cargar productos')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load(1, '', '') }, [load])

  useEffect(() => {
    const t = setTimeout(() => { setPage(1); load(1, query, categoryId) }, 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, categoryId])

  const goToPage = (p: number) => { setPage(p); load(p, query, categoryId) }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Eliminar "${name}"?\n\nEsta accion no se puede deshacer.`)) return
    setDeletingId(id); setError('')
    try {
      const res  = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? `No se pudo eliminar (${res.status})`)
        return
      }
      setProducts(prev => prev.filter(p => p.id !== id))
      setTotal(prev => prev - 1)
      router.refresh()
    } catch {
      setError('Error de red al eliminar')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex gap-3 flex-1 min-w-0">
          <input
            type="text" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Buscar por nombre o slug..."
            className="flex-1 max-w-xs border border-dior-gray-300 px-4 py-2.5 font-body text-sm outline-none focus:border-dior-black bg-white"
          />
          <select value={categoryId} onChange={e => setCategoryId(e.target.value)}
            className="border border-dior-gray-300 px-3 py-2.5 font-body text-sm outline-none focus:border-dior-black bg-white max-w-[200px]">
            <option value="">Todas las categorias</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <Link href="/admin/products/new" className="btn-dior px-6 py-2.5 text-[11px] shrink-0">
          + Nuevo Producto
        </Link>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 mb-4 font-body rounded-sm">
          {error}
          <button onClick={() => setError('')} className="ml-4 label-dior text-[9px] underline">cerrar</button>
        </div>
      )}

      <div className="bg-white border border-dior-gray-200">
        <div className="flex items-center justify-between px-4 py-3 bg-dior-gray-50 border-b border-dior-gray-200">
          <span className="label-dior text-[9px] text-dior-gray-500 tracking-[0.15em]">
            {loading ? 'Cargando...' : `${total} producto${total !== 1 ? 's' : ''} en total`}
          </span>
        </div>

        {loading ? (
          <p className="font-body text-sm text-dior-gray-400 text-center py-16">Cargando...</p>
        ) : products.length === 0 ? (
          <p className="font-body text-sm text-dior-gray-400 text-center py-16">No se encontraron productos.</p>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="sm:hidden divide-y divide-dior-gray-100">
              {products.map(p => {
                const totalStock = p.variants.reduce((s, v) => s + v.stock, 0)
                const stockColor = totalStock === 0 ? 'text-red-500' : totalStock < 5 ? 'text-amber-600' : 'text-dior-gray-600'
                return (
                  <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="relative w-12 h-14 bg-dior-cream shrink-0 overflow-hidden">
                      {p.images[0]?.url
                        ? <img src={p.images[0].url} alt={p.name} className="w-full h-full object-cover"/>
                        : <div className="w-full h-full bg-dior-gray-100"/>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-body text-sm text-dior-black truncate">{p.name}</p>
                      <p className="font-body text-[12px] text-dior-gray-500">{p.category?.name ?? '-'}</p>
                      <p className={`font-body text-[11px] ${stockColor}`}>Stock: {totalStock}</p>
                    </div>
                    <div className="flex flex-col gap-1.5 shrink-0">
                      <Link href={`/admin/products/${p.id}`}
                        className="label-dior text-[10px] border border-dior-gray-300 hover:border-dior-black px-3 py-1.5 text-center transition-colors">
                        Editar
                      </Link>
                      <button onClick={() => handleDelete(p.id, p.name)} disabled={deletingId === p.id}
                        className="label-dior text-[10px] border border-red-200 text-red-400 px-3 py-1.5 transition-colors disabled:opacity-40">
                        {deletingId === p.id ? '...' : 'Borrar'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr className="border-b border-dior-gray-200">
                    {['Producto', 'Categoria', 'Precio (USD)', 'Stock', 'Estado', ''].map(h => (
                      <th key={h} className="text-left py-2.5 px-4 label-dior text-[9px] text-dior-gray-400 tracking-[0.1em]">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <ProductRow key={p.id} product={p} onDelete={handleDelete} deleting={deletingId === p.id}/>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 py-4 border-t border-dior-gray-200">
            <button onClick={() => goToPage(Math.max(1, page - 1))} disabled={page === 1}
              className="w-8 h-8 label-dior text-[10px] text-dior-gray-500 hover:bg-dior-gray-100 disabled:opacity-30">
              &lt;
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button key={p} onClick={() => goToPage(p)}
                className={`w-8 h-8 label-dior text-[10px] transition-colors ${
                  p === page ? 'bg-dior-black text-white' : 'text-dior-gray-500 hover:bg-dior-gray-100'
                }`}>
                {p}
              </button>
            ))}
            <button onClick={() => goToPage(Math.min(totalPages, page + 1))} disabled={page === totalPages}
              className="w-8 h-8 label-dior text-[10px] text-dior-gray-500 hover:bg-dior-gray-100 disabled:opacity-30">
              &gt;
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
