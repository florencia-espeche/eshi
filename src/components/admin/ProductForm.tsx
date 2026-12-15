'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { VariantEditor, type VariantRow } from './VariantEditor'
import { ImageEditor, type ImageRow } from './ImageEditor'
import { AccordionEditor, type AccordionData, parseItems, serializeItems } from './AccordionEditor'

import { type CategoryOption, buildCategoryOptions } from '@/lib/category-options'
import { CategorySelect } from './CategorySelect'

interface ProductFormData {
  id?: string
  name: string; slug: string; nameEs: string; nameFr: string; nameIt: string
  price: string; compareAt: string
  categoryId: string
  gender: 'WOMEN' | 'MEN' | 'KIDS' | 'UNISEX'
  featured: boolean; isNew: boolean
}

const EMPTY: ProductFormData = {
  name: '', slug: '', nameEs: '', nameFr: '', nameIt: '',
  price: '', compareAt: '', categoryId: '',
  gender: 'WOMEN', featured: false, isNew: true,
}

const EMPTY_ACCORDION: AccordionData = {
  description: '', descriptionEs: '', descriptionFr: '', descriptionIt: '',
  details: [], detailsEs: [], detailsFr: [], detailsIt: [],
  shipping: [], shippingEs: [], shippingFr: [], shippingIt: [],
  payment: [], paymentEs: [], paymentFr: [], paymentIt: [],
}

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

const inputCls = "w-full border border-dior-gray-300 px-3 py-2.5 font-body text-sm outline-none focus:border-dior-black bg-white"

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label className="label-dior text-[9px] text-dior-gray-500 tracking-[0.15em] block mb-1.5">{label}</label>
      {children}
      {hint && <p className="font-body text-[11px] text-dior-gray-400 mt-1">{hint}</p>}
    </div>
  )
}

