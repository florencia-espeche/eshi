'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface PageFormData {
  id?: string
  slug: string
  title: string
  titleEs: string
  titleFr: string
  titleIt: string
  content: string
  contentEs: string
  contentFr: string
  contentIt: string
}

const EMPTY: PageFormData = { slug: '', title: '', titleEs: '', titleFr: '', titleIt: '', content: '', contentEs: '', contentFr: '', contentIt: '' }

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

const inputCls = "w-full border border-dior-gray-300 px-3 py-2.5 font-body text-sm outline-none focus:border-dior-black bg-white"
const textareaCls = inputCls + " resize-y font-mono text-[13px] leading-relaxed"

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label className="label-dior text-[9px] text-dior-gray-500 tracking-[0.15em] block mb-1.5">{label}</label>
      {children}
      {hint && <p className="font-body text-[11px] text-dior-gray-400 mt-1">{hint}</p>}
    </div>
  )
}

export function PageForm({
  initial, slugLocked,
}: {
  initial?: Partial<PageFormData>
  slugLocked?: boolean
}) {
  const [data, setData] = useState<PageFormData>({ ...EMPTY, ...initial })
  const [slugTouched, setSlugTouched] = useState(!!initial?.slug)
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState('')
  const router = useRouter()
  const isEdit = !!data.id

  const set = (key: keyof PageFormData, value: string) => setData(prev => ({ ...prev, [key]: value }))

  const handleTitleChange = (value: string) => {
    set('title', value)
    if (!slugTouched) set('slug', slugify(value))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setError('')

    try {
      const url    = isEdit ? `/api/admin/pages/${data.id}` : '/api/admin/pages'
      const method = isEdit ? 'PATCH' : 'POST'
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      const result = await res.json()
      if (!res.ok) { setError(result.error ?? 'Error al guardar'); setSaving(false); return }
      router.push('/admin/pages')
      router.refresh()
    } catch {
      setError('Error de red al guardar')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-3xl">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 font-body">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Titulo (EN)">
          <input required value={data.title} onChange={e => handleTitleChange(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Titulo (ES)">
          <input value={data.titleEs} onChange={e => set('titleEs', e.target.value)} className={inputCls} />
        </Field>
        <Field label="Titulo (FR)">
          <input value={data.titleFr} onChange={e => set('titleFr', e.target.value)} className={inputCls} />
        </Field>
        <Field label="Titulo (IT)">
          <input value={data.titleIt} onChange={e => set('titleIt', e.target.value)} className={inputCls} />
        </Field>
      </div>

      <Field label="Slug" hint={slugLocked ? 'Esta pagina esta enlazada desde el sitio; el slug no se puede cambiar.' : 'Usado en la URL: /{slug}'}>
        <input
          required disabled={slugLocked} value={data.slug}
          onChange={e => { setSlugTouched(true); set('slug', slugify(e.target.value)) }}
          className={inputCls + (slugLocked ? ' bg-dior-gray-100 text-dior-gray-400 cursor-not-allowed' : '')}
        />
      </Field>

      <Field label="Contenido (EN)" hint="Separa los parrafos con una linea en blanco.">
        <textarea required rows={10} value={data.content} onChange={e => set('content', e.target.value)} className={textareaCls} />
      </Field>

      <Field label="Contenido (ES)" hint="Si se deja vacio, el sitio mostrara el contenido en ingles como respaldo.">
        <textarea rows={10} value={data.contentEs} onChange={e => set('contentEs', e.target.value)} className={textareaCls} />
      </Field>

      <Field label="Contenido (FR)" hint="Si se deja vacio, el sitio mostrara el contenido en ingles como respaldo.">
        <textarea rows={10} value={data.contentFr} onChange={e => set('contentFr', e.target.value)} className={textareaCls} />
      </Field>

      <Field label="Contenido (IT)" hint="Si se deja vacio, el sitio mostrara el contenido en ingles como respaldo.">
        <textarea rows={10} value={data.contentIt} onChange={e => set('contentIt', e.target.value)} className={textareaCls} />
      </Field>

      <div className="flex items-center gap-4 pt-4 border-t border-dior-gray-200">
        <button type="submit" disabled={saving} className="btn-dior px-10 py-3 text-[11px] disabled:opacity-50">
          {saving ? 'Guardando...' : isEdit ? 'Guardar Cambios' : 'Crear Pagina'}
        </button>
        <button type="button" onClick={() => router.push('/admin/pages')}
          className="label-dior text-[10px] text-dior-gray-500 hover:text-dior-black">
          Cancelar
        </button>
      </div>
    </form>
  )
}
