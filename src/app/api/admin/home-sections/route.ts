import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { revalidatePath } from 'next/cache'

const VALID_KEYS = [
  'hero', 'gap1', 'section2', 'gap2', 'section3', 'gap3', 'section4', 'gap4',
  'section5', 'gap5', 'section6', 'gap6', 'quote', 'sectionClose',
]

export async function GET() {
  const guard = await requireAdminApi()
  if (guard) return guard

  const rows = await prisma.homeSection.findMany()
  return NextResponse.json(rows)
}

// Bulk upsert: body = { sections: [{ key, mediaUrl, posterUrl, ... }, ...] }
// Each section is saved independently of the others (no all-or-nothing failure).
export async function PATCH(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard

  const body = await req.json()
  const sections = body.sections ?? []

  if (!Array.isArray(sections) || sections.length === 0) {
    return NextResponse.json({ error: 'sections array is required' }, { status: 400 })
  }

  const invalidKey = sections.find((s: any) => !VALID_KEYS.includes(s.key))
  if (invalidKey) {
    return NextResponse.json({ error: `Unknown section key: ${invalidKey.key}` }, { status: 400 })
  }

  const results = []
  for (const s of sections) {
    const data = {
      mediaUrl:    s.mediaUrl ?? null,
      posterUrl:   s.posterUrl ?? null,
      eyebrowEn:   s.eyebrowEn ?? null,
      eyebrowEs:   s.eyebrowEs ?? null,
      eyebrowFr:   s.eyebrowFr || null,
      eyebrowIt:   s.eyebrowIt || null,
      titleEn:     s.titleEn ?? null,
      titleEs:     s.titleEs ?? null,
      titleFr:     s.titleFr || null,
      titleIt:     s.titleIt || null,
      bodyEn:      s.bodyEn ?? null,
      bodyEs:      s.bodyEs ?? null,
      bodyFr:      s.bodyFr || null,
      bodyIt:      s.bodyIt || null,
      linkHref:    s.linkHref ?? null,
      linkLabelEn: s.linkLabelEn ?? null,
      linkLabelEs: s.linkLabelEs ?? null,
      linkLabelFr: s.linkLabelFr || null,
      linkLabelIt: s.linkLabelIt || null,
    }
    const row = await prisma.homeSection.upsert({
      where:  { key: s.key },
      update: data,
      create: { key: s.key, ...data },
    })
    results.push(row)
  }

  revalidatePath('/', 'layout')

  return NextResponse.json({ ok: true, sections: results })
}