export function ProductForm({
  initial, initialAccordion, categories, initialVariants, initialImages,
}: {
  initial?:          Partial<ProductFormData>
  initialAccordion?: Partial<AccordionData>
  categories:        CategoryOption[]
  initialVariants?:  VariantRow[]
  initialImages?:    ImageRow[]
}) {
  const [data, setData]         = useState<ProductFormData>({ ...EMPTY, ...initial })
  const [accordion, setAccordion] = useState<AccordionData>({ ...EMPTY_ACCORDION, ...initialAccordion })
  const [variants, setVariants] = useState<VariantRow[]>(initialVariants ?? [])
  const [images, setImages]     = useState<ImageRow[]>(initialImages ?? [])
  const [slugTouched, setSlugTouched] = useState(!!initial?.slug)
  const [saving, setSaving]     = useState(false)
  const [error, setError]       = useState('')
  const router = useRouter()
  const isEdit = !!data.id

  const set = (key: keyof ProductFormData, value: string | boolean) =>
    setData(prev => ({ ...prev, [key]: value }))

  const handleNameChange = (value: string) => {
    set('name', value)
    if (!slugTouched) set('slug', slugify(value))
  }

  const knownColors = useMemo(() => {
    const s = new Set<string>()
    variants.forEach(v => { if (v.color.trim()) s.add(v.color.trim()) })
    return Array.from(s)
  }, [variants])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!data.name.trim())   { setError('El nombre es obligatorio'); return }
    if (!data.slug.trim())   { setError('El slug es obligatorio'); return }
    if (!data.categoryId)    { setError('Selecciona una categoria'); return }
    if (!data.price || isNaN(Number(data.price))) { setError('El precio debe ser un numero valido'); return }
    const badVariant = variants.find(v => !v.sku.trim())
    if (badVariant) { setError('Todas las variantes necesitan un SKU'); return }
    const badImage = images.find(img => !img.url.trim())
    if (badImage) { setError('Hay imagenes sin URL. Completalas o eliminalas.'); return }

    setSaving(true)
    const payload = {
      ...data,
      price:    Number(data.price),
      compareAt: data.compareAt ? Number(data.compareAt) : null,
      // Accordion fields
      description:        accordion.description,
      descriptionEs:      accordion.descriptionEs,
      descriptionFr:      accordion.descriptionFr,
      descriptionIt:      accordion.descriptionIt,
      accordionDetails:   serializeItems(accordion.details),
      accordionDetailsEs: serializeItems(accordion.detailsEs),
      accordionDetailsFr: serializeItems(accordion.detailsFr),
      accordionDetailsIt: serializeItems(accordion.detailsIt),
      accordionShipping:  serializeItems(accordion.shipping),
      accordionShippingEs:serializeItems(accordion.shippingEs),
      accordionShippingFr:serializeItems(accordion.shippingFr),
      accordionShippingIt:serializeItems(accordion.shippingIt),
      accordionPayment:   serializeItems(accordion.payment),
      accordionPaymentEs: serializeItems(accordion.paymentEs),
      accordionPaymentFr: serializeItems(accordion.paymentFr),
      accordionPaymentIt: serializeItems(accordion.paymentIt),
      variants: variants.map(v => ({
        size: v.size || null, color: v.color || null, sku: v.sku,
        stock: Number(v.stock) || 0,
        price: v.price !== '' ? Number(v.price) : null,
      })),
      images: images.map((img, i) => ({
        url: img.url, color: img.color || null, position: i,
        cloudinaryPublicId: img.cloudinaryPublicId ?? null,
        videoUrl:           (img as any).videoUrl ?? null,
      })),
    }

    try {
      const url    = isEdit ? `/api/admin/products/${data.id}` : '/api/admin/products'
      const method = isEdit ? 'PATCH' : 'POST'
      const res    = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await res.json()
      if (!res.ok) { setError(result.error ?? `Error del servidor (${res.status})`); setSaving(false); return }
      router.push('/admin/products')
      router.refresh()
    } catch {
      setError('Error de red. Verifica tu conexion.')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-10 max-w-4xl">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 font-body rounded-sm">
          {error}
        </div>
      )}

      {/* Basic data */}
      <section>
        <h2 className="font-display text-lg font-light mb-4 border-b border-dior-gray-200 pb-3">Datos Basicos</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Nombre (EN) *">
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
          <Field label="Slug *" hint="/product/{slug}">
            <input required value={data.slug}
              onChange={e => { setSlugTouched(true); set('slug', slugify(e.target.value)) }}
              className={inputCls}/>
          </Field>
          <Field label="Categoria *">
            <CategorySelect
              value={data.categoryId}
              onChange={v => set('categoryId', v)}
              options={buildCategoryOptions(categories)}
              placeholder="-- Seleccionar categoria --"
            />
          </Field>
        </div>
      </section>

      {/* Pricing */}
      <section>
        <h2 className="font-display text-lg font-light mb-4 border-b border-dior-gray-200 pb-3">Precio y Clasificacion</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Precio USD *" hint="Se convierte a ARS en tiempo real para /es">
            <input required type="number" step="0.01" min="0" value={data.price}
              onChange={e => set('price', e.target.value)} className={inputCls}/>
          </Field>
          <Field label="Precio anterior USD">
            <input type="number" step="0.01" min="0" value={data.compareAt}
              onChange={e => set('compareAt', e.target.value)} className={inputCls}/>
          </Field>
          <Field label="Genero">
            <select value={data.gender} onChange={e => set('gender', e.target.value as any)} className={inputCls}>
              <option value="WOMEN">Mujer</option>
              <option value="MEN">Hombre</option>
              <option value="KIDS">Ninos</option>
              <option value="UNISEX">Unisex</option>
            </select>
          </Field>
          <div className="flex items-end gap-6 pb-1">
            <label className="flex items-center gap-2 font-body text-sm cursor-pointer">
              <input type="checkbox" checked={data.isNew} onChange={e => set('isNew', e.target.checked)} className="w-4 h-4"/>
              Marcar como "Nuevo"
            </label>
            <label className="flex items-center gap-2 font-body text-sm cursor-pointer">
              <input type="checkbox" checked={data.featured} onChange={e => set('featured', e.target.checked)} className="w-4 h-4"/>
              Destacado en home
            </label>
          </div>
        </div>
      </section>

      {/* Description accordion */}
      <section>
        <h2 className="font-display text-lg font-light mb-1 border-b border-dior-gray-200 pb-3">Descripcion</h2>
        <p className="font-body text-[12px] text-dior-gray-500 mb-4 mt-2">
          Cada seccion se muestra como un acordeon en la pagina del producto. Los items son viñetas.
        </p>
        <AccordionEditor value={accordion} onChange={setAccordion}/>
      </section>

      {/* Variants */}
      <section>
        <h2 className="font-display text-lg font-light mb-1 border-b border-dior-gray-200 pb-3">Variantes</h2>
        <p className="font-body text-[12px] text-dior-gray-500 mb-4 mt-2">
          Cada combinacion talle + color con su propio SKU y stock.
        </p>
        <VariantEditor variants={variants} onChange={setVariants} knownColors={knownColors}/>
      </section>

      {/* Images */}
      <section>
        <h2 className="font-display text-lg font-light mb-1 border-b border-dior-gray-200 pb-3">Imagenes por Color</h2>
        <p className="font-body text-[12px] text-dior-gray-500 mb-4 mt-2">
          Las imagenes de un color solo aparecen cuando el usuario selecciona ese color.
        </p>
        <ImageEditor images={images} onChange={setImages} knownColors={knownColors}/>
      </section>

      <div className="flex items-center gap-4 pt-4 border-t border-dior-gray-200">
        <button type="submit" disabled={saving}
          className="btn-dior px-10 py-3 text-[11px] disabled:opacity-50 disabled:cursor-not-allowed">
          {saving ? 'Guardando...' : isEdit ? 'Guardar Cambios' : 'Crear Producto'}
        </button>
        <button type="button" onClick={() => router.push('/admin/products')}
          className="label-dior text-[10px] text-dior-gray-500 hover:text-dior-black transition-colors">
          Cancelar
        </button>
        {isEdit && <span className="label-dior text-[9px] text-dior-gray-400 ml-auto">ID: {data.id}</span>}
      </div>
    </form>
  )
}
