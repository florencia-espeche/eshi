import { trField } from '@/i18n/fields'
import Link from 'next/link'
import Image from 'next/image'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { usdToArs } from '@/lib/exchange-rate'
import { getHomeSections } from '@/lib/home-sections'
import { getAllCategories, type CategoryWithChildren } from '@/lib/categories'
import { getSiteName } from '@/lib/site-name'
import { resolveBrandOpt, resolveBrand } from '@/lib/resolve-brand'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { ProductCard, type CardProduct } from '@/components/home/ProductCard'
import { ScrollRow } from '@/components/home/ScrollRow'
import { HeroSlider, type HeroSlide } from '@/components/home/HeroSlider'
import { pick4 } from '@/i18n/pick'

const isVideoUrl = (u: string) => /\.(mp4|webm)(\?|$)/i.test(u)

async function getProducts() {
  return safeQuery(() => prisma.product.findMany({
    orderBy: { createdAt: 'desc' }, take: 60,
    include: { images: { orderBy: { position: 'asc' }, take: 3 } },
  }), [])
}

function SectionTitle({ title, href, more }: { title: string; href?: string; more?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between">
      <h2 className="text-[20px] font-bold md:text-[24px]">{title}</h2>
      {href && more && <Link href={href} className="text-[13px] font-semibold underline underline-offset-4 hover:text-dior-gray-500">{more}</Link>}
    </div>
  )
}

