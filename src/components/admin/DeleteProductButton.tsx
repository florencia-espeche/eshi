'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function DeleteProductButton({ id, name }: { id: string; name: string }) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleDelete = async () => {
    if (!confirm(`Eliminar "${name}"?\n\nEsta accion no se puede deshacer.`)) return
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) {
        alert(data.error ?? `Error al eliminar (${res.status})`)
        return
      }
      router.refresh()
    } catch {
      alert('Error de red al eliminar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="inline-flex items-center px-3 py-1.5 border border-red-200 hover:border-red-500 label-dior text-[10px] text-red-400 hover:text-red-600 transition-colors disabled:opacity-40">
      {loading ? '...' : 'Eliminar'}
    </button>
  )
}
