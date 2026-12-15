import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { revalidatePath } from 'next/cache'

interface Params { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const { id: routeId } = await params
  const guard = await requireAdminApi()
  if (guard) return guard

  const product = await prisma.product.findUnique({
    where: { id: routeId },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      images:   { orderBy: { position: 'asc' } },
      variants: { orderBy: [{ color: 'asc' }, { size: 'asc' }] },
    },
  })
  if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(product)
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id: routeId } = await params
  const guard = await requireAdminApi()
  if (guard) return guard

  const body = await req.json()

  const existing = await prisma.product.findUnique({ where: { id: routeId } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (body.slug && body.slug !== existing.slug) {
    const slugTaken = await prisma.product.findUnique({ where: { slug: body.slug } })
    if (slugTaken) {
      return NextResponse.json({ error: 'A product with this slug already exists' }, { status: 409 })
    }
  }

  if (body.categoryId) {
    const category = await prisma.category.findUnique({ where: { id: body.categoryId } })
    if (!category) return NextResponse.json({ error: 'Selected category does not exist' }, { status: 400 })
  }

  const images:   { url: string; alt?: string; position: number; color?: string | null }[] = body.images ?? []
  const variants: { size?: string | null; color?: string | null; sku: string; stock: number; price?: number | null }[] = body.variants ?? []

  const skus = variants.map(v => v.sku).filter(Boolean)
  if (skus.length !== new Set(skus).size) {
    return NextResponse.json({ error: 'Duplicate SKUs are not allowed within the same product' }, { status: 400 })
  }
  if (skus.length > 0) {
    const taken = await prisma.productVariant.findFirst({
      where: { sku: { in: skus }, productId: { not: routeId } },
    })
    if (taken) {
      return NextResponse.json({ error: `SKU "${taken.sku}" is already used by another product` }, { status: 409 })
    }
  }

  // Collect old Cloudinary publicIds before deleting images (for cleanup)
  const oldImages = await prisma.productImage.findMany({
    where: { productId: routeId },
    select: { cloudinaryPublicId: true },
  })
  const oldPublicIds = oldImages
    .map(i => i.cloudinaryPublicId)
    .filter((id): id is string => !!id)

  // Replace images/variants atomically
  const product = await prisma.$transaction(async (tx) => {
    await tx.productImage.deleteMany({ where: { productId: routeId } })
    await tx.productVariant.deleteMany({ where: { productId: routeId } })

    return tx.product.update({
      where: { id: routeId },
      data: {
        name:          body.name,
        slug:          body.slug,
        description:         body.description ?? '',
        nameEs:              body.nameEs ?? null,
        nameFr:              body.nameFr || null,
        nameIt:              body.nameIt || null,
        descriptionEs:       body.descriptionEs ?? null,
        descriptionFr:       body.descriptionFr || null,
        descriptionIt:       body.descriptionIt || null,
        accordionDetails:    body.accordionDetails    ?? null,
        accordionDetailsEs:  body.accordionDetailsEs  ?? null,
        accordionDetailsFr:  body.accordionDetailsFr || null,
        accordionDetailsIt:  body.accordionDetailsIt || null,
        accordionShipping:   body.accordionShipping   ?? null,
        accordionShippingEs: body.accordionShippingEs ?? null,
        accordionShippingFr: body.accordionShippingFr || null,
        accordionShippingIt: body.accordionShippingIt || null,
        accordionPayment:    body.accordionPayment    ?? null,
        accordionPaymentEs:  body.accordionPaymentEs  ?? null,
        accordionPaymentFr:  body.accordionPaymentFr || null,
        accordionPaymentIt:  body.accordionPaymentIt || null,
        price:         Number(body.price),
        compareAt:     body.compareAt != null && body.compareAt !== '' ? Number(body.compareAt) : null,
        categoryId:    body.categoryId,
        gender:        body.gender ?? 'WOMEN',
        featured:      !!body.featured,
        isNew:         !!body.isNew,
        images: {
          create: images.map((img, i) => ({
            url:                img.url,
            alt:                img.alt ?? null,
            position:           img.position ?? i,
            color:              img.color ?? null,
            cloudinaryPublicId: (img as any).cloudinaryPublicId ?? null,
            videoUrl:           (img as any).videoUrl ?? null,
          })),
        },
        variants: {
          create: variants.map(v => ({
            size: v.size ?? null, color: v.color ?? null, sku: v.sku, stock: Number(v.stock) || 0,
            price: v.price != null && (v.price as any) !== '' ? Number(v.price) : null,
          })),
        },
      },
      include: { images: true, variants: true },
    })
  })

  // Async cleanup of replaced Cloudinary assets (non-blocking)
  if (oldPublicIds.length > 0) {
    const newPublicIds = new Set(
      images.map((i: any) => i.cloudinaryPublicId).filter(Boolean)
    )
    const toDelete = oldPublicIds.filter(id => !newPublicIds.has(id))
    if (toDelete.length > 0) {
      import('cloudinary').then(({ v2: cloudinary }) => {
        cloudinary.config({
          cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
          api_key:    process.env.CLOUDINARY_API_KEY,
          api_secret: process.env.CLOUDINARY_API_SECRET,
        })
        toDelete.forEach(publicId => {
          cloudinary.uploader.destroy(publicId).catch((e: any) =>
            console.error('[Cloudinary cleanup]', publicId, e.message)
          )
        })
      })
    }
  }

  revalidatePath('/', 'layout')

  return NextResponse.json(product)
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id: routeId } = await params
  const guard = await requireAdminApi()
  if (guard) return guard

  const existing = await prisma.product.findUnique({
    where: { id: routeId },
    include: { orderItems: { select: { id: true }, take: 1 } },
  })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (existing.orderItems.length > 0) {
    revalidatePath('/', 'layout')
    return NextResponse.json(
      { error: 'Cannot delete: this product appears in existing orders. Consider unfeaturing it instead.' },
      { status: 409 },
    )
  }

  // images and variants cascade-delete via the schema's onDelete: Cascade
  await prisma.product.delete({ where: { id: routeId } })
  revalidatePath('/', 'layout')
  return NextResponse.json({ ok: true })
}
