'use client'

import { useState, useEffect } from 'react'
import { useSiteName } from '@/components/SiteNameProvider'
import { pick4 } from '@/i18n/pick'

interface Props {
  lang:   string
  gender: string   // WOMEN | MEN | KIDS | UNISEX
  sizes:  string[] // actual sizes from product variants
}

// ── Size data ────────────────────────────────────────────────────────────────
const CLOTHING_WOMEN = {
  headers: ['__SITENAME__', 'FR', 'IT', 'UK', 'US', '__BUST__', '__WAIST__', '__HIP__'],
  rows: [
    ['32', '32', '36', '4',  '0',  '78-80',   '60-62',   '86-88'  ],
    ['34', '34', '38', '6',  '2',  '82-84',   '64-66',   '90-92'  ],
    ['36', '36', '40', '8',  '4',  '86-88',   '68-70',   '94-96'  ],
    ['38', '38', '42', '10', '6',  '90-92',   '72-74',   '98-100' ],
    ['40', '40', '44', '12', '8',  '94-96',   '76-78',   '102-104'],
    ['42', '42', '46', '14', '10', '98-100',  '80-82',   '106-108'],
    ['44', '44', '48', '16', '12', '102-104', '84-86',   '110-112'],
    ['46', '46', '50', '18', '14', '106-108', '88-90',   '114-116'],
  ],
}

const CLOTHING_MEN = {
  headers: ['__SITENAME__', 'FR/EU', 'IT', 'UK', 'US', '__CHEST__', '__WAIST__'],
  rows: [
    ['44', '44', '44', 'XS', 'XS', '86-88',  '74-76' ],
    ['46', '46', '46', 'S',  'S',  '90-92',  '78-80' ],
    ['48', '48', '48', 'M',  'M',  '94-96',  '82-84' ],
    ['50', '50', '50', 'L',  'L',  '98-100', '86-88' ],
    ['52', '52', '52', 'XL', 'XL', '102-104','90-92' ],
    ['54', '54', '54', 'XXL','XXL','106-108','94-96' ],
    ['56', '56', '56', '3XL','3XL','110-112','98-100'],
  ],
}

const SHOES_WOMEN = {
  headers: ['FR', 'IT', 'UK', 'US', 'CM'],
  rows: [
    ['35',  '35',  '2',   '4',   '22.5'],
    ['35.5','35.5','2.5', '4.5', '23'  ],
    ['36',  '36',  '3',   '5',   '23.5'],
    ['36.5','36.5','3.5', '5.5', '24'  ],
    ['37',  '37',  '4',   '6',   '24'  ],
    ['37.5','37.5','4.5', '6.5', '24.5'],
    ['38',  '38',  '5',   '7',   '25'  ],
    ['38.5','38.5','5.5', '7.5', '25'  ],
    ['39',  '39',  '6',   '8',   '25.5'],
    ['39.5','39.5','6.5', '8.5', '26'  ],
    ['40',  '40',  '7',   '9',   '26'  ],
    ['40.5','40.5','7.5', '9.5', '26.5'],
    ['41',  '41',  '8',   '10',  '27'  ],
  ],
}

const SHOES_MEN = {
  headers: ['FR', 'IT', 'UK', 'US', 'CM'],
  rows: [
    ['39',  '39',  '5',   '6',   '25'  ],
    ['40',  '40',  '6',   '7',   '25.5'],
    ['41',  '41',  '7',   '8',   '26.5'],
    ['42',  '42',  '8',   '9',   '27'  ],
    ['43',  '43',  '9',   '10',  '28'  ],
    ['44',  '44',  '10',  '11',  '28.5'],
    ['45',  '45',  '11',  '12',  '29.5'],
    ['46',  '46',  '12',  '13',  '30'  ],
  ],
}

