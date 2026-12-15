'use client'

import { useState } from 'react'

interface Section {
  title:  string
  body:   string   | null  // free text (Description)
  items:  string[]          // bullet list
}

function AccordionItem({ title, body, items }: Section) {
  const [open, setOpen] = useState(false)
  const hasContent = body?.trim() || items.length > 0
  if (!hasContent) return null

  return (
    <div className="border-t border-dior-gray-200">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between py-4 text-left group">
        <span className="font-body text-sm text-dior-black tracking-[0.05em] group-hover:text-dior-gray-500 transition-colors">
          {title}
        </span>
        <svg
          width="14" height="14" viewBox="0 0 24 24"
          fill="none" stroke="currentColor" strokeWidth="1.5"
          className="shrink-0 text-dior-gray-400 transition-transform duration-200"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}>
          <path d="m6 9 6 6 6-6"/>
        </svg>
      </button>

      {open && (
        <div className="pb-5 space-y-2">
          {/* Free text (Description section) */}
          {body?.trim() && (
            <p className="font-body text-sm text-dior-gray-600 leading-relaxed">
              {body}
            </p>
          )}
          {/* Bullet list */}
          {items.length > 0 && (
            <ul className="space-y-1.5">
              {items.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 font-body text-sm text-dior-gray-600">
                  <span className="mt-[5px] w-1 h-1 rounded-full bg-dior-gray-400 shrink-0"/>
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

interface Props {
  lang:           string
  description:    string | null
  descriptionEs:  string | null
  details:        string | null  // JSON array
  detailsEs:      string | null
  shipping:       string | null
  shippingEs:     string | null
  payment:        string | null
  paymentEs:      string | null
}

function parse(json: string | null | undefined): string[] {
  if (!json) return []
  try { const p = JSON.parse(json); return Array.isArray(p) ? p.filter(Boolean) : [] }
  catch { return [] }
}

const LABELS = {
  en: { description: 'Description', details: 'Product details', shipping: 'Shipping & returns', payment: 'Payment methods' },
  es: { description: 'Descripcion', details: 'Detalles del producto', shipping: 'Envios y devoluciones', payment: 'Metodos de pago' },
}

export function ProductAccordion({
  lang,
  description, descriptionEs,
  details, detailsEs,
  shipping, shippingEs,
  payment, paymentEs,
}: Props) {
  const isEs = lang === 'es'
  const L    = isEs ? LABELS.es : LABELS.en

  const sections: Section[] = [
    {
      title: L.description,
      body:  (isEs ? descriptionEs : description) ?? null,
      items: [],
    },
    {
      title: L.details,
      body:  null,
      items: parse(isEs ? detailsEs : details),
    },
    {
      title: L.shipping,
      body:  null,
      items: parse(isEs ? shippingEs : shipping),
    },
    {
      title: L.payment,
      body:  null,
      items: parse(isEs ? paymentEs : payment),
    },
  ]

  // Only render if at least one section has content
  if (!sections.some(s => s.body?.trim() || s.items.length > 0)) return null

  return (
    <div className="border-b border-dior-gray-200">
      {sections.map(s => (
        <AccordionItem key={s.title} {...s}/>
      ))}
    </div>
  )
}
