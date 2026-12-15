import { trField } from '@/i18n/fields'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { auth } from '@/auth'
import { ProductDetail } from '@/components/product/ProductDetail'
import { RelatedProducts } from '@/components/product/RelatedProducts'
import { ProductReviews } from '@/components/product/ProductReviews'
import { getDbDictionary } from '@/lib/site-content'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { localizeProduct } from '@/lib/i18n-db'
import { getSiteName } from '@/lib/site-name'
import { getAllCategories, type CategoryWithChildren } from '@/lib/categories'
import { resolveBrand } from '@/lib/resolve-brand'

function findPath(nodes: CategoryWithChildren[], slug: string, trail: CategoryWithChildren[] = []): CategoryWithChildren[] | null {
  for (const n of nodes) {
    if (n.slug === slug) return [...trail, n]
    const sub = findPath(n.children, slug, [...trail, n])
    if (sub) return sub
  }
  return null
}

interface Props {
  params: Promise<{ lang: string; slug: string }>
  searchParams: Promise<{ color?: string }>
}

export async function generateMetadata({ params }: Props) {
  const { lang: _pLang, slug: _pSlug } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const p = await safeQuery(() => prisma.product.findUnique({ where: { slug: _pSlug } }), null)
  const name = p ? trField<string>(p, 'name', lang) : 'Product'
  const siteName = await getSiteName()
  return { title: `${name} - ${siteName}` }
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { lang: _pLang, slug: _pSlug } = await params
  const _sp  = await searchParams
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const dict = await getDbDictionary(lang as any)

  const product = await safeQuery(() => prisma.product.findUnique({
    where: { slug: _pSlug },
    include: {
      images:   { orderBy: { position: 'asc' } },
      variants: { orderBy: [{ color: 'asc' }, { size: 'asc' }] },
      category: true,
    },
  }), null)

  if (!product) notFound()

  const localized = localizeProduct(product, lang as any)
  const siteName = await getSiteName()

  // Calificacion, ventas reales y ruta de categorias para el encabezado de la ficha
  const [ratingAgg, soldAgg, tree] = await Promise.all([
    prisma.review.aggregate({ where: { productId: product.id, approved: true }, _avg: { rating: true }, _count: { _all: true } }).catch(() => null),
    prisma.orderItem.aggregate({
      where: { productId: product.id, order: { status: { in: ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] } } },
      _sum: { quantity: true },
    }).catch(() => null),
    getAllCategories(lang as any),
  ])
  // "Más vendido": solo si el producto está entre los más vendidos de toda la tienda
  // (ventas reales, pedidos pagados). Ajustar BEST_SELLER_TOP y BEST_SELLER_MIN si se quiere más o menos exigente.
  const BEST_SELLER_TOP = 10
  const BEST_SELLER_MIN = 5
  const soldQty = soldAgg?._sum.quantity ?? 0
  let isBestSeller = false
  if (soldQty >= BEST_SELLER_MIN) {
    const top = await prisma.orderItem.groupBy({
      by: ['productId'],
      where: { order: { status: { in: ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] } } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: BEST_SELLER_TOP,
    }).catch(() => [] as { productId: string }[])
    isBestSeller = top.some((t: any) => t.productId === product.id)
  }
  const meta = {
    avg: ratingAgg?._avg.rating ?? 0,
    reviews: ratingAgg?._count._all ?? 0,
    sold: soldAgg?._sum.quantity ?? 0,
    featured: isBestSeller,
    siteName,
  }
  const path = findPath(tree, product.category.slug) ?? []
  const name = (localized as any).name as string

  // Check wishlist status for current user
  let initialInWishlist = false
  let wishlistColor: string | null = null
  try {
    const session = await auth()
    if (session?.user?.id) {
      const item = await prisma.wishlistItem.findUnique({
        where: { userId_productId: { userId: session.user.id, productId: product.id } },
      })
      initialInWishlist = !!item
      wishlistColor = item?.color ?? null
    }
  } catch {}

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white pb-20 md:pb-0">
      <nav aria-label="Breadcrumb" className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-1.5 px-3 pt-3 text-[12px] text-dior-gray-500 md:px-6">
        <Link href={`/${lang}`} className="hover:text-dior-black hover:underline">Home</Link>
        {path.map(c => (
          <span key={c.slug} className="flex items-center gap-1.5">
            <span>/</span>
            <Link href={`/${lang}/collections/${c.slug}`} className="hover:text-dior-black hover:underline">{resolveBrand(c.name, siteName)}</Link>
          </span>
        ))}
        <span>/</span>
        <span className="truncate font-semibold text-dior-black" style={{ maxWidth: '40ch' }}>{name}</span>
      </nav>
      <ProductDetail
        product={localized}
        initialColor={_sp.color ?? wishlistColor ?? undefined}
        lang={lang}
        dict={dict.product}
        initialInWishlist={initialInWishlist}
        initialWishlistColor={wishlistColor}
        meta={meta}
      />
      <RelatedProducts
        productId={product.id}
        categoryId={product.categoryId}
        lang={lang}
      />
      <div id="reviews"><ProductReviews productId={product.id} lang={lang}/></div>
    </div>
  )
}
