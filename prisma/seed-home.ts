import { PrismaClient } from '@prisma/client'
const db = new PrismaClient()

interface SectionSeed {
  key: string
  mediaUrl?: string
  posterUrl?: string
  eyebrowEn?: string; eyebrowEs?: string
  titleEn?: string;   titleEs?: string
  bodyEn?: string;    bodyEs?: string
  linkHref?: string
  linkLabelEn?: string; linkLabelEs?: string
}

const SECTIONS: SectionSeed[] = [
  {
    key: 'hero',
    mediaUrl: 'https://diorama.dam-broadcast.com/pm_11872_1348_1348743-tusty8uk1b-ori.webm',
    posterUrl: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=1800&q=90',
    eyebrowEn: 'Spring Summer 2026', eyebrowEs: 'Primavera Verano 2026',
    titleEn: "Women's Collection",  titleEs: 'Coleccion Mujer',
  },
  {
    key: 'gap1',
    bodyEn: 'The Fall 2026 collection features crests, emblems and House motifs. The unexpected converses with tradition and new attitudes emerge.',
    bodyEs: 'La coleccion Otono 2026 presenta escudos, emblemas y motivos de la Maison. Lo inesperado conversa con la tradicion y emergen nuevas actitudes.',
    linkHref: '/collections/women',
    linkLabelEn: 'Discover', linkLabelEs: 'Descubrir',
  },
  {
    key: 'section2',
    mediaUrl: 'https://diorama.dam-broadcast.com/cdn-cgi/image/width=1920,format=auto,quality=80/pm_11872_1420_1420146-s0ska5thvm-whr.jpg',
    eyebrowEn: "Women's Fashion", eyebrowEs: 'Moda Mujer',
    titleEn: 'Ready-To-Wear',    titleEs: 'Pret-a-Porter',
    linkHref: '/collections/women-ready-to-wear',
    linkLabelEn: 'Explore', linkLabelEs: 'Explorar',
  },
  {
    key: 'gap2',
    bodyEn: "Jonathan Anderson reinterprets the {{SITENAME}} archive with empathy and wit. Each silhouette carries the memory of the House.",
    bodyEs: 'Jonathan Anderson reinterpreta el archivo {{SITENAME}} con empatia e ingenio. Cada silueta lleva la memoria de la Maison.',
    linkHref: '/collections/women-ready-to-wear',
    linkLabelEn: 'Explore', linkLabelEs: 'Explorar',
  },
  {
    key: 'section3',
    mediaUrl: 'https://diorama.dam-broadcast.com/cdn-cgi/image/width=1920,format=auto,quality=80/pm_11872_1420_1420173-ivhda8xiku-whr.jpg',
    eyebrowEn: "Women's Bags", eyebrowEs: 'Bolsos Mujer',
    titleEn: 'The Book Cover', titleEs: 'The Book Cover',
    linkHref: '/collections/dior-book-tote',
    linkLabelEn: 'Discover', linkLabelEs: 'Descubrir',
  },
  {
    key: 'gap3',
    bodyEn: 'A tribute to the literary world. The {{SITENAME}} Book Tote reimagined as iconic book covers - a celebration of culture and creativity.',
    bodyEs: 'Un homenaje al mundo literario. El {{SITENAME}} Book Tote reimaginado como tapas de libros iconicas, una celebracion de la cultura y la creatividad.',
    linkHref: '/collections/dior-book-tote',
    linkLabelEn: 'Discover the Collection', linkLabelEs: 'Descubrir la Coleccion',
  },
  {
    key: 'section4',
    mediaUrl: 'https://diorama.dam-broadcast.com/cdn-cgi/image/width=1920,format=auto,quality=80/pm_11872_1287_1287024-tbftq8ahe2-whr.jpg',
    eyebrowEn: 'Iconic Bag', eyebrowEs: 'Bolso Iconico',
    titleEn: 'Lady {{SITENAME}}',   titleEs: 'Lady {{SITENAME}}',
    linkHref: '/collections/lady-dior',
    linkLabelEn: 'Discover', linkLabelEs: 'Descubrir',
  },
  {
    key: 'gap4',
    bodyEn: 'The Lady {{SITENAME}} - born in 1995, named in honour of Princess Diana. An icon reinterpreted each season with the codes of the House.',
    bodyEs: 'El Lady {{SITENAME}}, nacido en 1995, nombrado en honor a la Princesa Diana. Un icono reinterpretado cada temporada con los codigos de la Maison.',
    linkHref: '/collections/lady-dior',
    linkLabelEn: 'Discover', linkLabelEs: 'Descubrir',
  },
  {
    key: 'section5',
    mediaUrl: 'https://diorama.dam-broadcast.com/pm_11872_1349_1349598-yed10om58q-ori.webm',
    posterUrl: 'https://images.unsplash.com/photo-1490114538077-0a7f8cb49891?w=1800&q=90',
    eyebrowEn: "Men's Fashion", eyebrowEs: 'Moda Hombre',
    titleEn: 'Summer 2026',     titleEs: 'Verano 2026',
    linkHref: '/collections/men',
    linkLabelEn: 'Explore', linkLabelEs: 'Explorar',
  },
  {
    key: 'gap5',
    bodyEn: 'Kim Jones continues to explore the house codes of Christian {{SITENAME}} through a contemporary lens. Fluid tailoring meets graphic precision.',
    bodyEs: 'Kim Jones continua explorando los codigos de la Maison Christian {{SITENAME}} con una mirada contemporanea. La sastreria fluida se encuentra con la precision grafica.',
    linkHref: '/collections/men',
    linkLabelEn: 'Explore', linkLabelEs: 'Explorar',
  },
  {
    key: 'section6',
    mediaUrl: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=1800&q=90',
    eyebrowEn: 'Fine Jewelry', eyebrowEs: 'Alta Joyeria',
    titleEn: 'Rose des Vents', titleEs: 'Rose des Vents',
    linkHref: '/collections/rose-des-vents',
    linkLabelEn: 'Discover', linkLabelEs: 'Descubrir',
  },
  {
    key: 'gap6',
    bodyEn: 'Victoire de Castellane transforms precious stones into poetry. The Rose des Vents - a compass rose in yellow gold and diamonds.',
    bodyEs: 'Victoire de Castellane transforma piedras preciosas en poesia. La Rose des Vents, una rosa de los vientos en oro amarillo y diamantes.',
    linkHref: '/collections/fine-jewelry',
    linkLabelEn: 'Discover', linkLabelEs: 'Descubrir',
  },
  {
    key: 'quote',
    bodyEn: 'I wanted my dresses to be constructed, moulded upon the curves of the feminine body.',
    bodyEs: 'Queria que mis vestidos fueran construidos, moldeados sobre las curvas del cuerpo femenino.',
    titleEn: 'Christian {{SITENAME}}, 1947', titleEs: 'Christian {{SITENAME}}, 1947',
  },
  {
    key: 'sectionClose',
    mediaUrl: 'https://diorama.dam-broadcast.com/pm_11872_1432_1432185-rgj0rsugxy-ori.webm',
    posterUrl: 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?w=1800&q=90',
    eyebrowEn: 'The House of {{SITENAME}}', eyebrowEs: 'La Maison {{SITENAME}}',
    titleEn: 'Fall Winter 2026',    titleEs: 'Otono Invierno 2026',
    linkHref: '/collections/women',
    linkLabelEn: 'Explore Now', linkLabelEs: 'Explorar Ahora',
  },
]

