import { PrismaClient } from '@prisma/client'
const db = new PrismaClient()

// Spanish translations for every category (name + description)
const CAT_ES: Record<string, { nameEs: string; descriptionEs: string }> = {
  'gifts':                    { nameEs: 'Regalos',              descriptionEs: 'Regalos especiales para cada ocasion, desde pequenos lujos hasta piezas iconicas de la Maison.' },
  'gifts-for-her':            { nameEs: 'Regalos para Ella',    descriptionEs: 'Seleccion curada de regalos para ella.' },
  'little-luxuries-her':      { nameEs: 'Pequenos Lujos para Ella', descriptionEs: 'Regalos de lujo accesibles para ella.' },
  'gifts-for-him':            { nameEs: 'Regalos para El',      descriptionEs: 'Seleccion curada de regalos para el.' },
  'little-luxuries-him':      { nameEs: 'Pequenos Lujos para El', descriptionEs: 'Regalos de lujo accesibles para el.' },
  'gifts-for-kids':           { nameEs: 'Regalos para Ninos',   descriptionEs: 'Regalos para los mas pequenos.' },
  'gifts-for-newborns':       { nameEs: 'Regalos para Recien Nacidos', descriptionEs: 'Regalos preciosos para los recien llegados.' },
  'gifts-for-the-home':       { nameEs: 'Regalos para el Hogar', descriptionEs: 'Regalos refinados para el hogar.' },

  'new':                      { nameEs: 'Novedades',            descriptionEs: 'Las ultimas novedades de la Maison {{SITENAME}}.' },
  'new-for-her':              { nameEs: 'Novedades para Ella',  descriptionEs: 'Nuevas llegadas para mujer.' },
  'new-for-him':              { nameEs: 'Novedades para El',    descriptionEs: 'Nuevas llegadas para hombre.' },
  'new-for-kids':             { nameEs: 'Novedades para Ninos', descriptionEs: 'Nuevas llegadas para ninos.' },
  'new-for-home':             { nameEs: 'Novedades para el Hogar', descriptionEs: 'Nuevas llegadas para el hogar.' },

  'women':                    { nameEs: 'Moda Mujer',           descriptionEs: 'Descubre la moda mujer {{SITENAME}}: prendas, bolsos, zapatos, accesorios y joyeria.' },
  'women-ready-to-wear':      { nameEs: 'Prendas Mujer',        descriptionEs: 'Prendas {{SITENAME}} mujer - siluetas sastre, cortes iconicos.' },
  'women-shirts':             { nameEs: 'Camisas',              descriptionEs: 'Camisas y blusas para mujer.' },
  'women-tops':               { nameEs: 'Tops y Remeras',       descriptionEs: 'Tops y remeras para mujer.' },
  'women-sweaters':           { nameEs: 'Sweaters y Cardigans', descriptionEs: 'Tejidos para mujer.' },
  'women-jackets':            { nameEs: 'Camperas',             descriptionEs: 'Camperas y chaquetas para mujer.' },
  'women-dresses':            { nameEs: 'Vestidos',             descriptionEs: 'Vestidos para mujer.' },
  'women-skirts':             { nameEs: 'Faldas',               descriptionEs: 'Faldas para mujer.' },
  'women-denim':              { nameEs: 'Denim',                descriptionEs: 'Denim para mujer.' },
  'women-trousers':           { nameEs: 'Pantalones y Shorts',  descriptionEs: 'Pantalones y shorts para mujer.' },
  'women-coats':              { nameEs: 'Abrigos',              descriptionEs: 'Abrigos para mujer.' },
  'women-swimsuits':          { nameEs: 'Trajes de Bano',       descriptionEs: 'Ropa de bano para mujer.' },

  'women-bags':               { nameEs: 'Bolsos Mujer',         descriptionEs: 'Bolsos {{SITENAME}} mujer - Lady {{SITENAME}}, Saddle, Book Tote y mas.' },
  'women-handbags':           { nameEs: 'Carteras de Mano',     descriptionEs: 'Carteras de mano para mujer.' },
  'women-crossbody':          { nameEs: 'Bandoleras',           descriptionEs: 'Bandoleras y bolsos de hombro.' },
  'women-totes':              { nameEs: 'Bolsos Tote',          descriptionEs: 'Bolsos tote.' },
  'women-bucket-bags':        { nameEs: 'Bolsos Bucket',        descriptionEs: 'Bolsos bucket.' },
  'women-pouches':            { nameEs: 'Carteras de Mano Chicas', descriptionEs: 'Carteras chicas para mujer.' },
  'women-mini-bags':          { nameEs: 'Mini Bolsos',          descriptionEs: 'Mini bolsos.' },
  'women-bag-accessories':    { nameEs: 'Accesorios para Bolso', descriptionEs: 'Dijes y llaveros para bolso.' },
  'lady-dior':                { nameEs: 'Lady {{SITENAME}}',            descriptionEs: 'El iconico bolso Lady {{SITENAME}}.' },
  'saddle-bag':               { nameEs: 'Saddle',               descriptionEs: 'El iconico bolso Saddle.' },
  'dior-book-tote':           { nameEs: '{{SITENAME}} Book Tote',       descriptionEs: 'El {{SITENAME}} Book Tote.' },
  'dior-caro':                { nameEs: '{{SITENAME}} Caro',            descriptionEs: 'El bolso {{SITENAME}} Caro.' },
  'dior-bobby':               { nameEs: '{{SITENAME}} Bobby',           descriptionEs: 'El bolso {{SITENAME}} Bobby.' },
  'dior-toujours':            { nameEs: '{{SITENAME}} Toujours',        descriptionEs: 'El tote {{SITENAME}} Toujours.' },
  'dior-cigale':              { nameEs: '{{SITENAME}} Cigale',          descriptionEs: 'El bolso {{SITENAME}} Cigale.' },
  'montaigne-30':             { nameEs: '30 Montaigne',         descriptionEs: 'El bolso 30 Montaigne.' },
  'lady-d-joy':               { nameEs: 'Lady D-Joy',           descriptionEs: 'El bolso Lady D-Joy.' },
  'diorly':                   { nameEs: 'Diorly',               descriptionEs: 'El bolso bucket Diorly.' },
  'dior-d-journey':           { nameEs: 'D-Journey',            descriptionEs: 'El bolso {{SITENAME}} D-Journey.' },

  'women-small-leather-goods':{ nameEs: 'Marroquineria Mujer',  descriptionEs: 'Pequena marroquineria {{SITENAME}} mujer.' },
  'women-card-holders':       { nameEs: 'Tarjeteros',           descriptionEs: 'Tarjeteros para mujer.' },
  'women-wallets':            { nameEs: 'Billeteras',           descriptionEs: 'Billeteras para mujer.' },
  'women-slg-pouches':        { nameEs: 'Carteritas',           descriptionEs: 'Carteritas pequenas para mujer.' },
  'women-slg-tech':           { nameEs: 'Accesorios Tech',      descriptionEs: 'Accesorios tecnologicos para mujer.' },

  'women-accessories':        { nameEs: 'Accesorios Mujer',     descriptionEs: 'Accesorios {{SITENAME}} mujer.' },
  'women-sunglasses':         { nameEs: 'Anteojos de Sol',      descriptionEs: 'Anteojos de sol para mujer.' },
  'women-scarves':            { nameEs: 'Panuelos de Seda',     descriptionEs: 'Panuelos de seda {{SITENAME}}.' },
  'women-shawls':             { nameEs: 'Panuelos y Chales',    descriptionEs: 'Panuelos y chales para mujer.' },
  'women-hats':               { nameEs: 'Sombreros',            descriptionEs: 'Sombreros para mujer.' },
  'women-hair-accessories':   { nameEs: 'Accesorios de Pelo',   descriptionEs: 'Accesorios de pelo para mujer.' },
  'women-belts':              { nameEs: 'Cinturones Mujer',     descriptionEs: 'Cinturones para mujer.' },
  'women-key-rings':          { nameEs: 'Llaveros y Dijes',     descriptionEs: 'Llaveros y dijes para bolso.' },

  'women-jewellery':          { nameEs: 'Joyeria de Moda',      descriptionEs: 'Joyeria de moda {{SITENAME}}.' },
  'women-earrings':           { nameEs: 'Aros',                 descriptionEs: 'Aros de moda.' },
  'women-necklaces':          { nameEs: 'Collares',             descriptionEs: 'Collares de moda.' },
  'women-brooches':           { nameEs: 'Broches',              descriptionEs: 'Broches de moda.' },
  'women-bracelets':          { nameEs: 'Pulseras Mujer',       descriptionEs: 'Pulseras de moda.' },
  'women-rings':              { nameEs: 'Anillos Mujer',        descriptionEs: 'Anillos de moda.' },
  'dior-tribales':            { nameEs: '{{SITENAME}} Tribales',        descriptionEs: 'Los iconicos aros Tribales.' },

  'women-shoes':              { nameEs: 'Calzado Mujer',        descriptionEs: 'Calzado {{SITENAME}} mujer.' },
  'women-pumps':              { nameEs: 'Stilettos',            descriptionEs: 'Zapatos de taco para mujer.' },
  'women-sandals':            { nameEs: 'Sandalias',            descriptionEs: 'Sandalias, mules y alpargatas.' },
  'women-loafers':            { nameEs: 'Mocasines',            descriptionEs: 'Mocasines y zapatos chatos.' },
  'women-ballerinas':         { nameEs: 'Chatitas',             descriptionEs: 'Chatitas tipo ballerina para mujer.' },
  'women-sneakers':           { nameEs: 'Zapatillas Mujer',     descriptionEs: 'Zapatillas para mujer.' },
  'women-boots':              { nameEs: 'Botas Mujer',          descriptionEs: 'Botas para mujer.' },

  'men':                      { nameEs: 'Moda Hombre',          descriptionEs: 'Descubri {{SITENAME}} Men - prendas, bolsos, calzado y accesorios.' },
  'men-ready-to-wear':        { nameEs: 'Prendas Hombre',       descriptionEs: 'Prendas {{SITENAME}} hombre.' },
  'men-tshirts':              { nameEs: 'Remeras y Polos',      descriptionEs: 'Remeras y polos para hombre.' },
  'men-shirts':               { nameEs: 'Camisas Hombre',       descriptionEs: 'Camisas para hombre.' },
  'men-knitwear':             { nameEs: 'Tejidos Hombre',       descriptionEs: 'Tejidos y sweaters para hombre.' },
  'men-trousers':             { nameEs: 'Pantalones Hombre',    descriptionEs: 'Pantalones y shorts para hombre.' },
  'men-denim':                { nameEs: 'Denim Hombre',         descriptionEs: 'Denim para hombre.' },
  'men-outerwear':            { nameEs: 'Abrigos Hombre',       descriptionEs: 'Abrigos para hombre.' },
  'men-jackets':              { nameEs: 'Camperas Hombre',      descriptionEs: 'Camperas para hombre.' },
  'men-leather':              { nameEs: 'Cuero Hombre',         descriptionEs: 'Piezas de cuero para hombre.' },

  'men-bags':                 { nameEs: 'Bolsos Hombre',        descriptionEs: 'Bolsos {{SITENAME}} hombre.' },
  'men-crossbody':            { nameEs: 'Bandoleras Hombre',    descriptionEs: 'Bandoleras y bolsos de hombro hombre.' },
  'men-backpacks':            { nameEs: 'Mochilas',             descriptionEs: 'Mochilas para hombre.' },
  'men-small-bags':           { nameEs: 'Bolsos Chicos',        descriptionEs: 'Bolsos chicos para hombre.' },
  'men-totes':                { nameEs: 'Totes Hombre',         descriptionEs: 'Bolsos tote para hombre.' },
  'men-travel-bags':          { nameEs: 'Bolsos de Viaje',      descriptionEs: 'Bolsos de viaje y accesorios.' },
  'men-briefcases':           { nameEs: 'Portafolios',          descriptionEs: 'Portafolios para hombre.' },

  'men-small-leather-goods':  { nameEs: 'Marroquineria Hombre', descriptionEs: 'Pequena marroquineria {{SITENAME}} hombre.' },
  'men-card-holders':         { nameEs: 'Tarjeteros Hombre',    descriptionEs: 'Tarjeteros para hombre.' },
  'men-compact-wallets':      { nameEs: 'Billeteras Chicas',    descriptionEs: 'Billeteras chicas para hombre.' },
  'men-long-wallets':         { nameEs: 'Billeteras Largas',    descriptionEs: 'Billeteras largas para hombre.' },
  'men-slg-pouches':          { nameEs: 'Carteritas Hombre',    descriptionEs: 'Carteritas para hombre.' },
  'men-key-rings':            { nameEs: 'Llaveros Hombre',      descriptionEs: 'Llaveros y dijes para hombre.' },
  'men-slg-tech':             { nameEs: 'Accesorios Tech Hombre', descriptionEs: 'Accesorios tecnologicos para hombre.' },

  'men-accessories':          { nameEs: 'Accesorios Hombre',    descriptionEs: 'Accesorios {{SITENAME}} hombre.' },
  'men-jewelry-cufflinks':    { nameEs: 'Joyeria y Gemelos',    descriptionEs: 'Joyeria y gemelos para hombre.' },
  'men-silver-jewelry':       { nameEs: 'Joyeria de Plata',     descriptionEs: 'Joyeria de plata para hombre.' },
  'men-belts':                { nameEs: 'Cinturones Hombre',    descriptionEs: 'Cinturones para hombre.' },
  'men-sunglasses':           { nameEs: 'Anteojos Hombre',      descriptionEs: 'Anteojos de sol para hombre.' },
  'men-ties':                 { nameEs: 'Corbatas y Panuelos',  descriptionEs: 'Corbatas y panuelos de bolsillo.' },
  'men-scarves':              { nameEs: 'Bufandas Hombre',      descriptionEs: 'Bufandas para hombre.' },
  'men-hats':                 { nameEs: 'Sombreros Hombre',     descriptionEs: 'Sombreros para hombre.' },
  'men-socks':                { nameEs: 'Medias',               descriptionEs: 'Medias para hombre.' },

  'men-shoes':                { nameEs: 'Calzado Hombre',       descriptionEs: 'Calzado {{SITENAME}} hombre.' },
  'men-sneakers':             { nameEs: 'Zapatillas Hombre',    descriptionEs: 'Zapatillas para hombre.' },
  'men-sandals':               { nameEs: 'Sandalias Hombre',    descriptionEs: 'Sandalias para hombre.' },
  'men-loafers':              { nameEs: 'Mocasines Hombre',     descriptionEs: 'Mocasines para hombre.' },
  'men-lace-up':              { nameEs: 'Zapatos con Cordones', descriptionEs: 'Zapatos con cordones para hombre.' },
  'men-boots':                { nameEs: 'Botas Hombre',         descriptionEs: 'Botas para hombre.' },

  'bags':                     { nameEs: 'Bolsos',               descriptionEs: 'Bolsos {{SITENAME}} - todas las lineas iconicas para mujer y hombre.' },

  'jewelry':                  { nameEs: 'Joyeria y Relojeria',  descriptionEs: 'Joyeria fina, joyeria de moda y relojes {{SITENAME}}.' },
  'fine-jewelry':             { nameEs: 'Joyeria',              descriptionEs: 'Joyeria fina {{SITENAME}} - elaborada en oro y piedras preciosas.' },
  'jewelry-earrings':         { nameEs: 'Aros de Joyeria',      descriptionEs: 'Aros de joyeria fina.' },
  'jewelry-necklaces':        { nameEs: 'Collares de Joyeria',  descriptionEs: 'Collares de joyeria fina.' },
  'jewelry-bracelets':        { nameEs: 'Pulseras de Joyeria',  descriptionEs: 'Pulseras de joyeria fina.' },
  'jewelry-rings':            { nameEs: 'Anillos de Joyeria',   descriptionEs: 'Anillos de joyeria fina.' },
  'rose-des-vents':           { nameEs: 'Rose des Vents',       descriptionEs: 'La coleccion Rose des Vents.' },
  'gem-dior':                 { nameEs: 'GEM DIOR',             descriptionEs: 'GEM DIOR - precioso y ludico.' },
  'my-dior':                  { nameEs: 'My {{SITENAME}}',              descriptionEs: 'My {{SITENAME}} - joyeria personalizada.' },
  'high-jewelry':             { nameEs: 'Alta Joyeria',         descriptionEs: 'Alta Joyeria {{SITENAME}} - creaciones excepcionales.' },

  'timepieces':               { nameEs: 'Relojes',              descriptionEs: 'Relojes {{SITENAME}} de elegancia excepcional.' },
  'la-d-de-dior':             { nameEs: 'La D de {{SITENAME}}',         descriptionEs: 'Reloj La D de {{SITENAME}}.' },
  'chiffre-rouge':            { nameEs: 'Chiffre Rouge',        descriptionEs: 'Reloj Chiffre Rouge.' },
  'dior-grand-bal':           { nameEs: '{{SITENAME}} Grand Bal',       descriptionEs: 'Reloj {{SITENAME}} Grand Bal.' },
  'watch-straps':             { nameEs: 'Correas de Reloj',     descriptionEs: 'Correas para relojes.' },

  'kids':                     { nameEs: 'Ninos y Bebes',        descriptionEs: 'Baby {{SITENAME}} - colecciones para recien nacidos, bebes y ninos.' },
  'kids-newborn':             { nameEs: 'Recien Nacidos (1-36 meses)', descriptionEs: 'Baby {{SITENAME}} para recien nacidos.' },
  'kids-baby-girls':          { nameEs: 'Bebas (3-36 meses)',   descriptionEs: 'Baby {{SITENAME}} para bebas.' },
  'kids-baby-boys':           { nameEs: 'Bebes (3-36 meses)',   descriptionEs: 'Baby {{SITENAME}} para bebes.' },
  'kids-girls':               { nameEs: 'Ninas (4-12 anos)',    descriptionEs: 'Baby {{SITENAME}} para ninas.' },
  'kids-boys':                { nameEs: 'Ninos (4-12 anos)',    descriptionEs: 'Baby {{SITENAME}} para ninos.' },

  'home':                     { nameEs: 'Maison {{SITENAME}}',          descriptionEs: 'Maison {{SITENAME}} - vajilla, velas, papeleria y ropa de cama.' },
  'home-tableware':           { nameEs: 'Vajilla',              descriptionEs: 'Vajilla {{SITENAME}}.' },
  'home-decor':               { nameEs: 'Objetos Decorativos',  descriptionEs: 'Objetos decorativos {{SITENAME}}.' },
  'home-stationery':          { nameEs: 'Papeleria',            descriptionEs: 'Papeleria {{SITENAME}}.' },
  'home-candles':             { nameEs: 'Velas y Perfumes',     descriptionEs: 'Velas y perfumes para el hogar {{SITENAME}}.' },
  'home-linens':              { nameEs: 'Ropa de Cama',         descriptionEs: 'Ropa de cama {{SITENAME}}.' },
}

