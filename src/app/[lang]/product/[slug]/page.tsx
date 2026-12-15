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

interface Props {
  params: Promise<{ lang: string; slug: string }>
  searchParams: Promise<{ color?: string }>
}

export async function generateMetadata({ params }: Props) {
  const { lang: _pLang, slug: _pSlug } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const p = await safeQuery(() => prisma.product.findUnique({ where: { slug: _pSlug } }), null)
  const name = p ? (lang === 'es' && (p as any).nameEs ? (p as any).nameEs : p.name) : 'Product'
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

  // Check wishlist status for current user
  let initialInWishlist = false
  try {
    const session = await auth()
    if (session?.user?.id) {
      const item = await prisma.wishlistItem.findUnique({
        where: { userId_productId: { userId: session.user.id, productId: product.id } },
      })
      initialInWishlist = !!item
    }
  } catch {}

  return (
    <div className="overflow-x-hidden w-full bg-white min-h-screen">
      <ProductDetail
        product={localized}
        initialColor={_sp.color}
        lang={lang}
        dict={dict.product}
        initialInWishlist={initialInWishlist}
      />
      <RelatedProducts
        productId={product.id}
        categoryId={product.categoryId}
        lang={lang}
      />
      <ProductReviews productId={product.id} lang={lang}/>
    </div>
  )
}
