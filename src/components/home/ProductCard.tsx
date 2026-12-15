import Link from 'next/link'
import Image from 'next/image'
import { formatPrice } from '@/lib/utils'
import { StarRating } from '@/components/product/StarRating'
import { pick4 } from '@/i18n/pick'

export interface CardProduct {
  id: string; slug: string; name: string; price: number; compareAt: number | null; isNew: boolean
  image: string | null; imageAlt: string | null
  rating?: number | null; reviews?: number
}

// Tarjeta de producto: foto vertical, insignia de descuento, precio (rojo si esta en oferta).
export function ProductCard({ p, lang, arsRate, sizes = '(max-width: 640px) 50vw, 20vw' }: {
  p: CardProduct; lang: string; arsRate: number; sizes?: string
}) {
  const off = p.compareAt && p.compareAt > p.price ? Math.round((1 - p.price / p.compareAt) * 100) : 0
  const es = lang === 'es'
  return (
    <Link href={`/${lang}/product/${p.slug}`} className="osri-card group block">
      <div className="relative overflow-hidden bg-dior-gray-100" style={{ aspectRatio: '3/4' }}>
        {p.image && <Image src={p.image} alt={p.name} fill className="object-cover" sizes={sizes} />}
        {p.imageAlt && <Image src={p.imageAlt} alt="" fill className="osri-card-alt object-cover" sizes={sizes} />}
        {off > 0 && (
          <span className="absolute left-0 top-2 bg-dior-gold px-1.5 py-0.5 text-[11px] font-bold text-white">-{off}%</span>
        )}
        {off === 0 && p.isNew && (
          <span className="absolute left-0 top-2 bg-dior-black px-1.5 py-0.5 text-[11px] font-bold text-white">{pick4(lang, 'NUEVO', 'NEW', 'NOUVEAU', 'NOVITÀ')}</span>
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-[13px] leading-snug text-dior-gray-800 group-hover:underline">{p.name}</p>
      <p className="mt-1 flex items-baseline gap-2">
        <span className={`text-[15px] font-bold ${off > 0 ? 'text-dior-gold' : 'text-dior-black'}`}>{formatPrice(p.price, lang, arsRate)}</span>
        {off > 0 && p.compareAt && (
          <span className="text-[12px] text-dior-gray-400 line-through">{formatPrice(p.compareAt, lang, arsRate)}</span>
        )}
      </p>
      {(p.reviews ?? 0) > 0 && (
        <div className="mt-1"><StarRating rating={p.rating ?? 0} size="sm" showNum count={p.reviews} /></div>
      )}
    </Link>
  )
}
