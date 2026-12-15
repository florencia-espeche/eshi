import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

/**
 * Converts a literal brand word already stored in the database into the
 * {{SITENAME}} placeholder, so the text follows any future rename made in
 * Admin → Settings instead of staying frozen.
 *
 * Usage:
 *   npx tsx scripts/brand-to-placeholder.ts            # uses the configured site name
 *   npx tsx scripts/brand-to-placeholder.ts Dior       # converts a specific word
 *
 * Safe to run more than once — text already holding the placeholder is skipped.
 */

const PLACEHOLDER = '{{SITENAME}}'

function convert(text: string | null, word: string): string | null {
  if (!text) return text
  // Word boundaries keep compound product names (e.g. "Dioriviera") intact
  const re = new RegExp(`\\b${word}\\b`, 'g')
  return text.replace(re, PLACEHOLDER)
}

async function main() {
  const argWord = process.argv[2]

  const settings = await prisma.siteSettings.findUnique({
    where: { id: 'singleton' }, select: { siteName: true },
  })
  const word = argWord ?? settings?.siteName ?? ''

  if (!word) {
    console.error('No brand word given and no siteName configured. Pass one: npx tsx scripts/brand-to-placeholder.ts Dior')
    process.exit(1)
  }
  if (word === PLACEHOLDER) {
    console.error('Refusing to convert the placeholder into itself.')
    process.exit(1)
  }

  console.log(`Converting the word "${word}" → ${PLACEHOLDER}\n`)
  let changed = 0

  // ── Footer columns and links ────────────────────────────────────────────
  const columns = await prisma.footerColumn.findMany({ include: { links: true } })
  for (const col of columns) {
    const titleEn = convert(col.titleEn, word)
    const titleEs = convert(col.titleEs, word)
    if (titleEn !== col.titleEn || titleEs !== col.titleEs) {
      await prisma.footerColumn.update({
        where: { id: col.id },
        data:  { titleEn: titleEn ?? col.titleEn, titleEs },
      })
      console.log(`  footer column: ${col.titleEn} → ${titleEn}`)
      changed++
    }
    for (const link of col.links) {
      const labelEn = convert(link.labelEn, word)
      const labelEs = convert(link.labelEs, word)
      if (labelEn !== link.labelEn || labelEs !== link.labelEs) {
        await prisma.footerLink.update({
          where: { id: link.id },
          data:  { labelEn: labelEn ?? link.labelEn, labelEs },
        })
        console.log(`  footer link:   ${link.labelEn} → ${labelEn}`)
        changed++
      }
    }
  }

  // ── Static pages ────────────────────────────────────────────────────────
  const pages = await prisma.page.findMany()
  for (const page of pages) {
    const data: any = {}
    const title     = convert(page.title, word)
    const titleEs   = convert(page.titleEs, word)
    const content   = convert(page.content, word)
    const contentEs = convert(page.contentEs, word)
    if (title !== page.title)         data.title = title
    if (titleEs !== page.titleEs)     data.titleEs = titleEs
    if (content !== page.content)     data.content = content
    if (contentEs !== page.contentEs) data.contentEs = contentEs
    if (Object.keys(data).length > 0) {
      await prisma.page.update({ where: { id: page.id }, data })
      console.log(`  page: ${page.slug}`)
      changed++
    }
  }

  // ── Category names (mega-menu labels) ───────────────────────────────────
  const categories = await prisma.category.findMany()
  for (const cat of categories) {
    const data: any = {}
    const name   = convert(cat.name, word)
    const nameEs = convert((cat as any).nameEs, word)
    if (name !== cat.name)          data.name = name
    if (nameEs !== (cat as any).nameEs) data.nameEs = nameEs
    if (Object.keys(data).length > 0) {
      await prisma.category.update({ where: { id: cat.id }, data })
      console.log(`  category: ${cat.name} → ${name}`)
      changed++
    }
  }

  // ── Editable site copy ──────────────────────────────────────────────────
  const contentRows = await prisma.siteContent.findMany().catch(() => [])
  for (const row of contentRows as any[]) {
    const valueEn = convert(row.valueEn, word)
    const valueEs = convert(row.valueEs, word)
    if (valueEn !== row.valueEn || valueEs !== row.valueEs) {
      await prisma.siteContent.update({
        where: { id: row.id },
        data:  { valueEn: valueEn ?? row.valueEn, valueEs: valueEs ?? row.valueEs },
      })
      console.log(`  site content: ${row.key}`)
      changed++
    }
  }

  console.log(`\nDone — ${changed} record${changed === 1 ? '' : 's'} updated.`)
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