async function main() {
  let upserted = 0
  for (const s of SECTIONS) {
    await db.homeSection.upsert({
      where:  { key: s.key },
      update: {
        mediaUrl: s.mediaUrl ?? null, posterUrl: s.posterUrl ?? null,
        eyebrowEn: s.eyebrowEn ?? null, eyebrowEs: s.eyebrowEs ?? null,
        titleEn: s.titleEn ?? null, titleEs: s.titleEs ?? null,
        bodyEn: s.bodyEn ?? null, bodyEs: s.bodyEs ?? null,
        linkHref: s.linkHref ?? null,
        linkLabelEn: s.linkLabelEn ?? null, linkLabelEs: s.linkLabelEs ?? null,
      },
      create: {
        key: s.key,
        mediaUrl: s.mediaUrl ?? null, posterUrl: s.posterUrl ?? null,
        eyebrowEn: s.eyebrowEn ?? null, eyebrowEs: s.eyebrowEs ?? null,
        titleEn: s.titleEn ?? null, titleEs: s.titleEs ?? null,
        bodyEn: s.bodyEn ?? null, bodyEs: s.bodyEs ?? null,
        linkHref: s.linkHref ?? null,
        linkLabelEn: s.linkLabelEn ?? null, linkLabelEs: s.linkLabelEs ?? null,
      },
    })
    process.stdout.write('.')
    upserted++
  }
  console.log(`\nHomeSection rows upserted: ${upserted}`)
}

main().catch(e => { console.error(e); process.exit(1) }).finally(() => db.$disconnect())
