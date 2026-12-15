import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import type { Locale } from '@/i18n/config'

export interface FooterLinkData { label: string; href: string }
export interface FooterColumnData { title: string; links: FooterLinkData[] }

export async function getFooterColumns(lang: Locale): Promise<FooterColumnData[]> {
  const columns = await safeQuery(() => prisma.footerColumn.findMany({
    orderBy: { sortOrder: 'asc' },
    include: { links: { orderBy: { sortOrder: 'asc' } } },
  }), [])

  return columns.map(col => ({
    title: (lang === 'es' && col.titleEs) ? col.titleEs : col.titleEn,
    links: col.links.map(link => ({
      label: (lang === 'es' && link.labelEs) ? link.labelEs : link.labelEn,
      href:  link.href,
    })),
  }))
}

export async function getSiteSettings() {
  return safeQuery(() => prisma.siteSettings.findUnique({ where: { id: 'singleton' } }), null)
}