const MEASURE_TIPS = {
  en: [
    { label: 'Bust / Chest', text: 'Measure around the fullest part of your chest, keeping the tape horizontal.' },
    { label: 'Waist',        text: 'Measure around the narrowest part of your natural waistline.' },
    { label: 'Hips',         text: 'Measure around the fullest part of your hips, about 20 cm below your waist.' },
    { label: 'Foot length',  text: 'Stand on a piece of paper and trace your foot. Measure the longest distance.' },
  ],
  es: [
    { label: 'Busto / Pecho', text: 'Medir alrededor de la parte más amplia del pecho, manteniendo la cinta horizontal.' },
    { label: 'Cintura',       text: 'Medir alrededor de la parte más estrecha de la cintura natural.' },
    { label: 'Cadera',        text: 'Medir alrededor de la parte más ancha de las caderas, unos 20 cm debajo de la cintura.' },
    { label: 'Largo del pie', text: 'Pararse sobre un papel y trazar el pie. Medir la distancia más larga.' },
  ],
  fr: [
    { label: 'Poitrine / Torse', text: 'Mesurez le tour de la partie la plus large de la poitrine, en gardant le mètre à l\'horizontale.' },
    { label: 'Taille',           text: 'Mesurez le tour de la partie la plus étroite de votre taille naturelle.' },
    { label: 'Hanches',          text: 'Mesurez le tour de la partie la plus large des hanches, à environ 20 cm sous la taille.' },
    { label: 'Longueur du pied', text: 'Placez-vous sur une feuille de papier et tracez le contour du pied. Mesurez la distance la plus longue.' },
  ],
  it: [
    { label: 'Seno / Torace',     text: 'Misura intorno alla parte più ampia del torace, tenendo il metro in orizzontale.' },
    { label: 'Vita',              text: 'Misura intorno alla parte più stretta della vita naturale.' },
    { label: 'Fianchi',           text: 'Misura intorno alla parte più ampia dei fianchi, circa 20 cm sotto la vita.' },
    { label: 'Lunghezza del piede', text: 'Appoggia il piede su un foglio di carta e traccia il contorno. Misura la distanza più lunga.' },
  ],
}

// Detect if product has shoe sizes
function isShoeSize(s: string) {
  return /^3[5-9]|^4[0-6]/.test(s) || /^\d{2}(\.\d)?$/.test(s)
}

