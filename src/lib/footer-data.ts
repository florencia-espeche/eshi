import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import type { Locale } from '@/i18n/config'
import { trField } from '@/i18n/fields'

export interface FooterLinkData { label: string; href: string }
export interface FooterColumnData { title: string; links: FooterLinkData[] }

export async function getFooterColumns(lang: Locale): Promise<FooterColumnData[]> {
  const columns = await safeQuery(() => prisma.footerColumn.findMany({
    orderBy: { sortOrder: 'asc' },
    include: { links: { orderBy: { sortOrder: 'asc' } } },
  }), [])

  return columns.map(col => ({
    title: trField<string>(col, 'title', lang, 'titleEn'),
    links: col.links.map(link => ({
      label: trField<string>(link, 'label', lang, 'labelEn'),
      href:  link.href,
    })),
  }))
}

export async function getSiteSettings() {
  return safeQuery(() => prisma.siteSettings.findUnique({ where: { id: 'singleton' } }), null)
}
