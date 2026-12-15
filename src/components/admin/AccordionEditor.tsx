'use client'

import { useState } from 'react'

export interface AccordionData {
  // EN
  description:    string    // free text (existing field, reused as "Description" section)
  details:        string[]  // Product details bullets
  shipping:       string[]  // Shipping & returns bullets
  payment:        string[]  // Payment methods bullets
  // ES
  descriptionEs:  string
  detailsEs:      string[]
  shippingEs:     string[]
  paymentEs:      string[]
}

interface BulletListProps {
  labelEn: string
  labelEs: string
  itemsEn: string[]
  itemsEs: string[]
  onChangeEn: (items: string[]) => void
  onChangeEs: (items: string[]) => void
}

const inputCls = "flex-1 border-0 border-b border-dior-gray-200 focus:border-dior-black outline-none font-body text-[13px] py-1.5 bg-transparent"

function BulletList({ labelEn, labelEs, itemsEn, itemsEs, onChangeEn, onChangeEs }: BulletListProps) {
  const [open, setOpen] = useState(true)

  const updateEn = (i: number, v: string) => { const n = [...itemsEn]; n[i] = v; onChangeEn(n) }
  const updateEs = (i: number, v: string) => { const n = [...itemsEs]; n[i] = v; onChangeEs(n) }
  const addRow   = () => { onChangeEn([...itemsEn, '']); onChangeEs([...itemsEs, '']) }
  const removeRow = (i: number) => {
    onChangeEn(itemsEn.filter((_, idx) => idx !== i))
    onChangeEs(itemsEs.filter((_, idx) => idx !== i))
  }

  // Sync lengths - EN is the source of truth for row count
  const rows = Math.max(itemsEn.length, itemsEs.length)
  const safeEn = Array.from({ length: rows }, (_, i) => itemsEn[i] ?? '')
  const safeEs = Array.from({ length: rows }, (_, i) => itemsEs[i] ?? '')

  return (
    <div className="border border-dior-gray-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 bg-dior-gray-50 hover:bg-dior-gray-100 transition-colors text-left">
        <span className="font-display text-base font-light">{labelEn}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
          <path d="m6 9 6 6 6-6"/>
        </svg>
      </button>

      {open && (
        <div className="p-4 space-y-2">
          {/* Column headers */}
          <div className="grid grid-cols-[24px_1fr_1fr_32px] gap-2 mb-1">
            <span/>
            <span className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em]">EN</span>
            <span className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em]">ES</span>
            <span/>
          </div>

          {/* Rows */}
          {rows === 0 ? (
            <p className="font-body text-[12px] text-dior-gray-400 text-center py-2">Sin items. Agrega uno.</p>
          ) : (
            safeEn.map((en, i) => (
              <div key={i} className="grid grid-cols-[24px_1fr_1fr_32px] gap-2 items-center">
                <span className="label-dior text-[9px] text-dior-gray-400 text-center">-</span>
                <input
                  value={en}
                  onChange={e => updateEn(i, e.target.value)}
                  placeholder="Item en ingles..."
                  className={inputCls}
                />
                <input
                  value={safeEs[i]}
                  onChange={e => updateEs(i, e.target.value)}
                  placeholder="Item en espanol..."
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => removeRow(i)}
                  className="w-7 h-7 flex items-center justify-center text-dior-gray-400 hover:text-red-500 transition-colors shrink-0">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6 6 18M6 6l12 12"/>
                  </svg>
                </button>
              </div>
            ))
          )}

          <button
            type="button"
            onClick={addRow}
            className="mt-2 label-dior text-[10px] text-dior-gray-500 hover:text-dior-black border border-dior-gray-200 hover:border-dior-black px-4 py-1.5 transition-colors">
            + Agregar item
          </button>
        </div>
      )}
    </div>
  )
}

interface Props {
  value:    AccordionData
  onChange: (data: AccordionData) => void
}

export function AccordionEditor({ value, onChange }: Props) {
  const set = (key: keyof AccordionData, v: string | string[]) => onChange({ ...value, [key]: v })

  return (
    <div className="space-y-3">
      {/* Description - free text EN/ES */}
      <div className="border border-dior-gray-200 bg-white">
        <div className="px-4 py-3 bg-dior-gray-50 font-display text-base font-light">Description</div>
        <div className="p-4 grid grid-cols-2 gap-4">
          <div>
            <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] block mb-1.5">EN</label>
            <textarea
              rows={3}
              value={value.description}
              onChange={e => set('description', e.target.value)}
              placeholder="Main product description..."
              className="w-full border border-dior-gray-200 focus:border-dior-black outline-none font-body text-[13px] p-2.5 resize-none bg-white"
            />
          </div>
          <div>
            <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] block mb-1.5">ES</label>
            <textarea
              rows={3}
              value={value.descriptionEs}
              onChange={e => set('descriptionEs', e.target.value)}
              placeholder="Descripcion principal..."
              className="w-full border border-dior-gray-200 focus:border-dior-black outline-none font-body text-[13px] p-2.5 resize-none bg-white"
            />
          </div>
        </div>
      </div>

      {/* Product details */}
      <BulletList
        labelEn="Product details"
        labelEs="Detalles del producto"
        itemsEn={value.details}
        itemsEs={value.detailsEs}
        onChangeEn={v => set('details', v)}
        onChangeEs={v => set('detailsEs', v)}
      />

      {/* Shipping & returns */}
      <BulletList
        labelEn="Shipping & returns"
        labelEs="Envios y devoluciones"
        itemsEn={value.shipping}
        itemsEs={value.shippingEs}
        onChangeEn={v => set('shipping', v)}
        onChangeEs={v => set('shippingEs', v)}
      />

      {/* Payment methods */}
      <BulletList
        labelEn="Payment methods"
        labelEs="Metodos de pago"
        itemsEn={value.payment}
        itemsEs={value.paymentEs}
        onChangeEn={v => set('payment', v)}
        onChangeEs={v => set('paymentEs', v)}
      />
    </div>
  )
}

// Re-exported here for convenience so existing imports from this file
// keep working, but the actual implementation lives in a non-client
// module so it can also be called from Server Components.
export { parseItems, serializeItems } from '@/lib/accordion-items'
