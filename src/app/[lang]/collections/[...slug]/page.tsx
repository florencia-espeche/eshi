import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { getAllCategories, getCategoryBySlug, getMenuCards, type CategoryWithChildren } from '@/lib/categories'
import { localizeProduct } from '@/lib/i18n-db'
import { getSiteName } from '@/lib/site-name'
import { resolveBrand } from '@/lib/resolve-brand'
import { usdToArs } from '@/lib/exchange-rate'
import { SortLinks } from '@/components/collections/SortLinks'
import { getDbDictionary } from '@/lib/site-content'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { ProductCard, type CardProduct } from '@/components/home/ProductCard'
import { HeroSlider, type HeroSlide } from '@/components/home/HeroSlider'
import { pick4 } from '@/i18n/pick'

interface Props {
  params: Promise<{ lang: string; slug: string[] }>
  searchParams: Promise<{ sort?: string }>
}

export async function generateMetadata({ params }: Props) {
  const { lang: _rawLang, slug: _rawSlug } = await params
  const lang = isValidLocale(_rawLang) ? _rawLang : defaultLocale
  const slug = _rawSlug[_rawSlug.length - 1]
  const [cat, siteName] = await Promise.all([getCategoryBySlug(slug, lang), getSiteName()])
  return { title: cat ? `${cat.name} - ${siteName}` : pick4(lang, 'Colección', 'Collection', 'Collection', 'Collezione') }
}

const isVideoUrl = (u: string) => /\.(mp4|webm|mov)(\?|$)/i.test(u)

function findPath(nodes: CategoryWithChildren[], slug: string, trail: CategoryWithChildren[] = []): CategoryWithChildren[] | null {
  for (const n of nodes) {
    if (n.slug === slug) return [...trail, n]
    const sub = findPath(n.children, slug, [...trail, n])
    if (sub) return sub
  }
  return null
}
const collectIds = (c: CategoryWithChildren): string[] => [c.id, ...c.children.flatMap(collectIds)]

interface Tile { key: string; type: 'image' | 'video'; src: string; poster?: string | null; label: string; href: string }

