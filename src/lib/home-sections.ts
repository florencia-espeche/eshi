import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import type { Locale } from '@/i18n/config'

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
      eyebrow:   (lang === 'es' ? row.eyebrowEs : row.eyebrowEn) ?? row.eyebrowEn ?? null,
      title:     (lang === 'es' ? row.titleEs   : row.titleEn)   ?? row.titleEn   ?? null,
      body:      (lang === 'es' ? row.bodyEs    : row.bodyEn)    ?? row.bodyEn    ?? null,
      linkHref:  row.linkHref,
      linkLabel: (lang === 'es' ? row.linkLabelEs : row.linkLabelEn) ?? row.linkLabelEn ?? null,
    }
  }
  return map
}
