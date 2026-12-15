'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { MediaInput } from './MediaInput'

import { type CategoryOption, buildCategoryOptions } from '@/lib/category-options'
import { CategorySelect } from './CategorySelect'

interface CategoryFormData {
  id?: string
  name: string
  slug: string
  description: string
  nameEs: string
  nameFr: string
  nameIt: string
  descriptionEs: string
  descriptionFr: string
  descriptionIt: string
  sortOrder: number
  parentId: string

  heroImage1: string
  heroImage2: string
  heroVideo1: string
  heroVideo2: string

  menuCard1Type: 'image' | 'video' | ''
  menuCard1Src: string
  menuCard1Poster: string
  menuCard1Label: string
  menuCard1LabelEs: string
  menuCard1LabelFr: string
  menuCard1LabelIt: string
  menuCard1Href: string

  menuCard2Type: 'image' | 'video' | ''
  menuCard2Src: string
  menuCard2Poster: string
  menuCard2Label: string
  menuCard2LabelEs: string
  menuCard2LabelFr: string
  menuCard2LabelIt: string
  menuCard2Href: string

  menuCard3Type: 'image' | 'video' | ''
  menuCard3Src: string
  menuCard3Poster: string
  menuCard3Label: string
  menuCard3LabelEs: string
  menuCard3LabelFr: string
  menuCard3LabelIt: string
  menuCard3Href: string

  menuCard4Type: 'image' | 'video' | ''
  menuCard4Src: string
  menuCard4Poster: string
  menuCard4Label: string
  menuCard4LabelEs: string
  menuCard4LabelFr: string
  menuCard4LabelIt: string
  menuCard4Href: string
}

const EMPTY: CategoryFormData = {
  name: '', slug: '', description: '', nameEs: '', nameFr: '', nameIt: '', descriptionEs: '', descriptionFr: '', descriptionIt: '',
  sortOrder: 0, parentId: '',
  heroImage1: '', heroImage2: '', heroVideo1: '', heroVideo2: '',
  menuCard1Type: '', menuCard1Src: '', menuCard1Poster: '', menuCard1Label: '', menuCard1LabelEs: '', menuCard1LabelFr: '', menuCard1LabelIt: '', menuCard1Href: '',
  menuCard2Type: '', menuCard2Src: '', menuCard2Poster: '', menuCard2Label: '', menuCard2LabelEs: '', menuCard2LabelFr: '', menuCard2LabelIt: '', menuCard2Href: '',
  menuCard3Type: '', menuCard3Src: '', menuCard3Poster: '', menuCard3Label: '', menuCard3LabelEs: '', menuCard3LabelFr: '', menuCard3LabelIt: '', menuCard3Href: '',
  menuCard4Type: '', menuCard4Src: '', menuCard4Poster: '', menuCard4Label: '', menuCard4LabelEs: '', menuCard4LabelFr: '', menuCard4LabelIt: '', menuCard4Href: '',
}

function slugify(s: string) {
  return s.toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label className="label-dior text-[9px] text-dior-gray-500 tracking-[0.15em] block mb-1.5">
        {label}
      </label>
      {children}
      {hint && <p className="font-body text-[11px] text-dior-gray-400 mt-1">{hint}</p>}
    </div>
  )
}

const inputCls = "w-full border border-dior-gray-300 px-3 py-2.5 font-body text-sm outline-none focus:border-dior-black bg-white"
const textareaCls = inputCls + " resize-none"

