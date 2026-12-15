import { trField } from '@/i18n/fields'
import { unstable_cache } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { getAllCategories, type CategoryWithChildren } from '@/lib/categories'
import { HeaderClient, type MenuPick } from './HeaderClient'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'
import { DEFAULT_SITE_NAME } from '@/lib/site-name'

// Productos livianos para armar las imagenes del menu. Se guardan 5 minutos para no consultar la base en cada pagina.
const getMenuProducts = unstable_cache(
  async () => prisma.product.findMany({
    orderBy: { createdAt: 'desc' }, take: 400,
    select: {
      slug: true, name: true, nameEs: true, nameFr: true, nameIt: true, categoryId: true,
      images: { orderBy: { position: 'asc' }, take: 2, select: { url: true, videoUrl: true } },
    },
  }),
  ['osri-menu-products-v2'],
  { revalidate: 300 },
)

const isVideoUrl = (u: string) => /\.(mp4|webm)(\?|$)/i.test(u)
const subtree = (c: CategoryWithChildren): string[] => [c.id, ...c.children.flatMap(subtree)]
const allCats = (cs: CategoryWithChildren[]): CategoryWithChildren[] => cs.flatMap(c => [c, ...allCats(c.children)])

export async function Header({ lang, dict, siteName = DEFAULT_SITE_NAME }: { lang: Locale; dict: Dictionary['nav']; siteName?: string }) {
  const [categories, rows]: [CategoryWithChildren[], any[]] = await Promise.all([
    getAllCategories(lang),
    safeQuery(() => getMenuProducts(), [] as Awaited<ReturnType<typeof getMenuProducts>>),
  ])

  type P = { slug: string; name: string; categoryId: string; image: string | null }
  const products: P[] = (rows as any[]).map(p => ({
    slug: p.slug,
    name: trField<string>(p, 'name', lang),
    categoryId: p.categoryId,
    image: (p.images as any[]).find(i => !i.videoUrl)?.url ?? p.images[0]?.url ?? null,
  })).filter(p => p.image)

  const byCat = new Map<string, P[]>()
  for (const p of products) byCat.set(p.categoryId, [...(byCat.get(p.categoryId) ?? []), p])
  const productsIn = (c: CategoryWithChildren) => subtree(c).flatMap(id => byCat.get(id) ?? [])

  // Imagen de cada categoria: la portada cargada en admin o la foto de uno de sus productos
  const images: Record<string, string> = {}
  for (const c of allCats(categories)) {
    const own = c.heroImage1 && !isVideoUrl(c.heroImage1) ? c.heroImage1
      : c.menuCard1Type !== 'video' && c.menuCard1Src ? c.menuCard1Src : null
    const img = own ?? productsIn(c)[0]?.image ?? null
    if (img) images[c.id] = img
  }

  // "Para ti" de cada categoria principal: sus subcategorias de segundo nivel o, si no hay, sus productos
  const picks: Record<string, MenuPick[]> = {}
  for (const root of categories) {
    const deeper: CategoryWithChildren[] = root.children.flatMap((ch: CategoryWithChildren) => ch.children)
    if (deeper.length >= 4) {
      picks[root.id] = deeper.slice(0, 14).map((c: CategoryWithChildren) => ({ key: c.id, name: c.name, href: `/collections/${c.slug}`, image: images[c.id] ?? null }))
    } else {
      picks[root.id] = productsIn(root).slice(0, 14).map(p => ({ key: p.slug, name: p.name, href: `/product/${p.slug}`, image: p.image }))
    }
  }

  return <HeaderClient categories={categories} images={images} picks={picks} lang={lang} dict={dict} siteName={siteName} />
}
