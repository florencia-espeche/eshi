import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'

// Recursively collect all category IDs in a subtree (root + all descendants)
async function getAllCategoryIds(rootId: string): Promise<string[]> {
  const all: string[] = [rootId]
  const children = await prisma.category.findMany({
    where:  { parentId: rootId },
    select: { id: true },
  })
  for (const child of children) {
    const sub = await getAllCategoryIds(child.id)
    all.push(...sub)
  }
  return all
}

// GET /api/admin/products/by-category?categoryId=xxx&excludeId=xxx
export async function GET(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard

  const { searchParams } = new URL(req.url)
  const categoryId = searchParams.get('categoryId') ?? ''
  const excludeId  = searchParams.get('excludeId')  ?? ''

  if (!categoryId) return NextResponse.json({ error: 'categoryId required' }, { status: 400 })

  // Get root category to walk up to the top-level category of this product
  // e.g. "women-pumps" → parent "women-shoes" → parent "women" shoes top-level
  // We walk UP to find the closest ancestor that represents a meaningful collection
  // (immediate parent or grandparent), then walk DOWN from there.
  let pivotId = categoryId

  // Walk up at most 2 levels to find a good subtree root
  // (avoids showing all 200+ women products when we just want shoes)
  const cat = await prisma.category.findUnique({
    where:  { id: categoryId },
    select: { id: true, parentId: true, parent: { select: { id: true, parentId: true } } },
  })

  if (cat?.parent) {
    // Use immediate parent (e.g. women-shoes) as pivot
    pivotId = cat.parent.id
  }

  // Get all IDs in this subtree
  const categoryIds = await getAllCategoryIds(pivotId)

  const products = await prisma.product.findMany({
    where: {
      categoryId: { in: categoryIds },
      id:         excludeId ? { not: excludeId } : undefined,
    },
    orderBy: [{ categoryId: 'asc' }, { name: 'asc' }],
    select: {
      id: true, name: true, slug: true, price: true,
      category: { select: { name: true } },
      images: { orderBy: { position: 'asc' }, take: 1 },
    },
  })

  return NextResponse.json(products)
}
