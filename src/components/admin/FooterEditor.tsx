'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSiteName } from '@/components/SiteNameProvider'

interface LinkRow { id: string; labelEn: string; labelEs: string; labelFr: string; labelIt: string; href: string; sortOrder: number }
interface ColRow  { id: string; titleEn: string; titleEs: string; titleFr: string; titleIt: string; sortOrder: number; links: LinkRow[] }

const inp = "border border-dior-gray-300 px-2.5 py-1.5 font-body text-[13px] outline-none focus:border-dior-black bg-white w-full"

export function FooterEditor({ initialColumns }: { initialColumns: ColRow[] }) {
  const siteName = useSiteName()
  const [cols, setCols]   = useState<ColRow[]>(initialColumns)
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState<string | null>(null)
  const [rowError, setRowError] = useState<{ id: string; msg: string } | null>(null)
  const router = useRouter()

  /* ── helpers ── */
  const setCol  = (id: string, data: Partial<ColRow>) => setCols(prev => prev.map(c => c.id === id ? { ...c, ...data } : c))
  const setLink = (colId: string, linkId: string, data: Partial<LinkRow>) =>
    setCols(prev => prev.map(c => c.id === colId
      ? { ...c, links: c.links.map(l => l.id === linkId ? { ...l, ...data } : l) } : c))

  /* ── save column (title + every link inside it) ── */
  const saveCol = async (col: ColRow) => {
    setSaving(col.id); setError(''); setSaved(null); setRowError(null)
    try {
      // The button is labelled "Guardar columna", so it must persist everything
      // shown inside that column. Saving only the title silently discarded any
      // edit made to the link rows.
      const colRes = await fetch(`/api/admin/footer/columns/${col.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titleEn: col.titleEn, titleEs: col.titleEs, titleFr: col.titleFr, titleIt: col.titleIt, sortOrder: col.sortOrder }),
      })
      const colData = await colRes.json().catch(() => ({}))
      if (!colRes.ok) {
        const msg = colData.error ?? `Error ${colRes.status} al guardar la columna`
        setError(msg); setRowError({ id: col.id, msg })
        return
      }

      // Persist each link, reporting the first failure with its label
      const linkResults = await Promise.all(col.links.map(async link => {
        const res = await fetch(`/api/admin/footer/columns/${col.id}/links/${link.id}`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            labelEn: link.labelEn, labelEs: link.labelEs, labelFr: link.labelFr, labelIt: link.labelIt,
            href: link.href, sortOrder: link.sortOrder,
          }),
        })
        const data = await res.json().catch(() => ({}))
        return { ok: res.ok, status: res.status, data, link }
      }))

      const failed = linkResults.find(r => !r.ok)
      if (failed) {
        const msg = failed.data.error ?? `Error ${failed.status} al guardar el link "${failed.link.labelEn}"`
        setError(msg); setRowError({ id: col.id, msg })
        return
      }

      // Reconcile local state with what the server actually stored.
      // router.refresh() alone re-renders the server component but does NOT
      // re-initialise this component's useState.
      setCols(prev => prev.map(c => c.id === col.id
        ? {
            ...c,
            titleEn:   colData.titleEn ?? c.titleEn,
            titleEs:   colData.titleEs ?? '',
            titleFr:   colData.titleFr ?? '',
            titleIt:   colData.titleIt ?? '',
            sortOrder: colData.sortOrder ?? c.sortOrder,
            links: c.links.map(l => {
              const saved = linkResults.find(r => r.link.id === l.id)?.data
              return saved
                ? { ...l, labelEn: saved.labelEn ?? l.labelEn, labelEs: saved.labelEs ?? '', labelFr: saved.labelFr ?? '', labelIt: saved.labelIt ?? '',
                    href: saved.href ?? l.href, sortOrder: saved.sortOrder ?? l.sortOrder }
                : l
            }),
          }
        : c))

      setSaved(col.id)
      setTimeout(() => setSaved(s => (s === col.id ? null : s)), 2500)
      router.refresh()
    } catch (e: any) {
      const msg = `Error de red: ${e?.message ?? 'sin detalle'}`
      setError(msg); setRowError({ id: col.id, msg })
    } finally {
      setSaving(null)
    }
  }

  /* ── delete column ── */
  const delCol = async (id: string, title: string) => {
    if (!confirm(`Eliminar columna "${title}" y todos sus links?`)) return
    await fetch(`/api/admin/footer/columns/${id}`, { method: 'DELETE' })
    setCols(prev => prev.filter(c => c.id !== id))
    router.refresh()
  }

  /* ── add column ── */
  const addCol = async () => {
    const res  = await fetch('/api/admin/footer/columns', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titleEn: 'New Column', titleEs: '', titleFr: '', titleIt: '' }),
    })
    const col = await res.json()
    setCols(prev => [...prev, col])
  }

  /* ── save link ── */
  const saveLink = async (colId: string, link: LinkRow) => {
    setSaving(link.id); setError(''); setSaved(null)
    try {
      const res = await fetch(`/api/admin/footer/columns/${colId}/links/${link.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ labelEn: link.labelEn, labelEs: link.labelEs, labelFr: link.labelFr, labelIt: link.labelIt, href: link.href, sortOrder: link.sortOrder }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error ?? `Error ${res.status} al guardar link`)
        return
      }
      setCols(prev => prev.map(c => c.id === colId
        ? { ...c, links: c.links.map(l => l.id === link.id
            ? { ...l, labelEn: data.labelEn ?? l.labelEn, labelEs: data.labelEs ?? '', labelFr: data.labelFr ?? '', labelIt: data.labelIt ?? '', href: data.href ?? l.href, sortOrder: data.sortOrder ?? l.sortOrder }
            : l) }
        : c))
      setSaved(link.id)
      setTimeout(() => setSaved(s => (s === link.id ? null : s)), 2500)
      router.refresh()
    } catch {
      setError('Error de red al guardar link')
    } finally {
      setSaving(null)
    }
  }

  /* ── delete link ── */
  const delLink = async (colId: string, linkId: string) => {
    if (!confirm('Eliminar este link?')) return
    await fetch(`/api/admin/footer/columns/${colId}/links/${linkId}`, { method: 'DELETE' })
    setCols(prev => prev.map(c => c.id === colId ? { ...c, links: c.links.filter(l => l.id !== linkId) } : c))
    router.refresh()
  }

  /* ── add link ── */
  const addLink = async (colId: string) => {
    const res = await fetch(`/api/admin/footer/columns/${colId}/links`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ labelEn: 'New Link', labelEs: '', labelFr: '', labelIt: '', href: '/' }),
    })
    const link = await res.json()
    setCols(prev => prev.map(c => c.id === colId ? { ...c, links: [...c.links, link] } : c))
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {error && <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 font-body">{error}</div>}

      <div className="bg-blue-50 border border-blue-200 px-4 py-3">
        <p className="font-body text-[12px] text-blue-800 leading-relaxed">
          Escribí los textos normalmente, incluyendo el nombre de la tienda si querés
          (por ejemplo <span className="font-medium">Historia de {siteName}</span>).
          Si más adelante cambiás el nombre en Configuración, estos textos se actualizan solos.
        </p>
      </div>

      {cols.map(col => (
        <details key={col.id} className="border border-dior-gray-200 bg-white" open>
          <summary className="px-5 py-3 cursor-pointer bg-dior-gray-50 select-none flex items-center justify-between">
            <span className="font-display text-base font-light">{col.titleEn || 'Sin titulo'}</span>
            <button onClick={e => { e.preventDefault(); delCol(col.id, col.titleEn) }}
              className="label-dior text-[9px] text-dior-gray-400 hover:text-red-500 ml-4">Eliminar columna</button>
          </summary>
          <div className="p-5 space-y-4">
            {/* Column title */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label className="label-dior text-[9px] text-dior-gray-500 block mb-1">Titulo (EN)</label>
                <input value={col.titleEn} onChange={e => setCol(col.id, { titleEn: e.target.value })} className={inp}/>
              </div>
              <div>
                <label className="label-dior text-[9px] text-dior-gray-500 block mb-1">Titulo (ES)</label>
                <input value={col.titleEs} onChange={e => setCol(col.id, { titleEs: e.target.value })} className={inp}/>
              </div>
              <div>
                <label className="label-dior text-[9px] text-dior-gray-500 block mb-1">Titulo (FR)</label>
                <input value={col.titleFr} onChange={e => setCol(col.id, { titleFr: e.target.value })} className={inp}/>
              </div>
              <div>
                <label className="label-dior text-[9px] text-dior-gray-500 block mb-1">Titulo (IT)</label>
                <input value={col.titleIt} onChange={e => setCol(col.id, { titleIt: e.target.value })} className={inp}/>
              </div>
              <div>
                <label className="label-dior text-[9px] text-dior-gray-500 block mb-1">Orden</label>
                <input type="number" value={col.sortOrder} onChange={e => setCol(col.id, { sortOrder: Number(e.target.value) })} className={inp}/>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <button onClick={() => saveCol(col)} disabled={saving === col.id}
                className="btn-dior px-6 py-2 text-[11px] disabled:opacity-50">
                {saving === col.id ? 'Guardando...' : 'Guardar columna y links'}
              </button>
              {saved === col.id && (
                <span className="label-dior text-[10px] text-green-700">Guardado ✓</span>
              )}
              {rowError?.id === col.id && (
                <span className="font-body text-[11px] text-red-600">{rowError.msg}</span>
              )}
            </div>

            {/* Links */}
            <div className="border-t border-dior-gray-200 pt-4">
              <p className="label-dior text-[9px] text-dior-gray-500 tracking-[0.15em] mb-3">Links</p>
              <div className="space-y-3">
                {col.links.map(link => (
                  <div key={link.id} className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end pb-3 border-b border-dior-gray-100">
                    <div>
                      <label className="label-dior text-[9px] text-dior-gray-400 block mb-1">Label EN</label>
                      <input value={link.labelEn} onChange={e => setLink(col.id, link.id, { labelEn: e.target.value })} className={inp}/>
                    </div>
                    <div>
                      <label className="label-dior text-[9px] text-dior-gray-400 block mb-1">Label ES</label>
                      <input value={link.labelEs} onChange={e => setLink(col.id, link.id, { labelEs: e.target.value })} className={inp}/>
                    </div>
                    <div>
                      <label className="label-dior text-[9px] text-dior-gray-400 block mb-1">Label FR</label>
                      <input value={link.labelFr} onChange={e => setLink(col.id, link.id, { labelFr: e.target.value })} className={inp}/>
                    </div>
                    <div>
                      <label className="label-dior text-[9px] text-dior-gray-400 block mb-1">Label IT</label>
                      <input value={link.labelIt} onChange={e => setLink(col.id, link.id, { labelIt: e.target.value })} className={inp}/>
                    </div>
                    <div>
                      <label className="label-dior text-[9px] text-dior-gray-400 block mb-1">Href</label>
                      <input value={link.href} onChange={e => setLink(col.id, link.id, { href: e.target.value })} className={inp}/>
                    </div>
                    <div>
                      <label className="label-dior text-[9px] text-dior-gray-400 block mb-1">Orden</label>
                      <input type="number" value={link.sortOrder} onChange={e => setLink(col.id, link.id, { sortOrder: Number(e.target.value) })} className={inp}/>
                    </div>
                    <button onClick={() => saveLink(col.id, link)} disabled={saving === link.id}
                      className={`label-dior text-[9px] border px-2 py-2 transition-colors disabled:opacity-40 ${
                        saved === link.id
                          ? 'border-green-500 text-green-700'
                          : 'border-dior-gray-300 hover:border-dior-black'
                      }`}>
                      {saving === link.id ? '...' : saved === link.id ? '✓' : 'Guardar'}
                    </button>
                    <button onClick={() => delLink(col.id, link.id)}
                      className="label-dior text-[9px] text-dior-gray-400 hover:text-red-500 border border-dior-gray-200 px-2 py-2">
                      Eliminar
                    </button>
                  </div>
                ))}
              </div>
              <button onClick={() => addLink(col.id)}
                className="mt-3 label-dior text-[10px] text-dior-gray-600 hover:text-dior-black border border-dior-gray-300 hover:border-dior-black px-4 py-2 transition-colors">
                + Agregar link
              </button>
            </div>
          </div>
        </details>
      ))}

      <button onClick={addCol}
        className="label-dior text-[10px] text-dior-gray-600 hover:text-dior-black border border-dior-gray-300 hover:border-dior-black px-6 py-2.5 transition-colors">
        + Agregar columna
      </button>
    </div>
  )
}
