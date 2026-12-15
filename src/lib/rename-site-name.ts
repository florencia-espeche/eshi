import { prisma } from '@/lib/prisma'

/**
 * Rewrites every occurrence of the previous store name with the new one
 * across all admin-editable content.
 *
 * This is what lets the admin type plain text ("About Eshi") in the footer,
 * pages or categories instead of a `{{SITENAME}}` placeholder: when the name
 * changes in Settings, the stored copy is rewritten to match.
 *
 * Matching is word-bounded, so compound names (a product line like
 * "Eshiviera") are left untouched. Nothing runs when the name is unchanged.
 */
export async function renameSiteNameEverywhere(oldName: string, newName: string) {
  const from = oldName.trim()
  const to   = newName.trim()
  if (!from || !to || from === to) return { changed: 0 }

  const re = new RegExp(`\\b${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g')
  const sub = (text: string | null | undefined) =>
    typeof text === 'string' ? text.replace(re, to) : text

  let changed = 0

  // ── Footer columns and their links ──────────────────────────────────────
  const columns = await prisma.footerColumn.findMany({ include: { links: true } }).catch(() => [])
  for (const col of columns) {
    const titleEn = sub(col.titleEn)
    const titleEs = sub(col.titleEs)
    if (titleEn !== col.titleEn || titleEs !== col.titleEs) {
      await prisma.footerColumn.update({
        where: { id: col.id },
        data:  { titleEn: titleEn as string, titleEs: titleEs as string | null },
      }).catch(() => {})
      changed++
    }
    for (const link of col.links) {
      const labelEn = sub(link.labelEn)
      const labelEs = sub(link.labelEs)
      if (labelEn !== link.labelEn || labelEs !== link.labelEs) {
        await prisma.footerLink.update({
          where: { id: link.id },
          data:  { labelEn: labelEn as string, labelEs: labelEs as string | null },
        }).catch(() => {})
        changed++
      }
    }
  }

  // ── Static pages ────────────────────────────────────────────────────────
  const pages = await prisma.page.findMany().catch(() => [])
  for (const page of pages) {
    const data: any = {}
    if (sub(page.title)     !== page.title)     data.title     = sub(page.title)
    if (sub(page.titleEs)   !== page.titleEs)   data.titleEs   = sub(page.titleEs)
    if (sub(page.content)   !== page.content)   data.content   = sub(page.content)
    if (sub(page.contentEs) !== page.contentEs) data.contentEs = sub(page.contentEs)
    if (Object.keys(data).length) {
      await prisma.page.update({ where: { id: page.id }, data }).catch(() => {})
      changed++
    }
  }

  // ── Category names (drive the mega-menu) ────────────────────────────────
  const categories = await prisma.category.findMany().catch(() => [])
  for (const cat of categories) {
    const data: any = {}
    if (sub(cat.name) !== cat.name) data.name = sub(cat.name)
    const nameEs = (cat as any).nameEs
    if (sub(nameEs) !== nameEs) data.nameEs = sub(nameEs)
    if (Object.keys(data).length) {
      await prisma.category.update({ where: { id: cat.id }, data }).catch(() => {})
      changed++
    }
  }

  // ── Editable site copy ──────────────────────────────────────────────────
  const rows = await prisma.siteContent.findMany().catch(() => [])
  for (const row of rows as any[]) {
    const valueEn = sub(row.valueEn)
    const valueEs = sub(row.valueEs)
    if (valueEn !== row.valueEn || valueEs !== row.valueEs) {
      await prisma.siteContent.update({
        where: { id: row.id },
        data:  { valueEn, valueEs },
      }).catch(() => {})
      changed++
    }
  }

  // ── Home sections ───────────────────────────────────────────────────────
  const sections = await prisma.homeSection.findMany().catch(() => [])
  for (const sec of sections as any[]) {
    const data: any = {}
    for (const field of ['eyebrowEn', 'eyebrowEs', 'titleEn', 'titleEs', 'bodyEn', 'bodyEs', 'linkLabelEn', 'linkLabelEs']) {
      if (field in sec && sub(sec[field]) !== sec[field]) data[field] = sub(sec[field])
    }
    if (Object.keys(data).length) {
      await prisma.homeSection.update({ where: { id: sec.id }, data }).catch(() => {})
      changed++
    }
  }

  return { changed }
}