export default async function HomePage({
  params, searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ unsubscribed?: string }>
}) {
  const { lang: _pLang } = await params
  const { unsubscribed } = await searchParams
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const es = lang === 'es'
  const shopNow = pick4(lang, 'Comprar ahora', 'Shop now', 'Acheter maintenant', 'Acquista ora')

  const [arsRate, siteName, sections, categories, rows] = await Promise.all([
    es ? usdToArs(1).catch(() => 1000) : Promise.resolve(1),
    getSiteName(),
    getHomeSections(lang as any),
    getAllCategories(lang as any),
    getProducts(),
  ])
  const rd = (t: string | null | undefined) => resolveBrandOpt(t, siteName)
  const l = (p: string) => `/${lang}${p}`

  const products: (CardProduct & { featured: boolean; categoryId: string })[] = rows
    .filter(p => p.images.length > 0)
    .map(p => ({
      id: p.id, slug: p.slug, price: p.price, compareAt: p.compareAt, isNew: p.isNew, featured: p.featured, categoryId: p.categoryId,
      name: trField<string>(p, 'name', lang),
      image: p.images.find(i => !i.videoUrl)?.url ?? p.images[0].url,
      imageAlt: p.images.filter(i => !i.videoUrl)[1]?.url ?? null,
    }))

  // Imagen de cada categoria: la portada cargada en admin, o la foto de uno de sus productos
  const byCat = new Map<string, string>()
  for (const p of products) if (p.image && !byCat.has(p.categoryId)) byCat.set(p.categoryId, p.image)
  const catImage = (c: CategoryWithChildren): string | null => {
    if (c.heroImage1 && !isVideoUrl(c.heroImage1)) return c.heroImage1
    if (c.menuCard1Type !== 'video' && c.menuCard1Src) return c.menuCard1Src
    if (byCat.has(c.id)) return byCat.get(c.id)!
    for (const ch of c.children) { const u = catImage(ch); if (u) return u }
    return null
  }

  // Slides del slider central: las secciones de imagen cargadas en Admin, Home; si faltan, las categorias con foto
  const slides: HeroSlide[] = ['hero', 'section2', 'section3', 'section4', 'section6']
    .map(k => ({ k, sec: sections[k] }))
    .filter(x => x.sec?.mediaUrl && !isVideoUrl(x.sec.mediaUrl))
    .map(x => ({
      key: x.k, image: x.sec!.mediaUrl!, eyebrow: rd(x.sec!.eyebrow) ?? null, title: rd(x.sec!.title) ?? null,
      href: x.sec!.linkHref ? l(x.sec!.linkHref) : l('/collections'), cta: x.sec!.linkLabel ?? shopNow,
    }))
  if (slides.length < 3) {
    for (const c of categories) {
      const img = catImage(c)
      if (img && slides.length < 5) slides.push({ key: `c-${c.id}`, image: img, eyebrow: null, title: resolveBrand(c.name, siteName), href: l(`/collections/${c.slug}`), cta: shopNow })
    }
  }
  const leftTiles = categories.slice(0, 3)
  const rightTiles = categories.slice(3, 6)
  const circles = categories.flatMap(c => (c.children.length > 0 ? c.children : [c])).slice(0, 16)
  const newIn = [...products].sort((a, b) => Number(b.isNew) - Number(a.isNew)).slice(0, 12)
  const deals = products.filter(p => p.compareAt && p.compareAt > p.price).slice(0, 12)
  const trending = [...products].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 15)

  const t = {
    shop: pick4(lang, 'Comprar ahora', 'Shop now', 'Acheter maintenant', 'Acquista ora'),
    newIn: pick4(lang, 'Novedades', 'New In', 'Nouveautés', 'Novità'),
    deals: pick4(lang, 'Ofertas', 'Deals', 'Bons plans', 'Offerte'),
    trending: pick4(lang, 'Tendencias', 'Trending now', 'Tendances', 'Di tendenza'),
    categories: pick4(lang, 'Categorías', 'Shop by category', 'Acheter par catégorie', 'Acquista per categoria'),
    all: pick4(lang, 'Ver todo', 'View all', 'Tout voir', 'Vedi tutto'),
    more: pick4(lang, 'Ver más productos', 'View more products', 'Voir plus de produits', 'Vedi altri prodotti'),
    topCats: pick4(lang, 'Explorar categorías', 'Browse categories', 'Parcourir les catégories', 'Sfoglia le categorie'),
  }

  return (
    <div className="w-full overflow-x-hidden bg-white">
      {unsubscribed === 'ok' && (
        <div className="border-b border-green-200 bg-green-50 px-6 py-3 text-center text-sm text-green-700">
          {pick4(lang, 'Te has desuscripto correctamente del newsletter.', 'You have been successfully unsubscribed from our newsletter.', 'Vous avez été désinscrit de la newsletter avec succès.', 'Ti sei disiscritto dalla newsletter con successo.')}
        </div>
      )}
      {unsubscribed === 'invalid' && (
        <div className="border-b border-red-200 bg-red-50 px-6 py-3 text-center text-sm text-red-700">
          {pick4(lang, 'Link de desuscripción inválido.', 'Invalid unsubscribe link.', 'Lien de désinscription invalide.', 'Link di disiscrizione non valido.')}
        </div>
      )}

      <div className="mx-auto max-w-[1600px] px-3 md:px-6">
        {/* 1. Fila superior: 3 tarjetas | slider central | 3 tarjetas oscuras */}
        <section className="mt-3 md:mt-5">
          <div className="grid gap-2.5 md:h-[345px] md:grid-cols-[minmax(0,1fr)_minmax(0,2.45fr)_minmax(0,1fr)]">
            {/* Izquierda: etiqueta oscura sobre foto */}
            <div className="hidden grid-rows-3 gap-2.5 md:grid">
              {leftTiles.map(c => {
                const img = catImage(c)
                return (
                  <Link key={c.id} href={l(`/collections/${c.slug}`)} className="group relative block overflow-hidden rounded-[3px] bg-gradient-to-r from-[#e7e3de] to-[#cfc8c0]">
                    {img && <Image src={img} alt="" fill className="object-cover object-top opacity-90 transition-transform duration-500 group-hover:scale-[1.04]" sizes="25vw" style={{ clipPath: 'inset(0 0 0 45%)' }} />}
                    <span className="absolute inset-y-0 left-0 flex w-[68%] items-center bg-gradient-to-r from-black via-black/90 to-transparent pl-4 pr-6 text-[16px] font-bold text-white">
                      <span className="line-clamp-2">{resolveBrand(c.name, siteName)}</span>
                    </span>
                  </Link>
                )
              })}
            </div>

            {/* Centro: slider */}
            <div className="aspect-[16/9] md:aspect-auto md:h-full">
              <HeroSlider slides={slides} />
            </div>

            {/* Derecha: tarjetas oscuras con nombre grande */}
            <div className="hidden grid-rows-3 gap-2.5 md:grid">
              {rightTiles.map(c => {
                const img = catImage(c)
                return (
                  <Link key={c.id} href={l(`/collections/${c.slug}`)} className="group relative flex items-center justify-center overflow-hidden rounded-[3px] bg-[#4b4846]">
                    {img && <Image src={img} alt="" fill className="object-cover opacity-30 transition-transform duration-500 group-hover:scale-[1.05]" sizes="25vw" />}
                    <span className="relative px-3 text-center text-[24px] font-light uppercase tracking-[0.14em] text-white">{resolveBrand(c.name, siteName)}</span>
                  </Link>
                )
              })}
            </div>
          </div>

          {/* Celular: las mismas tarjetas en una tira que se desliza */}
          <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto md:hidden">
            {[...leftTiles, ...rightTiles].map(c => (
              <Link key={c.id} href={l(`/collections/${c.slug}`)}
                className="flex h-11 shrink-0 items-center rounded-[3px] bg-dior-black px-4 text-[13px] font-bold text-white">
                {resolveBrand(c.name, siteName)}
              </Link>
            ))}
          </div>
        </section>

        {/* 3. Categorias en circulos */}
        {circles.length > 0 && (
          <section className="pt-8 md:pt-12">
            <SectionTitle title={t.categories} />
            <div className="grid grid-cols-4 gap-x-2 gap-y-5 sm:grid-cols-6 lg:grid-cols-8">
              {circles.map(c => {
                const img = catImage(c)
                return (
                  <Link key={c.id} href={l(`/collections/${c.slug}`)} className="group flex flex-col items-center text-center">
                    <span className="relative block h-[68px] w-[68px] overflow-hidden rounded-full bg-dior-gray-100 sm:h-[90px] sm:w-[90px] md:h-[104px] md:w-[104px]">
                      {img && <Image src={img} alt={c.name} fill className="object-cover transition-transform duration-500 group-hover:scale-110" sizes="104px" />}
                    </span>
                    <span className="mt-2 line-clamp-2 text-[12px] leading-tight text-dior-gray-800 group-hover:underline md:text-[13px]">{resolveBrand(c.name, siteName)}</span>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

        {/* 4. Novedades */}
        {newIn.length > 0 && (
          <section className="pt-8 md:pt-12">
            <SectionTitle title={t.newIn} href={l('/collections')} more={t.all} />
            <ScrollRow>
              {newIn.map(p => (
                <div key={p.id} className="w-[42%] shrink-0 snap-start sm:w-[28%] md:w-[19%] lg:w-[16%]">
                  <ProductCard p={p} lang={lang} arsRate={arsRate} sizes="(max-width: 640px) 42vw, 18vw" />
                </div>
              ))}
            </ScrollRow>
          </section>
        )}

        {/* 5. Ofertas */}
        {deals.length > 0 && (
          <section className="mt-8 bg-dior-gray-50 p-3 md:mt-12 md:p-5">
            <SectionTitle title={t.deals} href={l('/collections')} more={t.all} />
            <ScrollRow>
              {deals.map(p => (
                <div key={p.id} className="w-[42%] shrink-0 snap-start sm:w-[28%] md:w-[19%] lg:w-[16%]">
                  <ProductCard p={p} lang={lang} arsRate={arsRate} sizes="(max-width: 640px) 42vw, 18vw" />
                </div>
              ))}
            </ScrollRow>
          </section>
        )}

        {/* 6. Tendencias */}
        {trending.length > 0 && (
          <section className="pt-8 md:pt-12">
            <SectionTitle title={t.trending} />
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
              {trending.map(p => <ProductCard key={p.id} p={p} lang={lang} arsRate={arsRate} />)}
            </div>
            <div className="mt-8 flex justify-center">
              <Link href={l('/collections')} className="border border-dior-black px-10 py-3 text-[13px] font-bold hover:bg-dior-black hover:text-white">{t.more}</Link>
            </div>
          </section>
        )}

        {/* 7. Lista de categorias en texto */}
        {categories.length > 0 && (
          <section className="mt-10 border-t border-dior-gray-200 py-8 md:mt-14">
            <h2 className="mb-4 text-[14px] font-bold">{t.topCats}</h2>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-[13px] text-dior-gray-600 sm:grid-cols-3 lg:grid-cols-5">
              {categories.flatMap(c => [c, ...c.children]).map(c => (
                <Link key={c.id} href={l(`/collections/${c.slug}`)} className="truncate hover:text-dior-black hover:underline">{resolveBrand(c.name, siteName)}</Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