function MenuCardEditor({
  index, data, onChange,
}: {
  index: 1 | 2 | 3 | 4
  data: CategoryFormData
  onChange: (key: keyof CategoryFormData, value: string) => void
}) {
  const typeKey  = `menuCard${index}Type`    as keyof CategoryFormData
  const srcKey   = `menuCard${index}Src`     as keyof CategoryFormData
  const posterKey= `menuCard${index}Poster`  as keyof CategoryFormData
  const labelKey = `menuCard${index}Label`   as keyof CategoryFormData
  const labelEsKey = `menuCard${index}LabelEs` as keyof CategoryFormData
  const labelFrKey = `menuCard${index}LabelFr` as keyof CategoryFormData
  const labelItKey = `menuCard${index}LabelIt` as keyof CategoryFormData
  const hrefKey  = `menuCard${index}Href`    as keyof CategoryFormData

  const type = data[typeKey] as string

  return (
    <div className="border border-dior-gray-200 p-4 bg-dior-gray-50/50">
      <p className="label-dior text-[9px] text-dior-black tracking-[0.15em] mb-3">Card {index}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Tipo">
          <select value={type} onChange={e => onChange(typeKey, e.target.value)} className={inputCls}>
            <option value="">-- ninguno --</option>
            <option value="image">Imagen</option>
            <option value="video">Video</option>
          </select>
        </Field>
        <Field label="Link (href)">
          <input value={data[hrefKey] as string} onChange={e => onChange(hrefKey, e.target.value)}
            placeholder="/collections/women-bags" className={inputCls}/>
        </Field>
      </div>
      {type && (
        <div className="grid grid-cols-2 gap-3 mt-3">
          <Field label={type === 'video' ? 'URL del video (mp4)' : 'URL de la imagen'}>
            <MediaInput
              value={data[srcKey] as string}
              onChange={(_r, url) => onChange(srcKey, url)}
              accept={type === 'video' ? 'video' : 'image'}
              folder="dior/menu"
            />
          </Field>
          {type === 'video' && (
            <Field label="Poster (imagen de portada del video)">
              <MediaInput
                value={data[posterKey] as string}
                onChange={(_r, url) => onChange(posterKey, url)}
                accept="image"
                folder="dior/menu"
              />
            </Field>
          )}
          <Field label="Label (EN)">
            <input value={data[labelKey] as string} onChange={e => onChange(labelKey, e.target.value)}
              placeholder="Ej: Bolso Icónico" className={inputCls}/>
          </Field>
          <Field label="Label (ES)">
            <input value={data[labelEsKey] as string} onChange={e => onChange(labelEsKey, e.target.value)}
              placeholder="Ej: Bolso Icónico" className={inputCls}/>
          </Field>
          <Field label="Label (FR)">
            <input value={data[labelFrKey] as string} onChange={e => onChange(labelFrKey, e.target.value)}
              placeholder="Ex : Sac iconique" className={inputCls}/>
          </Field>
          <Field label="Label (IT)">
            <input value={data[labelItKey] as string} onChange={e => onChange(labelItKey, e.target.value)}
              placeholder="Es: Borsa iconica" className={inputCls}/>
          </Field>
        </div>
      )}
    </div>
  )
}

