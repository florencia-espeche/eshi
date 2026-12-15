import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { DEFAULT_SITE_NAME, invalidateSiteNameCache } from '@/lib/site-name'
import { revalidatePath } from 'next/cache'
import { renameSiteNameEverywhere } from '@/lib/rename-site-name'
import { invalidateDictionaryCache } from '@/lib/site-content'

export async function GET() {
  const guard = await requireAdminApi()
  if (guard) return guard
  const s = await prisma.siteSettings.findUnique({ where: { id: 'singleton' } })
  return NextResponse.json(s ?? {})
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard
  const body = await req.json()

  // Capture the name currently stored so we can rewrite existing copy if it changes.
  const previous = await prisma.siteSettings.findUnique({
    where: { id: 'singleton' }, select: { siteName: true },
  }).catch(() => null)
  const oldName = previous?.siteName ?? ''
  const newName = body.siteName ?? DEFAULT_SITE_NAME

  const s = await prisma.siteSettings.upsert({
    where:  { id: 'singleton' },
    update: {
      instagramUrl:         body.instagramUrl ?? null,
      facebookUrl:          body.facebookUrl  ?? null,
      pinterestUrl:         body.pinterestUrl ?? null,
      youtubeUrl:           body.youtubeUrl   ?? null,
      tiktokUrl:            body.tiktokUrl    ?? null,
      footerCountryEn:      body.footerCountryEn ?? null,
      footerCountryEs:      body.footerCountryEs ?? null,
      footerCountryFr:      body.footerCountryFr || null,
      footerCountryIt:      body.footerCountryIt || null,
      supportEmail:         body.supportEmail ?? null,
      supportPhone:         body.supportPhone ?? null,
      announcementEnabled:  body.announcementEnabled ?? true,
      siteName:             body.siteName ?? DEFAULT_SITE_NAME,
      whatsappNumber:       body.whatsappNumber ?? null,
    },
    create: {
      id: 'singleton',
      instagramUrl:         body.instagramUrl ?? null,
      facebookUrl:          body.facebookUrl  ?? null,
      pinterestUrl:         body.pinterestUrl ?? null,
      youtubeUrl:           body.youtubeUrl   ?? null,
      tiktokUrl:            body.tiktokUrl    ?? null,
      footerCountryEn:      body.footerCountryEn ?? null,
      footerCountryEs:      body.footerCountryEs ?? null,
      footerCountryFr:      body.footerCountryFr || null,
      footerCountryIt:      body.footerCountryIt || null,
      supportEmail:         body.supportEmail ?? null,
      supportPhone:         body.supportPhone ?? null,
      announcementEnabled:  body.announcementEnabled ?? true,
      siteName:             body.siteName ?? DEFAULT_SITE_NAME,
      whatsappNumber:       body.whatsappNumber ?? null,
    },
  })

  // Rewrite stored copy that mentions the old name, so admins can write plain
  // text ("About Eshi") instead of a {{SITENAME}} placeholder and still have
  // it follow a rename.
  let renamed = 0
  if (oldName && newName && oldName !== newName) {
    const result = await renameSiteNameEverywhere(oldName, newName).catch(e => {
      console.error('[settings] rename cascade failed:', e)
      return { changed: 0 }
    })
    renamed = result.changed
    invalidateDictionaryCache()
  }

  invalidateSiteNameCache()
  revalidatePath('/', 'layout')
  return NextResponse.json({ ...s, renamedRecords: renamed })
}
