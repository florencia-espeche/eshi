'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export interface PageListItem {
  id: string; slug: string; title: string; titleEs: string | null; updatedAt: string
}

const PROTECTED = ['about','contact','shipping','privacy','size-guide','stores',
  'heritage','sustainability','careers','terms','cookies','accessibility']

export function PageListView({ initialPages }: { initialPages: PageListItem[] }) {
  const [pages,      setPages]      = useState(initialPages)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error,      setError]      = useState('')
  const router = useRouter()

  const handleDelete = async (id: string, slug: string) => {
    if (!confirm(`Eliminar "${slug}"?`)) return
    setDeletingId(id); setError('')
    try {
      const res = await fetch(`/api/admin/pages/${id}`, { method: 'DELETE' })
      if (!res.ok) { setError((await res.json()).error ?? 'Error'); return }
      setPages(p => p.filter(x => x.id !== id)); router.refresh()
    } catch { setError('Error de red') }
    finally { setDeletingId(null) }
  }

  const Actions = ({ p }: { p: PageListItem }) => (
    <div className="flex items-center gap-2">
      <Link href={`/admin/pages/${p.id}`}
        className="label-dior text-[10px] border border-dior-gray-300 hover:border-dior-black px-3 py-1.5 transition-colors">
        Editar
      </Link>
      {!PROTECTED.includes(p.slug) && (
        <button onClick={() => handleDelete(p.id, p.slug)} disabled={deletingId === p.id}
          className="label-dior text-[10px] border border-red-200 hover:border-red-500 text-red-400 hover:text-red-600 px-3 py-1.5 transition-colors disabled:opacity-40">
          {deletingId === p.id ? '...' : 'Eliminar'}
        </button>
      )}
    </div>
  )

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <p className="font-body text-sm text-dior-gray-500">Las paginas protegidas no se pueden eliminar.</p>
        <Link href="/admin/pages/new" className="btn-dior px-6 py-2.5 text-[11px] self-start shrink-0">+ Nueva Pagina</Link>
      </div>
      {error && <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 mb-4 font-body">{error}</div>}

      {/* Mobile cards */}
      <div className="sm:hidden space-y-2">
        {pages.map(p => (
          <div key={p.id} className="bg-white border border-dior-gray-200 px-4 py-3 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-body text-sm text-dior-black">{p.slug}
                  {PROTECTED.includes(p.slug) && <span className="label-dior text-[8px] text-dior-gray-400 ml-2">protegida</span>}
                </p>
                <p className="font-body text-[12px] text-dior-gray-500 truncate">{p.title}</p>
              </div>
              <p className="font-body text-[11px] text-dior-gray-400 shrink-0">
                {new Date(p.updatedAt).toLocaleDateString('es-AR',{day:'numeric',month:'short'})}
              </p>
            </div>
            <Actions p={p}/>
          </div>
        ))}
        {pages.length === 0 && <p className="font-body text-sm text-dior-gray-400 text-center py-12">No hay paginas.</p>}
      </div>

      {/* Desktop table */}
      <div className="hidden sm:block bg-white border border-dior-gray-200 overflow-x-auto">
        <table className="w-full min-w-[580px]">
          <thead>
            <tr className="border-b border-dior-gray-200 bg-dior-gray-50">
              {['Slug','Titulo EN','Titulo ES','Actualizado',''].map(h => (
                <th key={h} className="text-left py-2.5 px-4 label-dior text-[9px] text-dior-gray-400 tracking-[0.1em]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pages.length === 0
              ? <tr><td colSpan={5} className="py-16 text-center font-body text-sm text-dior-gray-400">No hay paginas.</td></tr>
              : pages.map(p => (
                <tr key={p.id} className="border-b border-dior-gray-100 hover:bg-dior-gray-50">
                  <td className="py-3 px-4 font-body text-[13px] text-dior-black">
                    {p.slug}
                    {PROTECTED.includes(p.slug) && <span className="label-dior text-[8px] text-dior-gray-400 ml-2">protegida</span>}
                  </td>
                  <td className="py-3 px-4 font-body text-[13px] text-dior-gray-600">{p.title}</td>
                  <td className="py-3 px-4 font-body text-[13px] text-dior-gray-600">{p.titleEs ?? '-'}</td>
                  <td className="py-3 px-4 font-body text-[12px] text-dior-gray-400 whitespace-nowrap">
                    {new Date(p.updatedAt).toLocaleDateString('es-AR',{day:'numeric',month:'short',year:'numeric'})}
                  </td>
                  <td className="py-3 px-4"><Actions p={p}/></td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>
    </div>
  )
}
