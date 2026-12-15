import { PrismaClient } from '@prisma/client'
const db = new PrismaClient()

// 3 image sets per color - each set has 3 images
const COLOR_IMAGES: Record<string, string[]> = {
  Black: [
    'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80',
    'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80',
    'https://images.unsplash.com/photo-1591410928122-97e5a07f1fe8?w=800&q=80',
  ],
  Beige: [
    'https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=800&q=80',
    'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800&q=80',
    'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?w=800&q=80',
  ],
  White: [
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
    'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&q=80',
    'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=800&q=80',
  ],
  Navy: [
    'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80',
    'https://images.unsplash.com/photo-1490114538077-0a7f8cb49891?w=800&q=80',
    'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=800&q=80',
  ],
  Camel: [
    'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=800&q=80',
    'https://images.unsplash.com/photo-1627123424574-724758594e93?w=800&q=80',
    'https://images.unsplash.com/photo-1555252333-9f8e92e65df9?w=800&q=80',
  ],
  Red: [
    'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&q=80',
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
    'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800&q=80',
  ],
}

// Colors per category type - always exactly 3
const SHOE_COLORS = ['Black', 'Beige', 'White']
const RTW_COLORS  = ['Black', 'Beige', 'Navy']
const OTHER_COLORS = ['Black', 'Beige', 'Camel']

const SHOE_SIZES = ['35','36','37','38','39','40','41','42','43','44','45']
const RTW_SIZES  = ['XXS','XS','S','M','L','XL','XXL']

const SHOE_SLUGS = [
  'women-shoes','women-pumps','women-sandals','women-loafers',
  'women-ballerinas','women-sneakers','women-boots',
  'men-shoes','men-sneakers','men-sandals','men-loafers',
  'men-lace-up','men-boots',
]
const RTW_SLUGS = [
  'women-ready-to-wear','women-shirts','women-tops','women-sweaters',
  'women-jackets','women-dresses','women-skirts','women-denim',
  'women-trousers','women-coats','women-swimsuits',
  'men-ready-to-wear','men-tshirts','men-shirts','men-knitwear',
  'men-trousers','men-denim','men-outerwear','men-jackets','men-leather',
  'kids-baby-girls','kids-baby-boys','kids-girls','kids-boys',
]

function isShoe(slug: string) { return SHOE_SLUGS.some(s => slug === s || slug.startsWith(s)) }
function isRtw(slug: string)  { return RTW_SLUGS.some(s => slug === s || slug.startsWith(s)) }

function getColors(slug: string) {
  if (isShoe(slug)) return SHOE_COLORS
  if (isRtw(slug))  return RTW_COLORS
  return OTHER_COLORS
}

function getSizes(slug: string) {
  if (isShoe(slug)) return SHOE_SIZES
  if (isRtw(slug))  return RTW_SIZES
  return ['ONE SIZE']
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function randPrice() {
  return Math.round((200 + Math.random() * 3800) / 10) * 10
}

async function main() {
  const categories = await db.category.findMany({ orderBy: { sortOrder: 'asc' } })
  console.log(`Categories: ${categories.length}`)

  // Clean previous test products
  const deleted = await db.product.deleteMany({ where: { slug: { startsWith: 'test-' } } })
  console.log(`Deleted ${deleted.count} old test products`)

  let created = 0

  for (const cat of categories) {
    const slug   = `test-${slugify(cat.name)}-${cat.id.slice(-6)}`
    const colors = getColors(cat.slug)
    const sizes  = getSizes(cat.slug)

    const gender =
      cat.slug.startsWith('men')  ? 'MEN' :
      cat.slug.startsWith('kids') ? 'KIDS' :
      cat.slug.startsWith('home') ? 'UNISEX' : 'WOMEN'

    // Build images: 3 per color, tagged with color field
    const images = colors.flatMap((color, ci) =>
      (COLOR_IMAGES[color] ?? COLOR_IMAGES['Black']).map((url, pi) => ({
        url,
        alt:      `${cat.name} - ${color}`,
        color,
        position: ci * 3 + pi,   // 0-2 = Black, 3-5 = Beige, 6-8 = White/third
      }))
    )

    // Build variants: each size × each color
    const variants = sizes.flatMap((size, si) =>
      colors.map((color, ci) => ({
        sku:   `SKU-${cat.id.slice(-6)}-${size.replace(/\s/g,'')}-${color.slice(0,3).toUpperCase()}`,
        size,
        color,
        stock: 5 + si + ci,
        price: null as number | null,
      }))
    )

    await db.product.create({
      data: {
        name:        `${cat.name}`,
        slug,
        nameEs:        (cat as any).nameEs ? `${(cat as any).nameEs}` : null,
        description: `A refined piece from the ${cat.name} collection, crafted with precision and elegance.`,
        descriptionEs: (cat as any).nameEs
          ? `Una pieza refinada de la coleccion ${(cat as any).nameEs}, elaborada con precision y elegancia.`
          : null,
        price:       randPrice(),
        categoryId:  cat.id,
        gender:      gender as any,
        featured:    false,
        isNew:       true,
        images:   { create: images },
        variants: { create: variants },
      },
    })

    process.stdout.write('.')
    created++
  }

  console.log(`\nCreated: ${created} products`)
  console.log(`Total in DB: ${await db.product.count()}`)
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
