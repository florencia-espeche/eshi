'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSiteName } from '@/components/SiteNameProvider'

const CLOTHING_WOMEN = {
  headers: ['__BRAND__', 'FR', 'IT', 'UK', 'US', '__BUST__', '__WAIST__', '__HIP__'],
  rows: [
    ['32','32','36','4', '0', '78-80',   '60-62',  '86-88'  ],
    ['34','34','38','6', '2', '82-84',   '64-66',  '90-92'  ],
    ['36','36','40','8', '4', '86-88',   '68-70',  '94-96'  ],
    ['38','38','42','10','6', '90-92',   '72-74',  '98-100' ],
    ['40','40','44','12','8', '94-96',   '76-78',  '102-104'],
    ['42','42','46','14','10','98-100',  '80-82',  '106-108'],
    ['44','44','48','16','12','102-104', '84-86',  '110-112'],
    ['46','46','50','18','14','106-108', '88-90',  '114-116'],
  ],
}

const CLOTHING_MEN = {
  headers: ['__BRAND__','FR/EU','IT','UK','US','__CHEST__','__WAIST__'],
  rows: [
    ['44','44','44','XS','XS','86-88',  '74-76'],
    ['46','46','46','S', 'S', '90-92',  '78-80'],
    ['48','48','48','M', 'M', '94-96',  '82-84'],
    ['50','50','50','L', 'L', '98-100', '86-88'],
    ['52','52','52','XL','XL','102-104','90-92'],
    ['54','54','54','XXL','XXL','106-108','94-96'],
    ['56','56','56','3XL','3XL','110-112','98-100'],
  ],
}

const SHOES_WOMEN = {
  headers: ['FR','IT','UK','US','CM'],
  rows: [
    ['35',  '35',  '2',  '4',  '22.5'],
    ['35.5','35.5','2.5','4.5','23'  ],
    ['36',  '36',  '3',  '5',  '23.5'],
    ['36.5','36.5','3.5','5.5','24'  ],
    ['37',  '37',  '4',  '6',  '24'  ],
    ['37.5','37.5','4.5','6.5','24.5'],
    ['38',  '38',  '5',  '7',  '25'  ],
    ['38.5','38.5','5.5','7.5','25'  ],
    ['39',  '39',  '6',  '8',  '25.5'],
    ['39.5','39.5','6.5','8.5','26'  ],
    ['40',  '40',  '7',  '9',  '26'  ],
    ['40.5','40.5','7.5','9.5','26.5'],
    ['41',  '41',  '8',  '10', '27'  ],
  ],
}

const SHOES_MEN = {
  headers: ['FR','IT','UK','US','CM'],
  rows: [
    ['39','39','5', '6', '25'  ],
    ['40','40','6', '7', '25.5'],
    ['41','41','7', '8', '26.5'],
    ['42','42','8', '9', '27'  ],
    ['43','43','9', '10','28'  ],
    ['44','44','10','11','28.5'],
    ['45','45','11','12','29.5'],
    ['46','46','12','13','30'  ],
  ],
}

const TIPS = {
  en: [
    { icon: '📐', label: 'Bust / Chest',  text: 'Measure around the fullest part of your chest, keeping the tape horizontal and parallel to the floor.' },
    { icon: '📏', label: 'Waist',         text: 'Measure around the narrowest part of your natural waistline, just above the belly button.' },
    { icon: '📐', label: 'Hips',          text: 'Stand with feet together and measure around the fullest part of your hips, about 20 cm below your waist.' },
    { icon: '👣', label: 'Foot length',   text: 'Stand on a flat surface, trace your foot on paper, and measure the longest distance from heel to longest toe.' },
  ],
  es: [
    { icon: '📐', label: 'Busto / Pecho', text: 'Medir alrededor de la parte mas amplia del pecho, manteniendo la cinta horizontal y paralela al piso.' },
    { icon: '📏', label: 'Cintura',       text: 'Medir alrededor de la parte mas estrecha de la cintura natural, justo encima del ombligo.' },
    { icon: '📐', label: 'Cadera',        text: 'Pararse con los pies juntos y medir alrededor de la parte mas ancha de las caderas, unos 20 cm debajo de la cintura.' },
    { icon: '👣', label: 'Largo del pie', text: 'Pararse en una superficie plana, trazar el pie en papel y medir la distancia mas larga desde el talon hasta el dedo mas largo.' },
  ],
}

type Gender = 'women' | 'men'
type Category = 'clothing' | 'shoes'

