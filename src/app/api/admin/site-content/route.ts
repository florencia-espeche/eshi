import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { invalidateDictionaryCache } from '@/lib/site-content'
import { revalidatePath } from 'next/cache'

// "home" is excluded here on purpose - its content is edited through the
// dedicated Homepage Builder (/admin/homepage), which is backed by the
// HomeSection model instead of flat SiteContent rows.
const EDITABLE_GROUPS = ['nav', 'cart', 'product', 'collection', 'account', 'auth', 'footer']

export async function GET(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard

  const { searchParams } = new URL(req.url)
  const group = searchParams.get('group') ?? ''

  const where = group
    ? { group }
    : { group: { in: EDITABLE_GROUPS } }

  const rows = await prisma.siteContent.findMany({ where, orderBy: { key: 'asc' } })
  return NextResponse.json(rows)
}

// Bulk upsert: body = { items: [{ key, valueEn, valueEs, valueFr, valueIt }, ...] }
export async function PATCH(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard

  const body = await req.json()
  const items = body.items ?? []

  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: 'items array is required' }, { status: 400 })
  }

  const results = []
  for (const item of items) {
    if (!item.key) continue
    const group = item.key.split('.')[0]
    const row = await prisma.siteContent.upsert({
      where:  { key: item.key },
      update: { valueEn: item.valueEn ?? '', valueEs: item.valueEs ?? '', valueFr: item.valueFr ?? '', valueIt: item.valueIt ?? '' },
      create: { key: item.key, group, valueEn: item.valueEn ?? '', valueEs: item.valueEs ?? '', valueFr: item.valueFr ?? '', valueIt: item.valueIt ?? '' },
    })
    results.push(row)
  }

  invalidateDictionaryCache()

  revalidatePath('/', 'layout')

  return NextResponse.json({ ok: true, items: results })
}
