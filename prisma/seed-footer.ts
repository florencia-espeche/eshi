import { PrismaClient } from '@prisma/client'
const db = new PrismaClient()

interface LinkSeed { labelEn: string; labelEs: string; href: string }
interface ColumnSeed { titleEn: string; titleEs: string; links: LinkSeed[] }

const COLUMNS: ColumnSeed[] = [
  {
    titleEn: 'Fashion', titleEs: 'Moda',
    links: [
      { labelEn: "Women's Fashion", labelEs: 'Moda Mujer',      href: '/collections/women' },
      { labelEn: "Men's Fashion",   labelEs: 'Moda Hombre',     href: '/collections/men'   },
      { labelEn: 'Baby & Kids',     labelEs: 'Ninos y Bebes',   href: '/collections/kids'  },
      { labelEn: 'Maison {{SITENAME}}',     labelEs: 'Maison {{SITENAME}}',     href: '/collections/home'  },
    ],
  },
  {
    titleEn: 'Client Services', titleEs: 'Atencion al Cliente',
    links: [
      { labelEn: 'Contact Us',          labelEs: 'Contacto',                    href: '/contact'        },
      { labelEn: 'Store Locator',       labelEs: 'Localizador de Tiendas',      href: '/stores'         },
      { labelEn: 'Shipping & Returns',  labelEs: 'Envios y Devoluciones',       href: '/shipping'       },
      { labelEn: 'Order Tracking',      labelEs: 'Seguimiento de Pedido',       href: '/account/orders' },
      { labelEn: 'Size Guide',          labelEs: 'Guia de Talles',              href: '/size-guide'     },
    ],
  },
  {
    titleEn: 'The House of {{SITENAME}}', titleEs: 'La Maison {{SITENAME}}',
    links: [
      { labelEn: 'About {{SITENAME}}',      labelEs: 'Sobre {{SITENAME}}',          href: '/about'          },
      { labelEn: '{{SITENAME}} Heritage',   labelEs: 'Historia de {{SITENAME}}',    href: '/heritage'       },
      { labelEn: 'Sustainability',  labelEs: 'Sustentabilidad',     href: '/sustainability' },
      { labelEn: 'Careers',         labelEs: 'Empleo',              href: '/careers'        },
    ],
  },
  {
    titleEn: 'Legal', titleEs: 'Legal',
    links: [
      { labelEn: 'Privacy Policy',      labelEs: 'Politica de Privacidad',     href: '/privacy'       },
      { labelEn: 'Terms & Conditions',  labelEs: 'Terminos y Condiciones',     href: '/terms'         },
      { labelEn: 'Cookie Policy',       labelEs: 'Politica de Cookies',        href: '/cookies'       },
      { labelEn: 'Accessibility',       labelEs: 'Accesibilidad',              href: '/accessibility' },
    ],
  },
]

async function seedColumns() {
  const existing = await db.footerColumn.count()
  if (existing > 0) {
    console.log(`FooterColumn already has ${existing} rows, skipping seed (delete them first to reseed).`)
    return
  }

  for (let ci = 0; ci < COLUMNS.length; ci++) {
    const col = COLUMNS[ci]
    const created = await db.footerColumn.create({
      data: { titleEn: col.titleEn, titleEs: col.titleEs, sortOrder: ci },
    })
    for (let li = 0; li < col.links.length; li++) {
      const link = col.links[li]
      await db.footerLink.create({
        data: { columnId: created.id, labelEn: link.labelEn, labelEs: link.labelEs, href: link.href, sortOrder: li },
      })
    }
    process.stdout.write('.')
  }
  console.log(`\nFooterColumn + FooterLink seeded: ${COLUMNS.length} columns`)
}

async function seedSettings() {
  await db.siteSettings.upsert({
    where:  { id: 'singleton' },
    update: {},
    create: {
      id: 'singleton',
      instagramUrl: null,
      facebookUrl:  null,
      pinterestUrl: null,
      youtubeUrl:   null,
      tiktokUrl:    null,
      footerCountryEn: 'United Kingdom - English',
      footerCountryEs: 'Argentina - Espanol',
      supportEmail: 'client.care@example.com',
      supportPhone: '+54 (11) 5555-0100',
      announcementEnabled: true,
    },
  })
  console.log('SiteSettings singleton ensured.')
}

async function main() {
  await seedColumns()
  await seedSettings()
}

main().catch(e => { console.error(e); process.exit(1) }).finally(() => db.$disconnect())