export function SizeGuidePage({ lang }: { lang: string }) {
  const [gender,   setGender]   = useState<Gender>('women')
  const [category, setCategory] = useState<Category>('clothing')
  const isEs = lang === 'es'
  const l    = (p: string) => `/${lang}${p}`
  const siteName = useSiteName()

  // Replace __BRAND__ placeholder in headers with actual site name
  const resolveHeaders = (headers: string[]) =>
    headers.map(h => {
      if (h === '__BRAND__') return siteName
      if (h === '__BUST__')  return isEs ? 'Busto (cm)'  : 'Bust (cm)'
      if (h === '__WAIST__') return isEs ? 'Cintura (cm)': 'Waist (cm)'
      if (h === '__HIP__')   return isEs ? 'Cadera (cm)' : 'Hip (cm)'
      if (h === '__CHEST__') return isEs ? 'Pecho (cm)'  : 'Chest (cm)'
      return h
    })

  const clothing = gender === 'women' ? CLOTHING_WOMEN : CLOTHING_MEN
  const shoes    = gender === 'women' ? SHOES_WOMEN    : SHOES_MEN
  const table    = category === 'clothing' ? clothing : shoes
  const tips     = isEs ? TIPS.es : TIPS.en

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <div className="bg-dior-cream border-b border-dior-gray-200 py-16 text-center">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.4em] mb-4">{siteName.toUpperCase()} COUTURE</p>
        <h1 className="font-display text-4xl md:text-5xl font-light mb-3">
          {isEs ? 'Guia de Talles' : 'Size Guide'}
        </h1>
        <p className="font-body text-sm text-dior-gray-500 max-w-xl mx-auto px-6">
          {isEs
            ? 'Encontra tu talle perfecto con nuestra guia de medidas. Las medidas son en centimetros salvo que se indique lo contrario.'
            : 'Find your perfect fit with our measurement guide. Measurements are in centimetres unless otherwise noted.'}
        </p>
      </div>

      <div className="max-w-4xl mx-auto px-6 md:px-10 py-12">

        {/* Filters */}
        <div className="flex flex-wrap gap-6 mb-10">
          {/* Gender */}
          <div>
            <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-2">{isEs ? 'GENERO' : 'GENDER'}</p>
            <div className="flex gap-2">
              {(['women','men'] as Gender[]).map(g => (
                <button key={g} onClick={() => setGender(g)}
                  className={`label-dior text-[9px] px-5 py-2.5 border transition-colors ${gender===g?'bg-dior-black text-white border-dior-black':'border-dior-gray-300 text-dior-gray-600 hover:border-dior-black'}`}>
                  {g === 'women' ? (isEs ? 'MUJER' : 'WOMEN') : (isEs ? 'HOMBRE' : 'MEN')}
                </button>
              ))}
            </div>
          </div>
          {/* Category */}
          <div>
            <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-2">{isEs ? 'CATEGORIA' : 'CATEGORY'}</p>
            <div className="flex gap-2">
              {(['clothing','shoes'] as Category[]).map(c => (
                <button key={c} onClick={() => setCategory(c)}
                  className={`label-dior text-[9px] px-5 py-2.5 border transition-colors ${category===c?'bg-dior-black text-white border-dior-black':'border-dior-gray-300 text-dior-gray-600 hover:border-dior-black'}`}>
                  {c === 'clothing' ? (isEs ? 'ROPA' : 'CLOTHING') : (isEs ? 'CALZADO' : 'SHOES')}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto mb-14">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-dior-black">
                {resolveHeaders(table.headers).map(h => (
                  <th key={h} className="label-dior text-[9px] text-dior-black tracking-[0.15em] pb-3 pr-6 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={i} className={`border-b border-dior-gray-100 hover:bg-dior-gray-50 transition-colors ${i % 2 === 0 ? '' : 'bg-dior-gray-50/30'}`}>
                  {row.map((cell, j) => (
                    <td key={j} className={`font-body text-sm py-3 pr-6 whitespace-nowrap ${j === 0 ? 'text-dior-black font-medium' : 'text-dior-gray-600'}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* How to measure */}
        <div className="border-t border-dior-gray-200 pt-10 mb-12">
          <h2 className="font-display text-2xl font-light mb-8">
            {isEs ? 'Como medirse correctamente' : 'How to measure correctly'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            {tips.map(tip => (
              <div key={tip.label} className="flex gap-4">
                <div className="w-10 h-10 bg-dior-cream border border-dior-gray-200 flex items-center justify-center shrink-0 text-lg">
                  {tip.icon}
                </div>
                <div>
                  <p className="font-body text-sm font-medium text-dior-black mb-1">{tip.label}</p>
                  <p className="font-body text-[13px] text-dior-gray-500 leading-relaxed">{tip.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Note + CTA */}
        <div className="bg-dior-cream border border-dior-gray-200 px-8 py-6 text-center">
          <p className="font-body text-[13px] text-dior-gray-600 leading-relaxed mb-4">
            {isEs
              ? 'Las medidas son aproximadas. Si estas entre dos talles, te recomendamos elegir el talle superior. Para asesoramiento personalizado, nuestro equipo esta disponible para ayudarte.'
              : 'Measurements are approximate. If you are between two sizes, we recommend choosing the larger size. For personalised advice, our team is available to assist you.'}
          </p>
          <Link href={l('/contact')} className="btn-dior px-10 py-3 text-[11px] inline-block">
            {isEs ? 'Contactar Servicio al Cliente' : 'Contact Client Service'}
          </Link>
        </div>
      </div>
    </div>
  )
}
