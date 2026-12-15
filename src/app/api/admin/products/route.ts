import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { revalidatePath } from 'next/cache'

export async function GET(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard

  const { searchParams } = new URL(req.url)
  const q          = searchParams.get('q') ?? ''
  const categoryId = searchParams.get('categoryId') ?? ''
  const page       = Math.max(1, Number(searchParams.get('page') ?? 1))
  const perPage    = 30

  const where: any = {}
  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { slug: { contains: q, mode: 'insensitive' } },
    ]
  }
  if (categoryId) where.categoryId = categoryId

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * perPage,
      take: perPage,
      include: {
        category: { select: { id: true, name: true } },
        images:   { orderBy: { position: 'asc' }, take: 1 },
        variants: { select: { id: true, stock: true } },
      },
    }),
    prisma.product.count({ where }),
  ])

  return NextResponse.json({ products, total, page, perPage, totalPages: Math.ceil(total / perPage) })
}

export async function POST(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard

  const body = await req.json()

  if (!body.name || !body.slug || !body.categoryId || body.price == null) {
    return NextResponse.json({ error: 'name, slug, categoryId and price are required' }, { status: 400 })
  }

  const existing = await prisma.product.findUnique({ where: { slug: body.slug } })
  if (existing) {
    return NextResponse.json({ error: 'A product with this slug already exists' }, { status: 409 })
  }

  const category = await prisma.category.findUnique({ where: { id: body.categoryId } })
  if (!category) {
    return NextResponse.json({ error: 'Selected category does not exist' }, { status: 400 })
  }

  const images:   { url: string; alt?: string; position: number; color?: string | null }[] = body.images ?? []
  const variants: { size?: string | null; color?: string | null; sku: string; stock: number; price?: number | null }[] = body.variants ?? []

  const skus = variants.map(v => v.sku).filter(Boolean)
  if (skus.length !== new Set(skus).size) {
    return NextResponse.json({ error: 'Duplicate SKUs are not allowed within the same product' }, { status: 400 })
  }
  if (skus.length > 0) {
    const taken = await prisma.productVariant.findFirst({ where: { sku: { in: skus } } })
    if (taken) {
      return NextResponse.json({ error: `SKU "${taken.sku}" is already used by another product` }, { status: 409 })
    }
  }

  const product = await prisma.product.create({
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

  revalidatePath('/', 'layout')

  return NextResponse.json(product, { status: 201 })
}
