'use client'

import { ColorPicker } from './ColorPicker'

interface VariantRow {
  _key: string
  size: string
  color: string
  sku: string
  stock: number
  price: string
}

const inputCls = "w-full border border-dior-gray-300 px-2.5 py-2 font-body text-[13px] outline-none focus:border-dior-black bg-white"

export function VariantEditor({
  variants, onChange, knownColors,
}: {
  variants: VariantRow[]
  onChange: (variants: VariantRow[]) => void
  knownColors: string[]
}) {
  const update = (key: string, field: keyof VariantRow, value: string | number) => {
    onChange(variants.map(v => v._key === key ? { ...v, [field]: value } : v))
  }

  const remove = (key: string) => onChange(variants.filter(v => v._key !== key))

  const add = () => onChange([
    ...variants,
    { _key: crypto.randomUUID(), size: '', color: knownColors[0] ?? '', sku: '', stock: 0, price: '' },
  ])

  return (
    <div>
      <div className="grid grid-cols-[1fr_1fr_1.4fr_0.8fr_0.9fr_32px] gap-2 mb-2 px-1">
        {['Talle', 'Color', 'SKU', 'Stock', 'Precio (opc.)', ''].map(h => (
          <span key={h} className="label-dior text-[9px] text-dior-gray-400 tracking-[0.1em]">{h}</span>
        ))}
      </div>
      <div className="space-y-2">
        {variants.map(v => (
          <div key={v._key} className="grid grid-cols-[1fr_1fr_1.4fr_0.8fr_0.9fr_32px] gap-2 items-center">
            <input value={v.size} onChange={e => update(v._key, 'size', e.target.value)}
              placeholder="ONE SIZE" className={inputCls} list="size-suggestions" />
            <ColorPicker value={v.color} onChange={val => update(v._key, 'color', val)} inputClassName={inputCls} />
            <input value={v.sku} onChange={e => update(v._key, 'sku', e.target.value)}
              placeholder="SKU-001" className={inputCls} />
            <input type="number" value={v.stock} onChange={e => update(v._key, 'stock', Number(e.target.value))}
              className={inputCls} />
            <input type="number" value={v.price} onChange={e => update(v._key, 'price', e.target.value)}
              placeholder="-" className={inputCls} />
            <button type="button" onClick={() => remove(v._key)}
              className="w-8 h-8 flex items-center justify-center text-dior-gray-400 hover:text-red-500 transition-colors">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M18 6 6 18M6 6l12 12"/>
              </svg>
            </button>
          </div>
        ))}
      </div>

      <datalist id="size-suggestions">
        {['ONE SIZE','XXS','XS','S','M','L','XL','XXL','35','36','37','38','39','40','41','42','43','44','45'].map(s => (
          <option key={s} value={s} />
        ))}
      </datalist>

      <button type="button" onClick={add}
        className="mt-3 label-dior text-[10px] text-dior-gray-600 hover:text-dior-black border border-dior-gray-300 hover:border-dior-black px-4 py-2 transition-colors">
        + Agregar variante
      </button>

      {variants.length === 0 && (
        <p className="font-body text-[12px] text-dior-gray-400 mt-2">
          Sin variantes. El producto no se podra agregar al carrito hasta tener al menos una.
        </p>
      )}
    </div>
  )
}

export type { VariantRow }