export function SizeGuide({ lang, gender, sizes }: Props) {
  const siteName = useSiteName()
  const isEs = lang === 'es'
  const resolveHeaders = (h: string[]) => h.map(s => {
    if (s === '__SITENAME__') return siteName
    if (s === '__BUST__')     return pick4(lang, 'Busto (cm)', 'Bust (cm)', 'Poitrine (cm)', 'Seno (cm)')
    if (s === '__WAIST__')    return pick4(lang, 'Cintura (cm)', 'Waist (cm)', 'Taille (cm)', 'Vita (cm)')
    if (s === '__HIP__')      return pick4(lang, 'Cadera (cm)', 'Hip (cm)', 'Hanches (cm)', 'Fianchi (cm)')
    if (s === '__CHEST__')    return pick4(lang, 'Pecho (cm)', 'Chest (cm)', 'Torse (cm)', 'Torace (cm)')
    return s
  })
  const [open, setOpen]     = useState(false)
  const [tab,  setTab]      = useState<'clothing' | 'shoes'>('clothing')
  const isMen   = gender === 'MEN'
  const isKids  = gender === 'KIDS'
  const hasShoes = sizes.some(isShoeSize)

  // Detect default tab
  useEffect(() => { if (hasShoes) setTab('shoes') }, [hasShoes])

  // Lock body scroll
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden'
    else      document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  const clothing = isMen ? CLOTHING_MEN : CLOTHING_WOMEN
  const shoes    = isMen ? SHOES_MEN    : SHOES_WOMEN
  const tips     = (MEASURE_TIPS as Record<string, typeof MEASURE_TIPS.en>)[lang] ?? MEASURE_TIPS.en

  // Highlight rows matching product sizes
  const matchClothing = (row: string[]) => sizes.includes(row[0])
  const matchShoe     = (row: string[]) => sizes.some(s => row.includes(s))

  return (
    <>
      {/* Trigger link */}
      <button onClick={() => setOpen(true)}
        className="font-body text-[11px] text-dior-gray-500 underline underline-offset-2 hover:text-dior-black transition-colors">
        {pick4(lang, 'Guia de talles', 'Size guide', 'Guide des tailles', 'Guida alle taglie')}
      </button>

      {/* Backdrop */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(40,38,35,0.55)', backdropFilter: 'blur(1px)' }}
          onClick={() => setOpen(false)}>

          {/* Panel */}
          <div className="relative bg-white w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col"
            style={{ borderRadius: '2px', boxShadow: '0 24px 80px rgba(0,0,0,0.25)' }}
            onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div className="flex items-center justify-between px-8 py-5 border-b border-dior-gray-200 shrink-0">
              <div>
                <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-1">{siteName.toUpperCase()} COUTURE</p>
                <h2 className="font-display text-xl font-light">
                  {pick4(lang, 'Guia de Talles', 'Size Guide', 'Guide des tailles', 'Guida alle taglie')}
                </h2>
              </div>
              <button onClick={() => setOpen(false)}
                className="text-dior-gray-400 hover:text-dior-black transition-colors p-1">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M18 6 6 18M6 6l12 12"/>
                </svg>
              </button>
            </div>

            {/* Tabs */}
            {!isKids && (
              <div className="flex border-b border-dior-gray-200 shrink-0 px-8">
                {(['clothing','shoes'] as const).map(t => (
                  <button key={t} onClick={() => setTab(t)}
                    className={`label-dior text-[9px] py-3 mr-6 border-b-2 transition-colors tracking-[0.15em] ${tab===t?'border-dior-black text-dior-black':'border-transparent text-dior-gray-400 hover:text-dior-black'}`}>
                    {t === 'clothing' ? (pick4(lang, 'ROPA', 'CLOTHING', 'VÊTEMENTS', 'ABBIGLIAMENTO')) : (pick4(lang, 'CALZADO', 'SHOES', 'CHAUSSURES', 'SCARPE'))}
                  </button>
                ))}
              </div>
            )}

            {/* Content */}
            <div className="overflow-y-auto flex-1 px-8 py-6">

              {/* Size table */}
              <div className="overflow-x-auto mb-8">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-dior-gray-200">
                      {resolveHeaders((tab === 'clothing' ? clothing : shoes).headers).map(h => (
                        <th key={h} className="label-dior text-[8px] text-dior-gray-400 tracking-[0.1em] pb-2 pr-4 whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(tab === 'clothing' ? clothing : shoes).rows.map((row, i) => {
                      const highlight = tab === 'clothing' ? matchClothing(row) : matchShoe(row)
                      return (
                        <tr key={i} className={`border-b border-dior-gray-100 transition-colors ${highlight ? 'bg-dior-black' : 'hover:bg-dior-gray-50'}`}>
                          {row.map((cell, j) => (
                            <td key={j} className={`font-body text-[13px] py-2.5 pr-4 whitespace-nowrap ${highlight ? 'text-white' : 'text-dior-black'}`}>
                              {cell}
                            </td>
                          ))}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                {sizes.length > 0 && (
                  <p className="font-body text-[11px] text-dior-gray-500 mt-3">
                    <span className="inline-block w-2 h-2 bg-dior-black mr-1.5 align-middle"/>
                    {pick4(lang, 'Talles disponibles en este producto', 'Sizes available in this product', 'Tailles disponibles pour ce produit', 'Taglie disponibili per questo prodotto')}
                  </p>
                )}
              </div>

              {/* How to measure */}
              <div className="border-t border-dior-gray-200 pt-6">
                <h3 className="font-display text-base font-light mb-4">
                  {pick4(lang, 'Como medirse', 'How to measure', 'Comment se mesurer', 'Come misurarsi')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {tips.map(tip => (
                    <div key={tip.label} className="flex gap-3">
                      <div className="w-5 h-5 bg-dior-black text-white flex items-center justify-center shrink-0 mt-0.5">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
                        </svg>
                      </div>
                      <div>
                        <p className="font-body text-sm font-medium text-dior-black mb-0.5">{tip.label}</p>
                        <p className="font-body text-[12px] text-dior-gray-500 leading-relaxed">{tip.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Note */}
              <p className="font-body text-[11px] text-dior-gray-400 mt-6 pt-4 border-t border-dior-gray-100">
                {pick4(lang, 'Las medidas son aproximadas. Si estas entre dos talles, te recomendamos elegir el talle superior. Para asesoramiento personalizado, contacta con nuestro equipo.', 'Measurements are approximate. If you are between two sizes, we recommend choosing the larger size. For personalised advice, please contact our team.', 'Les mesures sont approximatives. Si vous hésitez entre deux tailles, nous vous recommandons de choisir la taille supérieure. Pour des conseils personnalisés, contactez notre équipe.', 'Le misure sono approssimative. Se sei tra due taglie, ti consigliamo di scegliere quella più grande. Per una consulenza personalizzata, contatta il nostro team.')}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