export function CategoryForm({
  initial, categories, defaultParentId,
}: {
  initial?: Partial<CategoryFormData>
  categories: CategoryOption[]
  defaultParentId?: string
}) {
  const [data, setData] = useState<CategoryFormData>({
    ...EMPTY, ...initial, parentId: initial?.parentId ?? defaultParentId ?? '',
  })
  const [slugTouched, setSlugTouched] = useState(!!initial?.slug)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const isEdit = !!data.id

  const set = (key: keyof CategoryFormData, value: string | number) => {
    setData(prev => ({ ...prev, [key]: value }))
  }

  const handleNameChange = (value: string) => {
    set('name', value)
    if (!slugTouched) set('slug', slugify(value))
  }

  // Prevent selecting self or a descendant as parent (only relevant on edit)
  const validParents = categories.filter(c => c.id !== data.id)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setError('')

    const payload = {
      ...data,
      parentId: data.parentId || null,
      sortOrder: Number(data.sortOrder) || 0,
    }

    try {
      const url    = isEdit ? `/api/admin/categories/${data.id}` : '/api/admin/categories'
      const method = isEdit ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await res.json()
      if (!res.ok) { setError(result.error ?? 'Error al guardar'); setSaving(false); return }
      router.push('/admin/categories')
      router.refresh()
    } catch {
      setError('Error de red al guardar')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-10 max-w-4xl">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 font-body">
          {error}
        </div>
      )}

      {/* Basic data */}
      <section>
        <h2 className="font-display text-lg font-light mb-4 border-b border-dior-gray-200 pb-3">Datos Basicos</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Nombre (EN)">
            <input required value={data.name} onChange={e => handleNameChange(e.target.value)} className={inputCls}/>
          </Field>
          <Field label="Nombre (ES)">
            <input value={data.nameEs} onChange={e => set('nameEs', e.target.value)} className={inputCls}/>
          </Field>
          <Field label="Nombre (FR)">
            <input value={data.nameFr} onChange={e => set('nameFr', e.target.value)} className={inputCls}/>
          </Field>
          <Field label="Nombre (IT)">
            <input value={data.nameIt} onChange={e => set('nameIt', e.target.value)} className={inputCls}/>
          </Field>
          <Field label="Slug" hint="Usado en la URL: /collections/{slug}">
            <input required value={data.slug}
              onChange={e => { setSlugTouched(true); set('slug', slugify(e.target.value)) }}
              className={inputCls}/>
          </Field>
          <Field label="Orden (sortOrder)">
            <input type="number" value={data.sortOrder} onChange={e => set('sortOrder', e.target.value)} className={inputCls}/>
          </Field>
          <Field label="Descripcion (EN)">
            <textarea rows={3} value={data.description} onChange={e => set('description', e.target.value)} className={textareaCls}/>
          </Field>
          <Field label="Descripcion (ES)">
            <textarea rows={3} value={data.descriptionEs} onChange={e => set('descriptionEs', e.target.value)} className={textareaCls}/>
          </Field>
          <Field label="Descripcion (FR)">
            <textarea rows={3} value={data.descriptionFr} onChange={e => set('descriptionFr', e.target.value)} className={textareaCls}/>
          </Field>
          <Field label="Descripcion (IT)">
            <textarea rows={3} value={data.descriptionIt} onChange={e => set('descriptionIt', e.target.value)} className={textareaCls}/>
          </Field>
        </div>
      </section>

      {/* Hierarchy */}
      <section>
        <h2 className="font-display text-lg font-light mb-4 border-b border-dior-gray-200 pb-3">Jerarquia</h2>
        <Field label="Categoria padre" hint="Dejar vacio para que sea una categoria raiz">
          <CategorySelect
            value={data.parentId}
            onChange={v => set('parentId', v)}
            options={buildCategoryOptions(validParents)}
            placeholder="── Raiz (sin categoria padre) ──"
          />
        </Field>
      </section>

      {/* Hero media */}
      <section>
        <h2 className="font-display text-lg font-light mb-4 border-b border-dior-gray-200 pb-3">
          Hero (pagina de la coleccion)
        </h2>
        <div className="grid grid-cols-2 gap-6">
          <Field label="Imagen Hero 1 (principal)">
            <MediaInput value={data.heroImage1} onChange={(_r, url) => set('heroImage1', url)} accept="image" folder="dior/categories"/>
          </Field>
          <Field label="Imagen Hero 2 (alternativa)">
            <MediaInput value={data.heroImage2} onChange={(_r, url) => set('heroImage2', url)} accept="image" folder="dior/categories"/>
          </Field>
          <Field label="Video Hero 1 (mp4)">
            <MediaInput value={data.heroVideo1} onChange={(_r, url) => set('heroVideo1', url)} accept="video" folder="dior/categories"/>
          </Field>
          <Field label="Video Hero 2">
            <MediaInput value={data.heroVideo2} onChange={(_r, url) => set('heroVideo2', url)} accept="video" folder="dior/categories"/>
          </Field>
        </div>
      </section>

      {/* Mega-menu cards */}
      <section>
        <h2 className="font-display text-lg font-light mb-1 border-b border-dior-gray-200 pb-3">
          Mega-Menu (grilla 2x2)
        </h2>
        <p className="font-body text-[12px] text-dior-gray-500 mb-4 mt-2">
          Estas 4 cards se muestran cuando esta categoria esta activa en el mega-menu de navegacion.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <MenuCardEditor index={1} data={data} onChange={(k, v) => set(k, v)} />
          <MenuCardEditor index={2} data={data} onChange={(k, v) => set(k, v)} />
          <MenuCardEditor index={3} data={data} onChange={(k, v) => set(k, v)} />
          <MenuCardEditor index={4} data={data} onChange={(k, v) => set(k, v)} />
        </div>
      </section>

      <div className="flex items-center gap-4 pt-4 border-t border-dior-gray-200">
        <button type="submit" disabled={saving} className="btn-dior px-10 py-3 text-[11px] disabled:opacity-50">
          {saving ? 'Guardando...' : isEdit ? 'Guardar Cambios' : 'Crear Categoria'}
        </button>
        <button type="button" onClick={() => router.push('/admin/categories')}
          className="label-dior text-[10px] text-dior-gray-500 hover:text-dior-black">
          Cancelar
        </button>
      </div>
    </form>
  )
}
