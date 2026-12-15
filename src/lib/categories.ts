import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import type { Locale } from '@/i18n/config'
import { trField } from '@/i18n/fields'

// Full category type with media + translation fields
export type CategoryWithChildren = {
  id: string
  name: string
  slug: string
  description: string | null
  nameEs: string | null
  descriptionEs: string | null
  sortOrder: number
  parentId: string | null
  heroImage1: string | null
  heroImage2: string | null
  heroVideo1: string | null
  heroVideo2: string | null
  menuCard1Type: string | null; menuCard1Src: string | null; menuCard1Poster: string | null; menuCard1Label: string | null; menuCard1LabelEs: string | null; menuCard1Href: string | null
  menuCard2Type: string | null; menuCard2Src: string | null; menuCard2Poster: string | null; menuCard2Label: string | null; menuCard2LabelEs: string | null; menuCard2Href: string | null
  menuCard3Type: string | null; menuCard3Src: string | null; menuCard3Poster: string | null; menuCard3Label: string | null; menuCard3LabelEs: string | null; menuCard3Href: string | null
  menuCard4Type: string | null; menuCard4Src: string | null; menuCard4Poster: string | null; menuCard4Label: string | null; menuCard4LabelEs: string | null; menuCard4Href: string | null
  children: CategoryWithChildren[]
}

// Replace name/description with Spanish versions when lang === 'es' and ES field is present.
// Recurses into children so the whole subtree is localized.
export function localizedCat(cat: CategoryWithChildren, lang?: Locale): CategoryWithChildren {
  if (!lang || lang === 'en') return cat
  return {
    ...cat,
    name:        trField<string>(cat, 'name', lang),
    description: trField<string | null>(cat, 'description', lang),
    children:    cat.children.map(c => localizedCat(c, lang)),
  }
}

// Fetch ALL categories flat, then build tree client-side
export async function getAllCategories(lang?: Locale): Promise<CategoryWithChildren[]> {
  const flat = await safeQuery(() => prisma.category.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  }), [])
  const tree = buildTree(flat, null)
  return lang ? tree.map(c => localizedCat(c, lang)) : tree
}

// Fetch root categories only (parentId = null) with their children
export async function getRootCategories(lang?: Locale): Promise<CategoryWithChildren[]> {
  return getAllCategories(lang)
}

// Fetch a single category by slug with its children and parent, localized
export async function getCategoryBySlug(slug: string, lang?: Locale) {
  const cat = await safeQuery(() => prisma.category.findUnique({
    where: { slug },
    include: {
      parent: true,
      children: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] },
    },
  }), null)
  if (!cat) return cat
  if (!lang || lang === 'en') return cat

  return {
    ...cat,
    name:        trField<string>(cat, 'name', lang),
    description: trField<string | null>(cat, 'description', lang),
    children: cat.children.map((c: any) => ({
      ...c,
      name:        trField<string>(c, 'name', lang),
      description: trField<string | null>(c, 'description', lang),
    })),
  }
}

// Get breadcrumb path for a category (from root to current), localized
export async function getCategoryBreadcrumb(slug: string, lang?: Locale) {
  const cat = await getCategoryBySlug(slug, lang)
  if (!cat) return []
  const crumbs: { name: string; slug: string }[] = []
  crumbs.unshift({ name: cat.name, slug: cat.slug })
  if (cat.parentId) {
    let parentId: string | null = cat.parentId
    while (parentId) {
      const parent: any = await safeQuery(() => prisma.category.findUnique({
        where: { id: parentId! },
        select: { id: true, name: true, nameEs: true, nameFr: true, nameIt: true, slug: true, parentId: true },
      }), null)
      if (!parent) break
      const name = trField<string>(parent, 'name', lang)
      crumbs.unshift({ name, slug: parent.slug })
      parentId = parent.parentId
    }
  }
  return crumbs
}

// Build tree from flat array
function buildTree(flat: any[], parentId: string | null): CategoryWithChildren[] {
  return flat
    .filter(c => c.parentId === parentId)
    .map(c => ({ ...c, children: buildTree(flat, c.id) }))
}

// Get menu cards for a category as array, with Spanish label fallback
export function getMenuCards(cat: any, lang?: Locale) {
  const cards = []
  for (let i = 1; i <= 4; i++) {
    const type    = cat[`menuCard${i}Type`]
    const src     = cat[`menuCard${i}Src`]
    const label   = cat[`menuCard${i}Label`]
    const href    = cat[`menuCard${i}Href`]
    const poster  = cat[`menuCard${i}Poster`]
    if (src && label) {
      const finalLabel = trField<string>(cat, `menuCard${i}Label`, lang)
      cards.push({ type: type ?? 'image', src, poster, label: finalLabel, href: href ?? '#' })
    }
  }
  return cards
}
