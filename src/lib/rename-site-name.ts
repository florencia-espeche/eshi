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
    const titleFr = sub(col.titleFr)
    const titleIt = sub(col.titleIt)
    if (titleEn !== col.titleEn || titleEs !== col.titleEs || titleFr !== col.titleFr || titleIt !== col.titleIt) {
      await prisma.footerColumn.update({
        where: { id: col.id },
        data:  { titleEn: titleEn as string, titleEs: titleEs as string | null, titleFr: titleFr as string | null, titleIt: titleIt as string | null },
      }).catch(() => {})
      changed++
    }
    for (const link of col.links) {
      const labelEn = sub(link.labelEn)
      const labelEs = sub(link.labelEs)
      const labelFr = sub(link.labelFr)
      const labelIt = sub(link.labelIt)
      if (labelEn !== link.labelEn || labelEs !== link.labelEs || labelFr !== link.labelFr || labelIt !== link.labelIt) {
        await prisma.footerLink.update({
          where: { id: link.id },
          data:  { labelEn: labelEn as string, labelEs: labelEs as string | null, labelFr: labelFr as string | null, labelIt: labelIt as string | null },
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
    for (const f of ['titleFr', 'titleIt', 'contentFr', 'contentIt'] as const) {
      if (sub(page[f]) !== page[f]) data[f] = sub(page[f])
    }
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
    for (const f of ['nameFr', 'nameIt']) {
      const v = (cat as any)[f]
      if (sub(v) !== v) data[f] = sub(v)
    }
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
    const valueFr = sub(row.valueFr)
    const valueIt = sub(row.valueIt)
    if (valueEn !== row.valueEn || valueEs !== row.valueEs || valueFr !== row.valueFr || valueIt !== row.valueIt) {
      await prisma.siteContent.update({
        where: { id: row.id },
        data:  { valueEn: valueEn as string, valueEs: valueEs as string, valueFr: valueFr as string, valueIt: valueIt as string },
      }).catch(() => {})
      changed++
    }
  }

  // ── Home sections ───────────────────────────────────────────────────────
  const sections = await prisma.homeSection.findMany().catch(() => [])
  for (const sec of sections as any[]) {
    const data: any = {}
    for (const field of ['eyebrowEn', 'eyebrowEs', 'eyebrowFr', 'eyebrowIt', 'titleEn', 'titleEs', 'titleFr', 'titleIt', 'bodyEn', 'bodyEs', 'bodyFr', 'bodyIt', 'linkLabelEn', 'linkLabelEs', 'linkLabelFr', 'linkLabelIt']) {
      if (field in sec && sub(sec[field]) !== sec[field]) data[field] = sub(sec[field])
    }
    if (Object.keys(data).length) {
      await prisma.homeSection.update({ where: { id: sec.id }, data }).catch(() => {})
      changed++
    }
  }

  return { changed }
}
