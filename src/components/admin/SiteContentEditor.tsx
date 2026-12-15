'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export interface ContentRow {
  key: string
  valueEn: string
  valueEs: string
  valueFr: string
  valueIt: string
}

const GROUPS = [
  { key: 'nav',        label: 'Navegacion' },
  { key: 'cart',       label: 'Carrito' },
  { key: 'product',    label: 'Producto' },
  { key: 'collection', label: 'Coleccion' },
  { key: 'account',    label: 'Cuenta' },
  { key: 'auth',       label: 'Login / Registro' },
  { key: 'footer',     label: 'Footer' },
]

const inputCls = "w-full border border-dior-gray-300 px-2.5 py-1.5 font-body text-[13px] outline-none focus:border-dior-black bg-white"

// "nav.women" -> "women" (the part shown to the editor, group is the tab)
function shortKey(key: string) {
  return key.split('.').slice(1).join('.')
}

export function SiteContentEditor({ initialRows }: { initialRows: Record<string, ContentRow[]> }) {
  const [activeGroup, setActiveGroup] = useState(GROUPS[0].key)
  const [rows, setRows] = useState(initialRows)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved]   = useState(false)
  const [error, setError]   = useState('')
  const router = useRouter()

  const current = rows[activeGroup] ?? []

  const update = (key: string, field: 'valueEn' | 'valueEs' | 'valueFr' | 'valueIt', value: string) => {
    setRows(prev => ({
      ...prev,
      [activeGroup]: prev[activeGroup].map(r => r.key === key ? { ...r, [field]: value } : r),
    }))
    setSaved(false)
  }

  const handleSave = async () => {
    setSaving(true); setError(''); setSaved(false)
    try {
      const res = await fetch('/api/admin/site-content', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: current }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Error al guardar'); return }
      setSaved(true)
      router.refresh()
    } catch {
      setError('Error de red al guardar')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="flex gap-1 mb-6 border-b border-dior-gray-200 overflow-x-auto">
        {GROUPS.map(g => (
          <button key={g.key} onClick={() => setActiveGroup(g.key)}
            className={`px-4 py-2.5 label-dior text-[10px] tracking-[0.15em] whitespace-nowrap border-b-2 transition-colors ${
              activeGroup === g.key
                ? 'border-dior-black text-dior-black'
                : 'border-transparent text-dior-gray-400 hover:text-dior-black'
            }`}>
            {g.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-4 mb-4">
        <button onClick={handleSave} disabled={saving} className="btn-dior px-8 py-2.5 text-[11px] disabled:opacity-50">
          {saving ? 'Guardando...' : `Guardar "${GROUPS.find(g => g.key === activeGroup)?.label}"`}
        </button>
        {saved && <span className="font-body text-[12px] text-green-700">Guardado correctamente.</span>}
        {error && <span className="font-body text-[12px] text-red-600">{error}</span>}
      </div>

      <div className="bg-white border border-dior-gray-200 overflow-x-auto"><div className="min-w-[900px]">
        <div className="grid grid-cols-[0.8fr_1.2fr_1.2fr_1.2fr_1.2fr] gap-3 px-4 py-2.5 bg-dior-gray-50 border-b border-dior-gray-200">
          {['Clave', 'Ingles', 'Espanol', 'Frances', 'Italiano'].map(h => (
            <span key={h} className="label-dior text-[9px] text-dior-gray-400 tracking-[0.1em]">{h}</span>
          ))}
        </div>
        <div className="divide-y divide-dior-gray-100">
          {current.length === 0 ? (
            <p className="font-body text-sm text-dior-gray-400 text-center py-12">Sin textos en este grupo todavia.</p>
          ) : (
            current.map(row => (
              <div key={row.key} className="grid grid-cols-[0.8fr_1.2fr_1.2fr_1.2fr_1.2fr] gap-3 px-4 py-2.5 items-center">
                <span className="font-body text-[12px] text-dior-gray-500 truncate" title={row.key}>{shortKey(row.key)}</span>
                <input value={row.valueEn} onChange={e => update(row.key, 'valueEn', e.target.value)} className={inputCls} />
                <input value={row.valueEs} onChange={e => update(row.key, 'valueEs', e.target.value)} className={inputCls} />
                <input value={row.valueFr} onChange={e => update(row.key, 'valueFr', e.target.value)} className={inputCls} />
                <input value={row.valueIt} onChange={e => update(row.key, 'valueIt', e.target.value)} className={inputCls} />
              </div>
            ))
          )}
        </div>
      </div></div>
    </div>
  )
}