function TileCard({ t }: { t: Tile }) {
  return (
    <Link href={t.href} className="group relative block h-full w-full overflow-hidden rounded-[3px] bg-dior-gray-200">
      {t.type === 'video'
        ? <video autoPlay muted loop playsInline poster={t.poster ?? undefined} className="absolute inset-0 h-full w-full object-cover"><source src={t.src} type="video/mp4" /></video>
        : <Image src={t.src} alt={t.label} fill className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" sizes="(max-width: 768px) 50vw, 25vw" />}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
      <span className="absolute bottom-3 left-3 right-3 line-clamp-2 text-[14px] font-bold leading-tight text-white md:text-[16px]">{t.label}</span>
    </Link>
  )
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const { lang: _rawLang, slug: _rawSlug } = await params
  const _sp = await searchParams
  const lang = isValidLocale(_rawLang) ? _rawLang : defaultLocale
  const es = lang === 'es'
  const slug = _rawSlug[_rawSlug.length - 1]
  const fullSlug = _rawSlug.join('/')

  const [arsRate, siteName, dict, tree] = await Promise.all([
    es ? usdToArs(1).catch(() => 1000) : Promise.resolve(1),
    getSiteName(),
    getDbDictionary(lang as any),
    getAllCategories(lang as any),
  ])
  const path = findPath(tree, slug)
  if (!path) notFound()
  const cat = path[path.length - 1]
  const d = dict.collection
  const rd = (t: string) => resolveBrand(t, siteName)
  const l = (p: string) => `/${lang}${p}`

  // Productos de la categoria y de todas sus subcategorias (cualquier nivel)
  const ids = collectIds(cat)
  const orderBy =
    _sp.sort === 'price-asc' ? { price: 'asc' as const } :
    _sp.sort === 'price-desc' ? { price: 'desc' as const } :
    { createdAt: 'desc' as const }

  const rows: any[] = await safeQuery(() => prisma.product.findMany({
    where: { category: { id: { in: ids } } },
    orderBy,
    include: {
      images: { orderBy: { position: 'asc' } },
      _count: { select: { reviews: { where: { approved: true } } } },
    },
  }), [] as any[])

  const avg = await prisma.review.groupBy({
    by: ['productId'], where: { productId: { in: rows.map((p: any) => p.id) }, approved: true }, _avg: { rating: true },
  }).catch(() => [] as any[])
  const avgMap = Object.fromEntries((avg as any[]).map(r => [r.productId, r._avg.rating]))

  const products: (CardProduct & { categoryId: string })[] = rows.map((raw: any) => {
    const p: any = localizeProduct(raw, lang as any)
    const imgs: any[] = (raw.images as any[])
    const firstColor = imgs.find(i => i.color)?.color
    const pool = imgs.filter(i => !i.videoUrl && (firstColor ? i.color === firstColor : true))
    const list = pool.length > 0 ? pool : imgs.filter(i => !i.videoUrl)
    return {
      id: raw.id, slug: raw.slug, name: p.name, price: raw.price, compareAt: raw.compareAt ?? null, isNew: !!raw.isNew,
      categoryId: raw.categoryId,
      image: list[0]?.url ?? imgs[0]?.url ?? null, imageAlt: list[1]?.url ?? null,
      rating: avgMap[raw.id] ?? null, reviews: raw._count?.reviews ?? 0,
    }
  })

  const byCat = new Map<string, string>()
  for (const p of products) if (p.image && !byCat.has(p.categoryId)) byCat.set(p.categoryId, p.image)
  const catImage = (c: CategoryWithChildren): string | null => {
    if (c.heroImage1 && !isVideoUrl(c.heroImage1)) return c.heroImage1
    if (c.menuCard1Type !== 'video' && c.menuCard1Src) return c.menuCard1Src
    if (byCat.has(c.id)) return byCat.get(c.id)!
    for (const ch of c.children) { const u = catImage(ch); if (u) return u }
    return null
  }

  // Slider central: video + imagen de la categoria
  const video = cat.heroVideo1 || cat.heroVideo2 || null
  const imgMain = (cat.heroImage1 && !isVideoUrl(cat.heroImage1) ? cat.heroImage1 : null) ?? (cat.heroImage2 && !isVideoUrl(cat.heroImage2) ? cat.heroImage2 : null) ?? catImage(cat)
  const parentName = path.length > 1 ? path[path.length - 2].name : null
  const slides: HeroSlide[] = []
  if (video) slides.push({ key: 'video', image: imgMain ?? '', video, eyebrow: parentName ? rd(parentName) : null, title: rd(cat.name) })
  if (imgMain) slides.push({ key: 'image', image: imgMain, eyebrow: parentName ? rd(parentName) : null, title: rd(cat.name) })
  if (slides.length === 1 && cat.heroImage2 && !isVideoUrl(cat.heroImage2) && cat.heroImage2 !== imgMain) {
    slides.push({ key: 'image2', image: cat.heroImage2, eyebrow: null, title: rd(cat.name) })
  }

  // Tarjetas laterales: Card1..Card4 de la categoria; si faltan, se completan con subcategorias y productos
  const tiles: Tile[] = getMenuCards(cat, lang).map((c: any, i: number) => ({
    key: `card${i}`, type: c.type === 'video' ? 'video' : 'image', src: c.src, poster: c.poster, label: rd(c.label),
    href: c.href.startsWith('/') ? l(c.href) : c.href === '#' ? '#' : l(`/${c.href}`),
  }))
  for (const ch of cat.children) {
    const img = catImage(ch)
    if (tiles.length < 4 && img) tiles.push({ key: `ch-${ch.id}`, type: 'image', src: img, label: rd(ch.name), href: l(`/collections/${ch.slug}`) })
  }
  for (const p of products) {
    if (tiles.length < 4 && p.image) tiles.push({ key: `p-${p.id}`, type: 'image', src: p.image, label: p.name, href: l(`/product/${p.slug}`) })
  }
  const left = tiles.slice(0, 2)
  const right = tiles.slice(2, 4)

  const t = {
    sub: pick4(lang, 'Categorías', 'Shop by category', 'Catégories', 'Categorie'),
    products: pick4(lang, 'Productos', 'Products', 'Produits', 'Prodotti'),
  }
  const Circle = ({ c }: { c: CategoryWithChildren }) => {
    const img = catImage(c)
    return (
      <Link href={l(`/collections/${c.slug}`)} className="group flex flex-col items-center text-center">
        <span className="relative block h-[68px] w-[68px] overflow-hidden rounded-full bg-dior-gray-100 sm:h-[90px] sm:w-[90px] md:h-[104px] md:w-[104px]">
          {img && <Image src={img} alt={c.name} fill className="object-cover transition-transform duration-500 group-hover:scale-110" sizes="104px" />}
        </span>
        <span className="mt-2 line-clamp-2 text-[12px] leading-tight text-dior-gray-800 group-hover:underline md:text-[13px]">{rd(c.name)}</span>
      </Link>
    )
  }
  const groups = cat.children.filter(ch => ch.children.length > 0)

  return (
    <div className="w-full overflow-x-hidden bg-white">
      <div className="mx-auto max-w-[1600px] px-3 md:px-6">
        {/* Migas de pan */}
        <div className="flex flex-wrap items-center gap-1.5 py-3 text-[12px] text-dior-gray-500">
          <Link href={l('/')} className="hover:text-dior-black hover:underline">{pick4(lang, 'Inicio', 'Home', 'Accueil', 'Home')}</Link>
          {path.map((c, i) => (
            <span key={c.slug} className="flex items-center gap-1.5">
              <span>/</span>
              {i === path.length - 1
                ? <span className="font-semibold text-dior-black">{rd(c.name)}</span>
                : <Link href={l(`/collections/${c.slug}`)} className="hover:text-dior-black hover:underline">{rd(c.name)}</Link>}
            </span>
          ))}
        </div>

        {/* Fila superior: 2 tarjetas | slider | 2 tarjetas */}
        {(slides.length > 0 || tiles.length > 0) && (
          <section>
            <div className="grid gap-2.5 md:h-[345px] md:grid-cols-[minmax(0,1fr)_minmax(0,2.45fr)_minmax(0,1fr)]">
              <div className="hidden grid-rows-2 gap-2.5 md:grid">{left.map(c => <TileCard key={c.key} t={c} />)}</div>
              <div className="aspect-[16/9] md:aspect-auto md:h-full">
                {slides.length > 0
                  ? <HeroSlider slides={slides} />
                  : <div className="flex h-full items-center justify-center bg-dior-black text-[32px] font-extrabold text-white">{rd(cat.name)}</div>}
              </div>
              <div className="hidden grid-rows-2 gap-2.5 md:grid">{right.map(c => <TileCard key={c.key} t={c} />)}</div>
            </div>
            {/* Celular: las tarjetas debajo del slider */}
            <div className="mt-2.5 grid grid-cols-2 gap-2.5 md:hidden">
              {tiles.slice(0, 4).map(c => <div key={c.key} style={{ aspectRatio: '4/3' }}><TileCard t={c} /></div>)}
            </div>
          </section>
        )}

        {/* Subcategorias */}
        {cat.children.length > 0 && (
          <section className="pt-8 md:pt-10">
            <h2 className="mb-4 text-[20px] font-bold md:text-[24px]">{t.sub}</h2>
            <div className="grid grid-cols-4 gap-x-2 gap-y-5 sm:grid-cols-6 lg:grid-cols-8">
              {cat.children.map(ch => <Circle key={ch.id} c={ch} />)}
            </div>
          </section>
        )}

        {/* Sub-subcategorias, agrupadas por subcategoria */}
        {groups.map(g => (
          <section key={g.id} className="pt-8">
            <div className="mb-3 flex items-end justify-between">
              <h3 className="text-[16px] font-bold md:text-[18px]">{rd(g.name)}</h3>
              <Link href={l(`/collections/${g.slug}`)} className="text-[13px] font-semibold underline underline-offset-4 hover:text-dior-gray-500">{pick4(lang, 'Ver todo', 'View all', 'Tout voir', 'Vedi tutto')}</Link>
            </div>
            <div className="grid grid-cols-4 gap-x-2 gap-y-5 sm:grid-cols-6 lg:grid-cols-8">
              {g.children.map(sc => <Circle key={sc.id} c={sc} />)}
            </div>
          </section>
        ))}

        {/* Productos */}
        <section className="pb-12 pt-10 md:pt-12">
          <div className="mb-6 flex flex-col gap-3 border-b border-dior-gray-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-[20px] font-bold md:text-[24px]">
              {t.products} <span className="text-[14px] font-normal text-dior-gray-500">({products.length} {products.length === 1 ? d.product : d.products})</span>
            </h2>
            <SortLinks
              options={[
                { label: d.sortNew, value: '' },
                { label: d.sortPriceAsc, value: 'price-asc' },
                { label: d.sortPriceDesc, value: 'price-desc' },
              ]}
              current={_sp.sort ?? ''}
              basePath={l(`/collections/${fullSlug}`)}
            />
          </div>

          {products.length === 0 ? (
            <div className="py-24 text-center">
              <p className="mb-3 text-[20px] font-bold text-dior-gray-500">{d.noProducts}</p>
              <p className="mb-8 text-[14px] text-dior-gray-500">{d.noProductsDesc}</p>
              <Link href={l('/')} className="btn-dior-outline px-10 py-3 text-[12px]">{d.returnHome}</Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {products.map(p => <ProductCard key={p.id} p={p} lang={lang} arsRate={arsRate} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
