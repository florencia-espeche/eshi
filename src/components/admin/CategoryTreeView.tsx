'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { CategoryTreeNode, type CategoryNode } from './CategoryTreeNode'

function buildTree(flat: CategoryNode[], parentId: string | null): CategoryNode[] {
  return flat
    .filter(c => c.parentId === parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
    .map(c => ({ ...c, children: buildTree(flat, c.id) }))
}

export function CategoryTreeView({ initialCategories }: { initialCategories: CategoryNode[] }) {
  const [categories, setCategories] = useState(initialCategories)
  const [query, setQuery] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null)
  const [error, setError] = useState('')
  const router = useRouter()

  const filtered = useMemo(() => {
    if (!query.trim()) return categories
    const q = query.toLowerCase()
    return categories.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.slug.toLowerCase().includes(q) ||
      (c.nameEs ?? '').toLowerCase().includes(q)
    )
  }, [categories, query])

  // When searching, show a flat filtered list (no tree) so matches in deep
  // sub-categories aren't hidden by collapsed parents.
  const tree = query.trim()
    ? filtered.map(c => ({ ...c, children: [] }))
    : buildTree(categories, null)

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`¿Eliminar la categoria "${name}"? Esta accion no se puede deshacer.`)) return
    setDeleting(id)
    setError('')
    try {
      const res = await fetch(`/api/admin/categories/${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'No se pudo eliminar'); return }
      setCategories(prev => prev.filter(c => c.id !== id))
      router.refresh()
    } catch {
      setError('Error de red al eliminar')
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Buscar por nombre o slug..."
          className="flex-1 sm:max-w-sm border border-dior-gray-300 px-4 py-2.5 font-body text-sm outline-none focus:border-dior-black bg-white"
        />
        <Link href="/admin/categories/new" className="btn-dior px-6 py-2.5 text-[11px] shrink-0 self-start sm:self-auto">
          + Nueva Categoria Raiz
        </Link>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 mb-4 font-body">
          {error}
        </div>
      )}

      <div className="bg-white border border-dior-gray-200">
        <div className="flex items-center px-4 py-3 bg-dior-gray-50 border-b border-dior-gray-200">
          <span className="label-dior text-[9px] text-dior-gray-500 tracking-[0.15em]">
            {categories.length} categorias en total
          </span>
        </div>
        {tree.length === 0 ? (
          <p className="font-body text-sm text-dior-gray-400 text-center py-12">
            No se encontraron categorias.
          </p>
        ) : (
          tree.map(node => (
            <CategoryTreeNode key={node.id} node={node} depth={0} onDelete={handleDelete} />
          ))
        )}
      </div>
    </div>
  )
}
