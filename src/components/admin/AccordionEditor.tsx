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
  // FR
  descriptionFr:  string
  detailsFr:      string[]
  shippingFr:     string[]
  paymentFr:      string[]
  // IT
  descriptionIt:  string
  detailsIt:      string[]
  shippingIt:     string[]
  paymentIt:      string[]
}

type ListKey = 'details' | 'shipping' | 'payment'

interface BulletListProps {
  label: string
  keyName: ListKey
  value: AccordionData
  onChange: (data: AccordionData) => void
}

const SUF = ['', 'Es', 'Fr', 'It'] as const
const HEAD = ['EN', 'ES', 'FR', 'IT']
const PLACEHOLDER = ['Item en ingles', 'Item en espanol', 'Item en frances', 'Item en italiano']

const inputCls = "w-full min-w-0 border-0 border-b border-dior-gray-200 focus:border-dior-black outline-none font-body text-[13px] py-1.5 bg-transparent"

function BulletList({ label, keyName, value, onChange }: BulletListProps) {
  const [open, setOpen] = useState(true)

  const listOf = (i: number): string[] => (value as any)[keyName + SUF[i]] ?? []
  const lists = [0, 1, 2, 3].map(listOf)
  const rows = Math.max(...lists.map(l => l.length))
  const safe = lists.map(l => Array.from({ length: rows }, (_, i) => l[i] ?? ''))

  const apply = (next: string[][]) => {
    const out: any = { ...value }
    next.forEach((l, i) => { out[keyName + SUF[i]] = l })
    onChange(out)
  }
  const update = (col: number, row: number, v: string) => {
    const next = safe.map(l => [...l])
    next[col][row] = v
    apply(next)
  }
  const addRow = () => apply(safe.map(l => [...l, '']))
  const removeRow = (row: number) => apply(safe.map(l => l.filter((_, idx) => idx !== row)))

  return (
    <div className="border border-dior-gray-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 bg-dior-gray-50 hover:bg-dior-gray-100 transition-colors text-left">
        <span className="font-display text-base font-light">{label}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
          <path d="m6 9 6 6 6-6"/>
        </svg>
      </button>

      {open && (
        <div className="p-4 space-y-2">
          {rows === 0 ? (
            <p className="font-body text-[12px] text-dior-gray-400 text-center py-2">Sin items. Agrega uno.</p>
          ) : (
            Array.from({ length: rows }, (_, i) => (
              <div key={i} className="border-b border-dior-gray-100 pb-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                  {[0, 1, 2, 3].map(c => (
                    <div key={c} className="flex items-center gap-2">
                      <span className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] w-5 shrink-0">{HEAD[c]}</span>
                      <input
                        value={safe[c][i]}
                        onChange={e => update(c, i, e.target.value)}
                        placeholder={PLACEHOLDER[c]}
                        className={inputCls}
                      />
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => removeRow(i)}
                  className="mt-1 label-dior text-[9px] text-dior-gray-400 hover:text-red-500 transition-colors">
                  Quitar item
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

  const descFields: { key: keyof AccordionData; label: string; ph: string }[] = [
    { key: 'description',   label: 'EN', ph: 'Main product description' },
    { key: 'descriptionEs', label: 'ES', ph: 'Descripcion principal' },
    { key: 'descriptionFr', label: 'FR', ph: 'Description principale' },
    { key: 'descriptionIt', label: 'IT', ph: 'Descrizione principale' },
  ]

  return (
    <div className="space-y-3">
      {/* Description - free text EN/ES/FR/IT */}
      <div className="border border-dior-gray-200 bg-white">
        <div className="px-4 py-3 bg-dior-gray-50 font-display text-base font-light">Description</div>
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {descFields.map(f => (
            <div key={f.key}>
              <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] block mb-1.5">{f.label}</label>
              <textarea
                rows={3}
                value={value[f.key] as string}
                onChange={e => set(f.key, e.target.value)}
                placeholder={f.ph}
                className="w-full border border-dior-gray-200 focus:border-dior-black outline-none font-body text-[13px] p-2.5 resize-none bg-white"
              />
            </div>
          ))}
        </div>
      </div>

      <BulletList label="Product details"    keyName="details"  value={value} onChange={onChange}/>
      <BulletList label="Shipping & returns" keyName="shipping" value={value} onChange={onChange}/>
      <BulletList label="Payment methods"    keyName="payment"  value={value} onChange={onChange}/>
    </div>
  )
}

// Re-exported here for convenience so existing imports from this file
// keep working, but the actual implementation lives in a non-client
// module so it can also be called from Server Components.
export { parseItems, serializeItems } from '@/lib/accordion-items'
