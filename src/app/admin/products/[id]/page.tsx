import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { ProductForm } from '@/components/admin/ProductForm'
import { RelatedProductsEditor } from '@/components/admin/RelatedProductsEditor'
import { parseItems } from '@/lib/accordion-items'

export const dynamic = 'force-dynamic'

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: routeId } = await params
  await requireAdmin()

  const [product, categories] = await Promise.all([
    prisma.product.findUnique({
      where: { id: routeId },
      include: {
        images:   { orderBy: { position: 'asc' } },
        variants: { orderBy: [{ color: 'asc' }, { size: 'asc' }] },
        relatedTo: {
          orderBy: { sortOrder: 'asc' },
          include: {
            to: {
              select: {
                id: true, name: true, slug: true, price: true,
                images: { orderBy: { position: 'asc' }, take: 1 },
              },
            },
          },
        },
      },
    }),
    prisma.category.findMany({
      select: { id: true, name: true, slug: true, parentId: true },
      orderBy: { name: 'asc' },
    }),
  ])

  if (!product) notFound()

  const initial = {
    id:            product.id,
    name:          product.name,
    slug:          product.slug,
    description:   product.description,
    nameEs:        product.nameEs ?? '',
    descriptionEs: product.descriptionEs ?? '',
    nameFr:        (product as any).nameFr ?? '',
    nameIt:        (product as any).nameIt ?? '',
    price:         String(product.price),
    compareAt:     product.compareAt != null ? String(product.compareAt) : '',
    categoryId:    product.categoryId,
    gender:        product.gender,
    featured:      product.featured,
    isNew:         product.isNew,
  }

  const initialVariants = product.variants.map(v => ({
    _key:  v.id,
    size:  v.size  ?? '',
    color: v.color ?? '',
    sku:   v.sku,
    stock: v.stock,
    price: v.price != null ? String(v.price) : '',
  }))

  const initialImages = product.images.map(img => ({
    _key:               img.id,
    url:                img.url,
    color:              img.color ?? '',
    position:           img.position,
    cloudinaryPublicId: (img as any).cloudinaryPublicId ?? undefined,
    videoUrl:           (img as any).videoUrl ?? undefined,
  }))

  const initialAccordion = {
    description:    product.description  ?? '',
    descriptionEs:  product.descriptionEs ?? '',
    descriptionFr:  (product as any).descriptionFr ?? '',
    descriptionIt:  (product as any).descriptionIt ?? '',
    details:        parseItems((product as any).accordionDetails),
    detailsEs:      parseItems((product as any).accordionDetailsEs),
    detailsFr:      parseItems((product as any).accordionDetailsFr),
    detailsIt:      parseItems((product as any).accordionDetailsIt),
    shipping:       parseItems((product as any).accordionShipping),
    shippingEs:     parseItems((product as any).accordionShippingEs),
    shippingFr:      parseItems((product as any).accordionShippingFr),
    shippingIt:      parseItems((product as any).accordionShippingIt),
    payment:        parseItems((product as any).accordionPayment),
    paymentEs:      parseItems((product as any).accordionPaymentEs),
    paymentFr:      parseItems((product as any).accordionPaymentFr),
    paymentIt:      parseItems((product as any).accordionPaymentIt),
  }
  const initialRelated = product.relatedTo.map(r => ({
    relationId: r.id,
    sortOrder:  r.sortOrder,
    id:         r.to.id,
    name:       r.to.name,
    slug:       r.to.slug,
    price:      r.to.price,
    images:     r.to.images,
  }))

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin / Productos</p>
        <h1 className="font-display text-3xl font-light">Editar: {product.name}</h1>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-10 items-start">

        {/* Main form */}
        <ProductForm
          initial={initial}
          initialAccordion={initialAccordion}
          categories={categories}
          initialVariants={initialVariants}
          initialImages={initialImages}
        />

        {/* Sidebar: curated related products */}
        <aside className="space-y-4 xl:sticky xl:top-6">
          <div>
            <h2 className="font-display text-xl font-light mb-1">Productos Relacionados</h2>
            <p className="font-body text-[12px] text-dior-gray-500 mb-4">
              Selecciona manualmente que productos aparecen en "Te puede interesar"
              de esta pagina. Busca por nombre o slug y agrega los que quieras.
            </p>
          </div>
          <RelatedProductsEditor
            productId={product.id}
            categoryId={product.categoryId}
            initialRelated={initialRelated}
          />
        </aside>
      </div>
    </div>
  )
}
