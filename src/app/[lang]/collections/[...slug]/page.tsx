import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { getCategoryBySlug, getCategoryBreadcrumb, getMenuCards } from '@/lib/categories'
import { localizeProduct } from '@/lib/i18n-db'
import { formatPrice } from '@/lib/utils'
import { getSiteName } from '@/lib/site-name'
import { resolveBrand } from '@/lib/resolve-brand'
import { usdToArs } from '@/lib/exchange-rate'
import { StarRating } from '@/components/product/StarRating'
import { SortLinks } from '@/components/collections/SortLinks'
import { getDbDictionary } from '@/lib/site-content'
import { isValidLocale, defaultLocale } from '@/i18n/config'

interface Props {
  params: Promise<{ lang: string; slug: string[] }>
  searchParams: Promise<{ sort?: string }>
}

export async function generateMetadata({ params }: Props) {
  const { lang: _rawLang, slug: _rawSlug } = await params
  const lang = isValidLocale(_rawLang) ? _rawLang : defaultLocale
  const slug = _rawSlug[_rawSlug.length - 1]
  const [cat, siteName] = await Promise.all([
    getCategoryBySlug(slug, lang),
    getSiteName(),
  ])
  return { title: cat ? `${cat.name} - ${siteName}` : 'Collection' }
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const { lang: _rawLang, slug: _rawSlug } = await params
  const _sp = await searchParams
  const lang  = isValidLocale(_rawLang) ? _rawLang : defaultLocale
  const slug  = _rawSlug[_rawSlug.length - 1]
  const fullSlug = _rawSlug.join('/')

  // All of these are independent — fetch them concurrently rather than
  // serially awaiting each one.
  const [arsRate, siteName, dict, cat, breadcrumb] = await Promise.all([
    lang === 'es' ? usdToArs(1).catch(() => 1000) : Promise.resolve(1),
    getSiteName(),
    getDbDictionary(lang as any),
    getCategoryBySlug(slug, lang),
    getCategoryBreadcrumb(slug, lang),
  ])

  const rd = (text: string) => resolveBrand(text, siteName)
  const d  = dict.collection

  if (!cat) notFound()

  const allSlugs = [cat.slug, ...cat.children.map((c: any) => c.slug)]
  const orderBy =
    _sp.sort === 'price-asc'  ? { price: 'asc'  as const } :
    _sp.sort === 'price-desc' ? { price: 'desc' as const } :
                                          { createdAt: 'desc' as const }

  const products = await safeQuery(() => prisma.product.findMany({
    where: { category: { slug: { in: allSlugs } } },
    orderBy,
    include: {
      images: { orderBy: { position: 'asc' } },
      _count: { select: { reviews: { where: { approved: true } } } },
    },
  }), [])

  // Get avg ratings for all products
  const productIds    = products.map((p: any) => p.id)
  // Get avg ratings — safe if Review table doesn't exist yet
  const avgRatings = await prisma.review.groupBy({
    by: ['productId'], where: { productId: { in: productIds }, approved: true },
    _avg: { rating: true },
  }).catch(() => [] as any[])
  const avgMap = Object.fromEntries(avgRatings.map((r: any) => [r.productId, r._avg.rating]))
  const productsWithRating = products.map((p: any) => ({ ...p, _avg: { rating: avgMap[p.id] ?? null } }))

  const localizedProducts = productsWithRating.map((p: any) => ({ ...localizeProduct(p, lang as any), _avg: p._avg, _count: p._count }))

  const menuCards = getMenuCards(cat, lang)
  const l = (path: string) => `/${lang}${path}`

  const heroMedia1 = cat.heroVideo1 || cat.heroImage1
  const heroMedia2 = cat.heroVideo2 || cat.heroImage2
  const hasDual    = !!(heroMedia1 && heroMedia2)

  function HeroSlot({ src, poster, alt }: { src: string; poster?: string | null; alt: string }) {
    const isVideo = !!(cat.heroVideo1 === src || cat.heroVideo2 === src || src.match(/\.(mp4|webm|mov)(\?|$)/i))
    return isVideo ? (
      <video autoPlay muted loop playsInline poster={poster ?? undefined}
        className="absolute inset-0 w-full h-full object-cover">
        <source src={src} type="video/mp4"/>
      </video>
    ) : (
      <Image src={src} alt={alt} fill priority className="object-cover object-center" sizes="(max-width:768px) 100vw, 50vw"/>
    )
  }

  return (
    <div className="bg-white overflow-x-hidden w-full">

      {/* HERO */}
      <section className="relative w-full overflow-hidden bg-dior-black" style={{ height: '70vh', minHeight: '400px' }}>

        {hasDual ? (
          <>
            {/* Mobile: first media full width */}
            <div className="md:hidden absolute inset-0">
              <HeroSlot src={heroMedia1!} poster={cat.heroImage1} alt={cat.name}/>
            </div>
            {/* Desktop: 50/50 split */}
            <div className="hidden md:block absolute inset-y-0 left-0 w-1/2 overflow-hidden">
              <HeroSlot src={heroMedia1!} poster={cat.heroImage1} alt={cat.name}/>
            </div>
            <div className="hidden md:block absolute inset-y-0 left-1/2 right-0 overflow-hidden" style={{ borderLeft: '2px solid rgba(255,255,255,0.4)' }}>
              <HeroSlot src={heroMedia2!} poster={cat.heroImage2} alt={`${cat.name} 2`}/>
            </div>
          </>
        ) : heroMedia1 ? (
          <HeroSlot src={heroMedia1} poster={cat.heroImage1} alt={cat.name}/>
        ) : (
          <div className="absolute inset-0 bg-dior-gray-100"/>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"/>
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-12 md:pb-16 text-center text-white px-6">
          <p className="label-dior text-[9px] text-white/50 tracking-[0.45em] mb-3">
            {breadcrumb.length > 1 ? breadcrumb[breadcrumb.length - 2].name : 'Collection'}
          </p>
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-light tracking-[0.05em] leading-none mb-6">{cat.name}</h1>
          {cat.description && <p className="font-body text-[13px] text-white/65 max-w-md leading-relaxed">{cat.description}</p>}
        </div>
      </section>

      {/* BREADCRUMB */}
      <div className="border-b border-dior-gray-200">
        <div className="max-w-screen-2xl mx-auto px-6 md:px-10 lg:px-16 py-4 flex items-center gap-2 flex-wrap">
          <Link href={l('/')} className="label-dior text-[9px] text-dior-gray-400 hover:text-dior-black transition-colors">Home</Link>
          {breadcrumb.map((crumb, i) => (
            <span key={crumb.slug} className="flex items-center gap-2">
              <span className="label-dior text-[9px] text-dior-gray-300">›</span>
              {i === breadcrumb.length - 1
                ? <span className="label-dior text-[9px] text-dior-black">{rd(crumb.name)}</span>
                : <Link href={l(`/collections/${crumb.slug}`)} className="label-dior text-[9px] text-dior-gray-400 hover:text-dior-black transition-colors">{rd(crumb.name)}</Link>
              }
            </span>
          ))}
        </div>
      </div>

      {/* SUB-CATEGORIES */}
      {cat.children.length > 0 && (
        <section className="py-12 md:py-16 px-6 md:px-10 lg:px-16 max-w-screen-2xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {cat.children.map((child: any) => {
              const cards = getMenuCards(child, lang)
              const img   = cards[0]?.type === 'image' ? cards[0].src : child.heroImage1
              return (
                <Link key={child.slug} href={l(`/collections/${child.slug}`)}
                  className="group relative overflow-hidden bg-dior-cream block" style={{ aspectRatio: '3/4' }}>
                  {img
                    ? <Image src={img} alt={child.name} fill className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" sizes="20vw"/>
                    : <div className="absolute inset-0 bg-dior-gray-100"/>
                  }
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent"/>
                  <div className="absolute bottom-0 left-0 right-0 px-3 pb-3 text-white">
                    <p className="font-display text-sm font-light leading-tight">{child.name}</p>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* MENU CARDS EDITORIAL */}
      {menuCards.length > 0 && (
        <section className="py-12 md:py-16 px-6 md:px-10 lg:px-16 max-w-screen-2xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {menuCards.map((card, i) => (
              <Link key={i} href={l(card.href.startsWith('/') ? card.href : `/${card.href}`)}
                className="relative overflow-hidden group block bg-dior-black" style={{ aspectRatio: '3/4' }}>
                {card.type === 'video'
                  ? <video autoPlay muted loop playsInline poster={card.poster ?? undefined} className="absolute inset-0 w-full h-full object-cover"><source src={card.src} type="video/mp4"/></video>
                  : <Image src={card.src} alt={card.label} fill className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" sizes="25vw"/>
                }
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent"/>
                <span className="absolute bottom-4 right-4 font-body text-white text-[12px] underline underline-offset-2 decoration-white/60 group-hover:decoration-white transition-all">{card.label}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* PRODUCTS */}
      <section className="py-10 md:py-14 px-6 md:px-10 lg:px-16 max-w-screen-2xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 border-b border-dior-gray-200 pb-5 gap-3">
          <p className="label-dior text-[9px] text-dior-gray-400">
            {products.length} {products.length === 1 ? d.product : d.products}
          </p>
          <SortLinks
            options={[
              { label: d.sortNew,       value: '' },
              { label: d.sortPriceAsc,  value: 'price-asc' },
              { label: d.sortPriceDesc, value: 'price-desc' },
            ]}
            current={_sp.sort ?? ''}
            basePath={l(`/collections/${fullSlug}`)}
          />
        </div>

        {products.length === 0 ? (
          <div className="text-center py-24">
            <p className="font-display text-2xl font-light text-dior-gray-400 mb-4">{d.noProducts}</p>
            <p className="font-body text-sm text-dior-gray-400 mb-8">{d.noProductsDesc}</p>
            <Link href={l('/')} className="btn-dior-outline px-10 py-3 text-[11px]">{d.returnHome}</Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-14">
            {localizedProducts.map((product: any, i: number) => {
              const firstColor  = (product.images as any[]).find(img => img.color)?.color
              const colorImages = (product.images as any[]).filter(img => img.color === firstColor)
              const img1 = colorImages[0] ?? (product.images as any[])[0]
              const img2 = colorImages[1] ?? (product.images as any[])[1]
              return (
                <article key={product.id} className="group" style={{ animation: `fadeSlideUp 0.5s ${Math.min(i * 0.05, 0.4)}s both` }}>
                  <Link href={l(`/product/${product.slug}`)}>
                    <div className="relative overflow-hidden bg-dior-cream mb-4 product-image-swap" style={{ aspectRatio: '3/4' }}>
                      <Image src={img1?.url ?? 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600&q=80'}
                        alt={product.name} fill className="object-cover img-main" sizes="(max-width: 640px) 50vw, 25vw"/>
                      {img2 && <Image src={img2.url} alt={product.name} fill className="object-cover img-alt" sizes="(max-width: 640px) 50vw, 25vw"/>}
                      {(product as any).isNew && (
                        <span className="absolute top-3 left-3 label-dior text-[8px] bg-dior-black text-white px-2.5 py-1 tracking-[0.2em]">New</span>
                      )}
                    </div>
                    <p className="font-display text-base font-light text-dior-black leading-snug mb-1 group-hover:text-dior-gray-600 transition-colors">{product.name}</p>
                    <p className="font-body text-sm text-dior-gray-600 mb-1">{formatPrice(product.price, lang, arsRate)}</p>
                    <StarRating
                      rating={(product as any)._avg?.rating ?? 0}
                      size="sm"
                      showNum={(product as any)._count?.reviews > 0}
                      count={(product as any)._count?.reviews ?? 0}
                    />
                  </Link>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
