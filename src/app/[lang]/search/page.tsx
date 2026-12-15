import { isValidLocale, defaultLocale } from '@/i18n/config'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import Link from 'next/link'
import Image from 'next/image'
import { formatPrice } from '@/lib/utils'
import { usdToArs } from '@/lib/exchange-rate'

export default async function SearchPage({
  params,
  searchParams,
}: {
  params:       Promise<{ lang: string }>
  searchParams: Promise<{ q?: string }>
}) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const arsRate = lang === 'es' ? await usdToArs(1).catch(() => 1000) : 1
  const _sp  = await searchParams
  const q    = (_sp.q ?? '').trim()
  const isEs = lang === 'es'
  const l    = (p: string) => `/${lang}${p}`

  if (!q) {
    return (
      <div className="overflow-x-hidden w-full min-h-screen bg-white flex items-center justify-center">
        <p className="font-display text-2xl font-light text-dior-gray-300">
          {isEs ? 'Ingresa un termino de busqueda' : 'Enter a search term'}
        </p>
      </div>
    )
  }

  const products = await safeQuery(() => prisma.product.findMany({
    where: {
      OR: [
        { name:          { contains: q, mode: 'insensitive' } },
        { nameEs:        { contains: q, mode: 'insensitive' } },
        { description:   { contains: q, mode: 'insensitive' } },
        { descriptionEs: { contains: q, mode: 'insensitive' } },
        { slug:          { contains: q, mode: 'insensitive' } },
      ],
    },
    orderBy: { createdAt: 'desc' },
    include: {
      images:   { orderBy: { position: 'asc' }, take: 1 },
      category: { select: { name: true, nameEs: true } },
    },
  }), [])

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-screen-xl mx-auto px-6 md:px-10 lg:px-16 py-12">

        <div className="mb-10">
          <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">
            {isEs ? 'RESULTADOS DE BUSQUEDA' : 'SEARCH RESULTS'}
          </p>
          <h1 className="font-display text-3xl font-light mb-1">
            {q}
          </h1>
          <p className="font-body text-sm text-dior-gray-500">
            {products.length} {isEs ? 'resultado(s)' : 'result(s)'}
          </p>
        </div>

        {products.length === 0 ? (
          <div className="text-center py-20">
            <p className="font-display text-2xl font-light text-dior-gray-300 mb-4">
              {isEs ? `Sin resultados para "${q}"` : `No results for "${q}"`}
            </p>
            <Link href={l('/')} className="btn-dior px-10 py-3 text-[11px] inline-block mt-4">
              {isEs ? 'Explorar Colecciones' : 'Explore Collections'}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-12">
            {products.map(p => {
              const name    = (isEs && p.nameEs) ? p.nameEs : p.name
              const catName = isEs ? (p.category?.nameEs ?? p.category?.name) : p.category?.name
              return (
                <Link key={p.id} href={l(`/product/${p.slug}`)} className="group block">
                  <div className="relative overflow-hidden bg-dior-cream mb-4" style={{ aspectRatio: '3/4' }}>
                    {p.images[0]
                      ? <Image src={p.images[0].url} alt={name} fill
                          className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                          sizes="(max-width:640px) 50vw,(max-width:1024px) 33vw,25vw"/>
                      : <div className="w-full h-full bg-dior-gray-100"/>
                    }
                    {p.isNew && (
                      <span className="absolute top-3 left-3 label-dior text-[8px] bg-dior-black text-white px-2 py-0.5">NEW</span>
                    )}
                  </div>
                  {catName && (
                    <p className="label-dior text-[9px] text-dior-gray-400 mb-1">{catName}</p>
                  )}
                  <p className="font-display text-base font-light text-dior-black mb-1 group-hover:opacity-60 transition-opacity line-clamp-2">
                    {name}
                  </p>
                  <p className="font-body text-sm text-dior-gray-500">{formatPrice(p.price, lang, arsRate)}</p>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
