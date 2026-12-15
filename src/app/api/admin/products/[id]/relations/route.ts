import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { revalidatePath } from 'next/cache'

interface P { params: Promise<{ id: string }> }

// GET - list all manually curated related products for this product
export async function GET(_req: NextRequest, { params }: P) {
  const { id: routeId } = await params
  const guard = await requireAdminApi()
  if (guard) return guard

  const relations = await prisma.productRelation.findMany({
    where: { fromId: routeId },
    orderBy: { sortOrder: 'asc' },
    include: {
      to: {
        select: {
          id: true, name: true, slug: true, price: true,
          images: { orderBy: { position: 'asc' }, take: 1 },
        },
      },
    },
  })

  return NextResponse.json(relations.map(r => ({ relationId: r.id, sortOrder: r.sortOrder, ...r.to })))
}

// POST - add a related product { toId }
export async function POST(req: NextRequest, { params }: P) {
  const { id: routeId } = await params
  const guard = await requireAdminApi()
  if (guard) return guard

  const { toId } = await req.json()
  if (!toId) return NextResponse.json({ error: 'toId required' }, { status: 400 })
  if (toId === routeId) return NextResponse.json({ error: 'Cannot relate a product to itself' }, { status: 400 })

  // Check target exists
  const target = await prisma.product.findUnique({ where: { id: toId }, select: { id: true, name: true } })
  if (!target) return NextResponse.json({ error: 'Product not found' }, { status: 404 })

  const count = await prisma.productRelation.count({ where: { fromId: routeId } })

  const relation = await prisma.productRelation.upsert({
    where:  { fromId_toId: { fromId: routeId, toId } },
    update: {},
    create: { fromId: routeId, toId, sortOrder: count },
    include: {
      to: { select: { id: true, name: true, slug: true, price: true, images: { orderBy: { position: 'asc' }, take: 1 } } },
    },
  })

  revalidatePath('/', 'layout')

  return NextResponse.json({ relationId: relation.id, sortOrder: relation.sortOrder, ...relation.to }, { status: 201 })
}

// DELETE - remove a related product { relationId }
export async function DELETE(req: NextRequest, { params }: P) {
  const { id: routeId } = await params
  const guard = await requireAdminApi()
  if (guard) return guard

  const { relationId } = await req.json()
  if (!relationId) return NextResponse.json({ error: 'relationId required' }, { status: 400 })

  await prisma.productRelation.deleteMany({ where: { id: relationId, fromId: routeId } })
  revalidatePath('/', 'layout')
  return NextResponse.json({ ok: true })
}
