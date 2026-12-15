import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { RelatedProductsCarousel } from './RelatedProductsCarousel'
import { pick4 } from '@/i18n/pick'

interface Props {
  productId:  string
  categoryId: string
  lang:       string
}

export async function RelatedProducts({ productId, categoryId, lang }: Props) {
  const curated = await safeQuery(() => prisma.productRelation.findMany({
    where:   { fromId: productId },
    orderBy: { sortOrder: 'asc' },
    include: { to: { include: { images: { orderBy: { position: 'asc' }, take: 2 } } } },
  }), [])

  let products: any[] = curated.map(r => r.to)

  if (products.length === 0) {
    products = await safeQuery(() => prisma.product.findMany({
      where:   { categoryId, id: { not: productId } },
      orderBy: { createdAt: 'desc' },
      take:    8,
      include: { images: { orderBy: { position: 'asc' }, take: 2 } },
    }), [])
  }

  if (products.length === 0) return null

  const isCurated = curated.length > 0
  const title     = pick4(lang, 'Te Puede Interesar', 'You May Also Like', 'Vous aimerez aussi', 'Potrebbe interessarti')
  const subtitle  = !isCurated
    ? (pick4(lang, 'De la misma coleccion', 'From the same collection', 'De la même collection', 'Della stessa collezione'))
    : undefined

  return (
    <RelatedProductsCarousel
      products={products}
      lang={lang}
      title={title}
      subtitle={subtitle}
    />
  )
}
