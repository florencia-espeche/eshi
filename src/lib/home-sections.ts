import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import type { Locale } from '@/i18n/config'
import { trField } from '@/i18n/fields'

export interface HomeSectionContent {
  mediaUrl:  string | null
  posterUrl: string | null
  eyebrow:   string | null
  title:     string | null
  body:      string | null
  linkHref:  string | null
  linkLabel: string | null
}

// Fetch every HomeSection row and localize it into a flat { key: content } map.
// Falls back to EN values when an ES translation is missing for a field.
export async function getHomeSections(lang: Locale): Promise<Record<string, HomeSectionContent>> {
  const rows = await safeQuery(() => prisma.homeSection.findMany(), [])
  const map: Record<string, HomeSectionContent> = {}

  for (const row of rows) {
    map[row.key] = {
      mediaUrl:  row.mediaUrl,
      posterUrl: row.posterUrl,
      eyebrow:   trField<string | null>(row, 'eyebrow', lang, 'eyebrowEn') ?? null,
      title:     trField<string | null>(row, 'title', lang, 'titleEn') ?? null,
      body:      trField<string | null>(row, 'body', lang, 'bodyEn') ?? null,
      linkHref:  row.linkHref,
      linkLabel: trField<string | null>(row, 'linkLabel', lang, 'linkLabelEn') ?? null,
    }
  }
  return map
}
