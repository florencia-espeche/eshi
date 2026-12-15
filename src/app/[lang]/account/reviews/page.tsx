import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { getSiteName } from '@/lib/site-name'
import { AccountReviews } from '@/components/account/AccountReviews'
import Image from 'next/image'
import Link from 'next/link'
import { pick4 } from '@/i18n/pick'
import { trField } from '@/i18n/fields'

export default async function AccountReviewsPage({ params }: { params: Promise<{ lang: string }> }) {
  const session = await auth()
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  if (!session?.user?.id) redirect(`/${lang}/auth/login?callbackUrl=/${lang}/account/reviews`)

  const isEs     = lang === 'es'
  const siteName = await getSiteName()
  const userId   = session.user.id

  // Get all products the user has purchased (paid orders)
  const paidOrders = await prisma.order.findMany({
    where:   { userId, status: { in: ['PAID','PROCESSING','SHIPPED','DELIVERED'] } },
    include: {
      items: {
        include: {
          product: {
            include: { images: { orderBy: { position: 'asc' }, take: 1 } }
          }
        }
      }
    }
  }).catch(() => [])

  // Deduplicate products
  const productMap = new Map<string, any>()
  for (const order of paidOrders) {
    for (const item of order.items) {
      if (item.product && !productMap.has(item.product.id)) {
        productMap.set(item.product.id, item.product)
      }
    }
  }
  const purchasedProducts = Array.from(productMap.values())

  // Get existing reviews by this user
  const existingReviews = await prisma.review.findMany({
    where: { userId },
  }).catch(() => [])
  const reviewedProductIds = new Set(existingReviews.map((r: any) => r.productId))

  const productsForReview = purchasedProducts.map(p => ({
    id:       p.id,
    name:     trField<string>(p, 'name', lang) || p.name,
    slug:     p.slug,
    image:    p.images[0]?.url ?? null,
    reviewed: reviewedProductIds.has(p.id),
    review:   existingReviews.find((r: any) => r.productId === p.id) ?? null,
  }))

  return (
    <div className="overflow-x-hidden w-full bg-white min-h-screen">
      <div className="max-w-screen-lg mx-auto px-6 md:px-10 lg:px-16 py-12 md:py-20">

        {/* Header */}
        <div className="mb-10 flex items-center gap-4">
          <Link href={`/${lang}/account`}
            className="text-dior-gray-400 hover:text-dior-black transition-colors">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="m15 18-6-6 6-6"/>
            </svg>
          </Link>
          <div>
            <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-1">
              {siteName.toUpperCase()}
            </p>
            <h1 className="font-display text-3xl font-light">
              {pick4(lang, 'Mis Reseñas', 'My Reviews', 'Mes avis', 'Le mie recensioni')}
            </h1>
          </div>
        </div>

        {purchasedProducts.length === 0 ? (
          <div className="text-center py-20">
            <p className="font-display text-2xl font-light text-dior-gray-300 mb-4">
              {pick4(lang, 'Sin compras todavía', 'No purchases yet', 'Aucun achat pour le moment', 'Ancora nessun acquisto')}
            </p>
            <p className="font-body text-sm text-dior-gray-400 mb-8">
              {pick4(lang, 'Las reseñas solo pueden ser escritas por compradores verificados.', 'Reviews can only be written by verified purchasers.', 'Seuls les acheteurs vérifiés peuvent écrire des avis.', 'Solo gli acquirenti verificati possono scrivere recensioni.')}
            </p>
            <Link href={`/${lang}/collections`} className="btn-dior px-8 py-3 text-[11px]">
              {pick4(lang, 'Explorar Colecciones', 'Explore Collections', 'Explorer les collections', 'Esplora le collezioni')}
            </Link>
          </div>
        ) : (
          <AccountReviews products={productsForReview} lang={lang}/>
        )}
      </div>
    </div>
  )
}
