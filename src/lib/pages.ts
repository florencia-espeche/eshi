import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import type { Locale } from '@/i18n/config'
import { getSiteName } from '@/lib/site-name'
import { resolveBrand } from '@/lib/resolve-brand'
import { DEFAULT_PAGES } from '@/lib/default-pages'

export interface PageContent {
  title:   string
  content: string
}

// Fetch a static page (about, contact, shipping, privacy, size-guide, ...)
// localized for `lang`, with EN fallback if no ES translation exists.
export async function getPage(slug: string, lang: Locale): Promise<PageContent | null> {
  const [page, siteName] = await Promise.all([
    safeQuery(() => prisma.page.findUnique({ where: { slug } }), null),
    getSiteName(),
  ])

  // Fall back to built-in copy so a footer link never lands on a 404 before
  // the admin has written the page. Anything saved in Admin → Páginas wins.
  const source = page ?? DEFAULT_PAGES[slug]
  if (!source) return null

  const title   = (lang === 'es' && source.titleEs)   ? source.titleEs   : source.title
  const content = (lang === 'es' && source.contentEs) ? source.contentEs : source.content

  return {
    title:   resolveBrand(title, siteName),
    content: resolveBrand(content, siteName),
  }
}

// Split page content into paragraphs (stored with blank-line separators)
export function pageParagraphs(content: string): string[] {
  return content.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
}
