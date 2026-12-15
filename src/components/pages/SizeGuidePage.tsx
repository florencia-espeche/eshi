'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSiteName } from '@/components/SiteNameProvider'
import { pick4 } from '@/i18n/pick'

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
  fr: [
    { icon: '📐', label: 'Poitrine / Torse', text: 'Mesurez le tour de la partie la plus large de la poitrine, en gardant le mètre à l\'horizontale et parallèle au sol.' },
    { icon: '📏', label: 'Taille',           text: 'Mesurez le tour de la partie la plus étroite de votre taille naturelle, juste au-dessus du nombril.' },
    { icon: '📐', label: 'Hanches',          text: 'Tenez-vous pieds joints et mesurez le tour de la partie la plus large des hanches, environ 20 cm sous la taille.' },
    { icon: '👣', label: 'Longueur du pied', text: 'Tenez-vous sur une surface plane, tracez votre pied sur une feuille et mesurez la plus grande distance entre le talon et le plus long orteil.' },
  ],
  it: [
    { icon: '📐', label: 'Busto / Torace',   text: 'Misura intorno alla parte più ampia del torace, tenendo il metro orizzontale e parallelo al pavimento.' },
    { icon: '📏', label: 'Vita',             text: 'Misura intorno alla parte più stretta della vita naturale, appena sopra l\'ombelico.' },
    { icon: '📐', label: 'Fianchi',          text: 'Stai in piedi con i piedi uniti e misura intorno alla parte più larga dei fianchi, circa 20 cm sotto la vita.' },
    { icon: '👣', label: 'Lunghezza del piede', text: 'Stai su una superficie piana, traccia il piede su un foglio e misura la distanza maggiore tra il tallone e il dito più lungo.' },
  ],
}

type Gender = 'women' | 'men'
type Category = 'clothing' | 'shoes'

export function SizeGuidePage({ lang }: { lang: string }) {
  const [gender,   setGender]   = useState<Gender>('women')
  const [category, setCategory] = useState<Category>('clothing')
  const l    = (p: string) => `/${lang}${p}`
  const siteName = useSiteName()

  // Replace __BRAND__ placeholder in headers with actual site name
  const resolveHeaders = (headers: string[]) =>
    headers.map(h => {
      if (h === '__BRAND__') return siteName
      if (h === '__BUST__')  return pick4(lang, 'Busto (cm)', 'Bust (cm)', 'Poitrine (cm)', 'Busto (cm)')
      if (h === '__WAIST__') return pick4(lang, 'Cintura (cm)', 'Waist (cm)', 'Taille (cm)', 'Vita (cm)')
      if (h === '__HIP__')   return pick4(lang, 'Cadera (cm)', 'Hip (cm)', 'Hanches (cm)', 'Fianchi (cm)')
      if (h === '__CHEST__') return pick4(lang, 'Pecho (cm)', 'Chest (cm)', 'Torse (cm)', 'Torace (cm)')
      return h
    })

  const clothing = gender === 'women' ? CLOTHING_WOMEN : CLOTHING_MEN
  const shoes    = gender === 'women' ? SHOES_WOMEN    : SHOES_MEN
  const table    = category === 'clothing' ? clothing : shoes
  const tips     = (TIPS as Record<string, typeof TIPS.en>)[lang] ?? TIPS.en

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <div className="bg-dior-cream border-b border-dior-gray-200 py-16 text-center">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.4em] mb-4">{siteName.toUpperCase()} COUTURE</p>
        <h1 className="font-display text-4xl md:text-5xl font-light mb-3">
          {pick4(lang, 'Guia de Talles', 'Size Guide', 'Guide des tailles', 'Guida alle taglie')}
        </h1>
        <p className="font-body text-sm text-dior-gray-500 max-w-xl mx-auto px-6">
          {pick4(lang, 'Encontra tu talle perfecto con nuestra guia de medidas. Las medidas son en centimetros salvo que se indique lo contrario.', 'Find your perfect fit with our measurement guide. Measurements are in centimetres unless otherwise noted.', 'Trouvez votre taille idéale grâce à notre guide des mesures. Les mesures sont en centimètres sauf indication contraire.', 'Trova la taglia perfetta con la nostra guida alle misure. Le misure sono in centimetri salvo diversa indicazione.')}
        </p>
      </div>

      <div className="max-w-4xl mx-auto px-6 md:px-10 py-12">

        {/* Filters */}
        <div className="flex flex-wrap gap-6 mb-10">
          {/* Gender */}
          <div>
            <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-2">{pick4(lang, 'GENERO', 'GENDER', 'GENRE', 'GENERE')}</p>
            <div className="flex gap-2">
              {(['women','men'] as Gender[]).map(g => (
                <button key={g} onClick={() => setGender(g)}
                  className={`label-dior text-[9px] px-5 py-2.5 border transition-colors ${gender===g?'bg-dior-black text-white border-dior-black':'border-dior-gray-300 text-dior-gray-600 hover:border-dior-black'}`}>
                  {g === 'women' ? (pick4(lang, 'MUJER', 'WOMEN', 'FEMME', 'DONNA')) : (pick4(lang, 'HOMBRE', 'MEN', 'HOMME', 'UOMO'))}
                </button>
              ))}
            </div>
          </div>
          {/* Category */}
          <div>
            <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-2">{pick4(lang, 'CATEGORIA', 'CATEGORY', 'CATÉGORIE', 'CATEGORIA')}</p>
            <div className="flex gap-2">
              {(['clothing','shoes'] as Category[]).map(c => (
                <button key={c} onClick={() => setCategory(c)}
                  className={`label-dior text-[9px] px-5 py-2.5 border transition-colors ${category===c?'bg-dior-black text-white border-dior-black':'border-dior-gray-300 text-dior-gray-600 hover:border-dior-black'}`}>
                  {c === 'clothing' ? (pick4(lang, 'ROPA', 'CLOTHING', 'VÊTEMENTS', 'ABBIGLIAMENTO')) : (pick4(lang, 'CALZADO', 'SHOES', 'CHAUSSURES', 'SCARPE'))}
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
            {pick4(lang, 'Como medirse correctamente', 'How to measure correctly', 'Comment prendre ses mesures', 'Come misurarsi correttamente')}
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
            {pick4(lang, 'Las medidas son aproximadas. Si estas entre dos talles, te recomendamos elegir el talle superior. Para asesoramiento personalizado, nuestro equipo esta disponible para ayudarte.', 'Measurements are approximate. If you are between two sizes, we recommend choosing the larger size. For personalised advice, our team is available to assist you.', 'Les mesures sont approximatives. Si vous hésitez entre deux tailles, nous vous conseillons de choisir la plus grande. Pour des conseils personnalisés, notre équipe est à votre disposition.', 'Le misure sono approssimative. Se sei tra due taglie, ti consigliamo di scegliere quella più grande. Per una consulenza personalizzata, il nostro team è a tua disposizione.')}
          </p>
          <Link href={l('/contact')} className="btn-dior px-10 py-3 text-[11px] inline-block">
            {pick4(lang, 'Contactar Servicio al Cliente', 'Contact Client Service', 'Contacter le service client', 'Contatta il servizio clienti')}
          </Link>
        </div>
      </div>
    </div>
  )
}