async function main() {
  const cats = await db.category.findMany({ select: { id: true, slug: true, nameEs: true } })
  let updated = 0, skipped = 0
  for (const cat of cats) {
    const t = CAT_ES[cat.slug]
    if (!t) { skipped++; process.stdout.write('s'); continue }
    await db.category.update({
      where: { id: cat.id },
      data:  { nameEs: t.nameEs, descriptionEs: t.descriptionEs },
    })
    process.stdout.write('.')
    updated++
  }
  console.log(`\nCategories: updated ${updated}, skipped ${skipped} (of ${cats.length})`)

  // Translate existing test products by deriving from their category's ES name
  const products = await db.product.findMany({
    where: { slug: { startsWith: 'test-' } },
    include: { category: { select: { nameEs: true } } },
  })
  let prodUpdated = 0, prodSkipped = 0
  for (const p of products) {
    const catNameEs = p.category?.nameEs
    if (!catNameEs) { prodSkipped++; process.stdout.write('s'); continue }
    await db.product.update({
      where: { id: p.id },
      data: {
        nameEs:        `{{SITENAME}} ${catNameEs}`,
        descriptionEs: `Una pieza refinada de la coleccion ${catNameEs}. Elaborada con la precision y elegancia de la Maison {{SITENAME}}.`,
      },
    })
    process.stdout.write('.')
    prodUpdated++
  }
  console.log(`\nProducts: updated ${prodUpdated}, skipped ${prodSkipped} (of ${products.length})`)
}

main().catch(e => { console.error(e); process.exit(1) }).finally(() => db.$disconnect())
