import { PrismaClient } from '@prisma/client'
const db = new PrismaClient()

// ── Media placeholders (replace with your own assets) ──────────────────────
const I = {
  women:     'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?w=1400&q=85',
  wRtw:      'https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=1400&q=85',
  wDress:    'https://images.unsplash.com/photo-1551232864-3f0890e580d9?w=1400&q=85',
  wJacket:   'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=1400&q=85',
  wBag:      'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=1400&q=85',
  ladyDior:  'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=1400&q=85',
  saddle:    'https://images.unsplash.com/photo-1591410928122-97e5a07f1fe8?w=1400&q=85',
  bookTote:  'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=900&q=85',
  wSlg:      'https://images.unsplash.com/photo-1627123424574-724758594e93?w=1400&q=85',
  wAcc:      'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=1400&q=85',
  wJewel:    'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=1400&q=85',
  wShoe:     'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=1400&q=85',
  sneaker:   'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1400&q=85',
  men:       'https://images.unsplash.com/photo-1490114538077-0a7f8cb49891?w=1400&q=85',
  mRtw:      'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=1400&q=85',
  mBag:      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=1400&q=85',
  mShoe:     'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=85',
  mAcc:      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=1400&q=85',
  mSlg:      'https://images.unsplash.com/photo-1627123424574-724758594e93?w=900&q=85',
  jewelry:   'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=1400&q=85',
  watch:     'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1400&q=85',
  kids:      'https://images.unsplash.com/photo-1555252333-9f8e92e65df9?w=1400&q=85',
  gifts:     'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=1400&q=85',
  home:      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=1400&q=85',
  fallback:  'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=1400&q=85',
}
const V1 = 'https://www.w3schools.com/html/mov_bbb.mp4'
const V2 = 'https://www.w3schools.com/html/movie.mp4'
const P = (img: string) => img  // poster = same as image

// ── Type ───────────────────────────────────────────────────────────────────
type C = {
  slug: string; name: string; description: string; sortOrder: number
  heroImage1: string; heroImage2: string; heroVideo1: string; heroVideo2: string
  // 4 menu cards - each: type, src, poster, label, href
  mc: [string,string,string,string,string][]  // [type,src,poster,label,href]
  children?: C[]
}

// helper to convert mc array → prisma fields
function mcFields(mc: [string,string,string,string,string][]) {
  const f: Record<string,string|null> = {
    menuCard1Type: null, menuCard1Src: null, menuCard1Poster: null, menuCard1Label: null, menuCard1Href: null,
    menuCard2Type: null, menuCard2Src: null, menuCard2Poster: null, menuCard2Label: null, menuCard2Href: null,
    menuCard3Type: null, menuCard3Src: null, menuCard3Poster: null, menuCard3Label: null, menuCard3Href: null,
    menuCard4Type: null, menuCard4Src: null, menuCard4Poster: null, menuCard4Label: null, menuCard4Href: null,
  }
  mc.forEach(([type,src,poster,label,href], i) => {
    const n = i + 1
    f[`menuCard${n}Type`]   = type
    f[`menuCard${n}Src`]    = src
    f[`menuCard${n}Poster`] = poster
    f[`menuCard${n}Label`]  = label
    f[`menuCard${n}Href`]   = href
  })
  return f
}

// ── Category tree ──────────────────────────────────────────────────────────
// mc = menu cards array: up to 4 items [type, src, poster, label, href]
// type: "image" | "video"
const TREE: C[] = [

  // ════════════════════════════════════════════════════════════════
  // 1. GIFTS
  // ════════════════════════════════════════════════════════════════
  {
    slug:'gifts', name:'Gifts', sortOrder:1,
    description:'Curated gifts for every occasion, from little luxuries to iconic House pieces.',
    heroImage1:I.gifts, heroImage2:I.women, heroVideo1:V1, heroVideo2:V2,
    mc:[
      ['image',I.gifts,    P(I.gifts),   'Gifts for Her',      '/collections/gifts/gifts-for-her'],
      ['image',I.men,      P(I.men),     'Gifts for Him',      '/collections/gifts/gifts-for-him'],
      ['image',I.kids,     P(I.kids),    'Gifts for Kids',     '/collections/gifts/gifts-for-kids'],
      ['video',V1,         P(I.home),    'Gifts for the Home', '/collections/gifts/gifts-for-the-home'],
    ],
    children:[
      { slug:'gifts-for-her',      name:'Gifts for Her',      sortOrder:1, description:'Curated gifts for her.',           heroImage1:I.women,   heroImage2:I.wJewel, heroVideo1:V1, heroVideo2:V2, mc:[['image',I.women,P(I.women),'Gifts for Her','/collections/gifts/gifts-for-her'],['image',I.wJewel,P(I.wJewel),'Fashion Jewelry','/collections/women-jewellery'],['image',I.wBag,P(I.wBag),'Bags','/collections/women-bags'],['video',V1,P(I.wShoe),'Shoes','/collections/women-shoes']] },
      { slug:'little-luxuries-her',name:'Little Luxuries for Her',sortOrder:2,description:'Accessible luxury gifts for her.',heroImage1:I.wAcc,   heroImage2:I.wSlg,   heroVideo1:V1, heroVideo2:V2, mc:[['image',I.wAcc,P(I.wAcc),'Accessories','/collections/women-accessories'],['image',I.wSlg,P(I.wSlg),'Small Leather Goods','/collections/women-small-leather-goods'],['video',V1,P(I.wJewel),'Jewelry','/collections/women-jewellery'],['image',I.wBag,P(I.wBag),'Mini Bags','/collections/women-bags/women-mini-bags']] },
      { slug:'gifts-for-him',      name:'Gifts for Him',      sortOrder:3, description:'Curated gifts for him.',           heroImage1:I.men,     heroImage2:I.mBag,   heroVideo1:V1, heroVideo2:V2, mc:[['image',I.men,P(I.men),'Gifts for Him','/collections/gifts/gifts-for-him'],['image',I.mBag,P(I.mBag),"Men's Bags",'/collections/men-bags'],['video',V1,P(I.mShoe),"Men's Shoes",'/collections/men-shoes'],['image',I.mAcc,P(I.mAcc),'Accessories','/collections/men-accessories']] },
      { slug:'little-luxuries-him',name:'Little Luxuries for Him',sortOrder:4,description:'Accessible luxury gifts for him.',heroImage1:I.mAcc,  heroImage2:I.mSlg,   heroVideo1:V1, heroVideo2:V2, mc:[['image',I.mAcc,P(I.mAcc),'Accessories','/collections/men-accessories'],['image',I.mSlg,P(I.mSlg),'Small Leather Goods','/collections/men-small-leather-goods'],['video',V1,P(I.mBag),'Wallets','/collections/men-small-leather-goods/men-compact-wallets'],['image',I.men,P(I.men),'Key Rings','/collections/men-accessories/men-key-rings']] },
      { slug:'gifts-for-kids',     name:'Gifts for Kids',     sortOrder:5, description:'Gifts for the little ones.',      heroImage1:I.kids,    heroImage2:I.fallback,heroVideo1:V1, heroVideo2:V2, mc:[['image',I.kids,P(I.kids),'Kids','/collections/kids'],['video',V1,P(I.kids),'New for Kids','/collections/kids'],['image',I.fallback,P(I.fallback),'Girls','/collections/kids/kids-girls'],['image',I.fallback,P(I.fallback),'Boys','/collections/kids/kids-boys']] },
      { slug:'gifts-for-newborns', name:'Gifts for Newborns', sortOrder:6, description:'Precious gifts for new arrivals.',heroImage1:I.kids,    heroImage2:I.fallback,heroVideo1:V1, heroVideo2:V2, mc:[['image',I.kids,P(I.kids),'Newborns','/collections/kids/kids-newborn'],['video',V1,P(I.kids),'Pyjamas','/collections/kids/kids-newborn'],['image',I.fallback,P(I.fallback),'Booties','/collections/kids/kids-newborn'],['image',I.fallback,P(I.fallback),'Cuddly Toys','/collections/kids/kids-newborn']] },
      { slug:'gifts-for-the-home', name:'Gifts for the Home', sortOrder:7, description:'Refined home gifts.',              heroImage1:I.home,    heroImage2:I.fallback,heroVideo1:V1, heroVideo2:V2, mc:[['image',I.home,P(I.home),'Maison','/collections/home'],['video',V1,P(I.home),'Tableware','/collections/home/home-tableware'],['image',I.fallback,P(I.fallback),'Candles','/collections/home/home-candles'],['image',I.fallback,P(I.fallback),'Stationery','/collections/home/home-stationery']] },
    ],
  },

  // ════════════════════════════════════════════════════════════════
  // 2. WHAT'S NEW
  // ════════════════════════════════════════════════════════════════
  {
    slug:'new', name:"What's New", sortOrder:2,
    description:"The latest arrivals from the House of.",
    heroImage1:I.women, heroImage2:I.men, heroVideo1:V1, heroVideo2:V2,
    mc:[
      ['video', V1,      P(I.wRtw),  "What's New for Her",      '/collections/women'],
      ['image', I.men,   P(I.men),   "What's New for Him",      '/collections/men'],
      ['image', I.kids,  P(I.kids),  'For Kids & Baby',         '/collections/kids'],
      ['image', I.home,  P(I.home),  'For the Home',            '/collections/home'],
    ],
    children:[
      { slug:'new-for-her',  name:'New for Her',        sortOrder:1, description:'New arrivals for women.',    heroImage1:I.women, heroImage2:I.wBag,  heroVideo1:V1, heroVideo2:V2, mc:[['video',V1,P(I.wRtw),'New RTW','/collections/women/women-ready-to-wear'],['image',I.wBag,P(I.wBag),'New Bags','/collections/women-bags'],['image',I.wShoe,P(I.wShoe),'New Shoes','/collections/women-shoes'],['video',V2,P(I.wJewel),'New Jewelry','/collections/women-jewellery']] },
      { slug:'new-for-him',  name:'New for Him',        sortOrder:2, description:'New arrivals for men.',      heroImage1:I.men,   heroImage2:I.mBag,  heroVideo1:V1, heroVideo2:V2, mc:[['video',V1,P(I.mRtw),'New RTW','/collections/men/men-ready-to-wear'],['image',I.mBag,P(I.mBag),'New Bags','/collections/men-bags'],['image',I.mShoe,P(I.mShoe),'New Shoes','/collections/men-shoes'],['video',V2,P(I.mAcc),'New Accessories','/collections/men-accessories']] },
      { slug:'new-for-kids', name:'New for Kids & Baby',sortOrder:3, description:'New arrivals for kids.',     heroImage1:I.kids,  heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.kids,P(I.kids),'Baby & Kids','/collections/kids'],['video',V1,P(I.kids),"What's New",'/collections/kids'],['image',I.fallback,P(I.fallback),'Girls','/collections/kids/kids-girls'],['image',I.fallback,P(I.fallback),'Boys','/collections/kids/kids-boys']] },
      { slug:'new-for-home', name:'New for the Home',   sortOrder:4, description:'New arrivals for the home.', heroImage1:I.home,  heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.home,P(I.home),'Maison','/collections/home'],['video',V1,P(I.home),'New In','/collections/home'],['image',I.fallback,P(I.fallback),'Tableware','/collections/home/home-tableware'],['image',I.fallback,P(I.fallback),'Candles','/collections/home/home-candles']] },
    ],
  },

  // ════════════════════════════════════════════════════════════════
  // 3. WOMEN'S FASHION
  // ════════════════════════════════════════════════════════════════
  {
    slug:'women', name:"Women's Fashion", sortOrder:3,
    description:"Discover Women's ready-to-wear, bags, shoes, accessories and jewelry.",
    heroImage1:I.women, heroImage2:I.wRtw, heroVideo1:V1, heroVideo2:V2,
    mc:[
      ['video', V1,        P(I.wRtw),   'Fall 2026',              '/collections/women'],
      ['image', I.women,   P(I.women),  'Dioriviera',             '/collections/women'],
      ['image', I.bookTote,P(I.bookTote),'The Book Cover Collection','/collections/women-bags/dior-book-tote'],
      ['video', V2,        P(I.sneaker),'Ribbon Sneakers',   '/collections/women-shoes/women-sneakers'],
    ],
    children:[
      // ── Ready-To-Wear ───────────────────────────────────────────
      {
        slug:'women-ready-to-wear', name:'Ready-To-Wear', sortOrder:1,
        description:"women's ready-to-wear - tailored silhouettes, iconic cuts.",
        heroImage1:I.wRtw, heroImage2:I.wDress, heroVideo1:V1, heroVideo2:V2,
        mc:[['video',V1,P(I.wRtw),'Ready-To-Wear','/collections/women-ready-to-wear'],['image',I.wDress,P(I.wDress),'Dresses','/collections/women-ready-to-wear/women-dresses'],['image',I.wJacket,P(I.wJacket),'Jackets','/collections/women-ready-to-wear/women-jackets'],['video',V2,P(I.wRtw),'Fall 2026','/collections/women']],
        children:[
          { slug:'women-shirts',    name:'Shirts',              sortOrder:1,  description:"Women's shirts.",           heroImage1:I.wRtw,    heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wRtw,P(I.wRtw),'Shirts','/collections/women-ready-to-wear/women-shirts'],['video',V1,P(I.wRtw),'New In','/collections/women-ready-to-wear/women-shirts'],['image',I.fallback,P(I.fallback),'Spring Summer','/collections/women'],['image',I.fallback,P(I.fallback),'Classics','/collections/women']] },
          { slug:'women-tops',      name:'Tops & T-Shirts',     sortOrder:2,  description:"Women's tops.",             heroImage1:I.wRtw,    heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wRtw,P(I.wRtw),'Tops','/collections/women-ready-to-wear/women-tops'],['video',V1,P(I.wRtw),'New In','/collections/women-ready-to-wear/women-tops'],['image',I.fallback,P(I.fallback),'T-Shirts','/collections/women-ready-to-wear/women-tops'],['image',I.fallback,P(I.fallback),'Icons','/collections/women']] },
          { slug:'women-sweaters',  name:'Sweaters & Cardigans',sortOrder:3,  description:"Women's knitwear.",         heroImage1:I.wRtw,    heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wRtw,P(I.wRtw),'Sweaters','/collections/women-ready-to-wear/women-sweaters'],['video',V1,P(I.wRtw),'Cardigans','/collections/women-ready-to-wear/women-sweaters'],['image',I.fallback,P(I.fallback),'Cashmere','/collections/women-ready-to-wear/women-sweaters'],['image',I.fallback,P(I.fallback),'New In','/collections/women-ready-to-wear/women-sweaters']] },
          { slug:'women-jackets',   name:'Jackets',             sortOrder:4,  description:"Women's jackets.",          heroImage1:I.wJacket, heroImage2:I.wRtw,    heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wJacket,P(I.wJacket),'Jackets','/collections/women-ready-to-wear/women-jackets'],['video',V1,P(I.wJacket),'Bar Jacket','/collections/women-ready-to-wear/women-jackets'],['image',I.wRtw,P(I.wRtw),'Blazers','/collections/women-ready-to-wear/women-jackets'],['image',I.fallback,P(I.fallback),'New Season','/collections/women']] },
          { slug:'women-dresses',   name:'Dresses',             sortOrder:5,  description:"Women's dresses.",          heroImage1:I.wDress,  heroImage2:I.wRtw,    heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wDress,P(I.wDress),'Dresses','/collections/women-ready-to-wear/women-dresses'],['video',V1,P(I.wDress),'Evening','/collections/women-ready-to-wear/women-dresses'],['image',I.wRtw,P(I.wRtw),'Day','/collections/women-ready-to-wear/women-dresses'],['image',I.fallback,P(I.fallback),'Mini','/collections/women-ready-to-wear/women-dresses']] },
          { slug:'women-skirts',    name:'Skirts',              sortOrder:6,  description:"Women's skirts.",           heroImage1:I.wRtw,    heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wRtw,P(I.wRtw),'Skirts','/collections/women-ready-to-wear/women-skirts'],['video',V1,P(I.wRtw),'Mini','/collections/women-ready-to-wear/women-skirts'],['image',I.fallback,P(I.fallback),'Midi','/collections/women-ready-to-wear/women-skirts'],['image',I.fallback,P(I.fallback),'Maxi','/collections/women-ready-to-wear/women-skirts']] },
          { slug:'women-denim',     name:'Denim',               sortOrder:7,  description:"Women's denim.",            heroImage1:I.wRtw,    heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wRtw,P(I.wRtw),'Denim','/collections/women-ready-to-wear/women-denim'],['video',V1,P(I.wRtw),'Jeans','/collections/women-ready-to-wear/women-denim'],['image',I.fallback,P(I.fallback),'Jackets','/collections/women-ready-to-wear/women-denim'],['image',I.fallback,P(I.fallback),'New In','/collections/women-ready-to-wear/women-denim']] },
          { slug:'women-trousers',  name:'Pants & Shorts',      sortOrder:8,  description:"Women's trousers.",         heroImage1:I.wRtw,    heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wRtw,P(I.wRtw),'Trousers','/collections/women-ready-to-wear/women-trousers'],['video',V1,P(I.wRtw),'Shorts','/collections/women-ready-to-wear/women-trousers'],['image',I.fallback,P(I.fallback),'Wide Leg','/collections/women-ready-to-wear/women-trousers'],['image',I.fallback,P(I.fallback),'Tailored','/collections/women-ready-to-wear/women-trousers']] },
          { slug:'women-coats',     name:'Coats',               sortOrder:9,  description:"Women's coats.",            heroImage1:I.wJacket, heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wJacket,P(I.wJacket),'Coats','/collections/women-ready-to-wear/women-coats'],['video',V1,P(I.wJacket),'Wool','/collections/women-ready-to-wear/women-coats'],['image',I.fallback,P(I.fallback),'Leather','/collections/women-ready-to-wear/women-coats'],['image',I.fallback,P(I.fallback),'New In','/collections/women-ready-to-wear/women-coats']] },
          { slug:'women-swimsuits', name:'Swimsuits',           sortOrder:10, description:"Women's swimwear.",         heroImage1:I.wRtw,    heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wRtw,P(I.wRtw),'Swimsuits','/collections/women-ready-to-wear/women-swimsuits'],['video',V1,P(I.wRtw),'One-piece','/collections/women-ready-to-wear/women-swimsuits'],['image',I.fallback,P(I.fallback),'Bikinis','/collections/women-ready-to-wear/women-swimsuits'],['image',I.fallback,P(I.fallback),'Cover-ups','/collections/women-ready-to-wear/women-swimsuits']] },
        ],
      },
      // ── Bags ────────────────────────────────────────────────────
      {
        slug:'women-bags', name:'Bags', sortOrder:2,
        description:"women's bags - Lady, Saddle, Book Tote and more.",
        heroImage1:I.wBag, heroImage2:I.ladyDior, heroVideo1:V1, heroVideo2:V2,
        mc:[['image',I.wBag,P(I.wBag),"Women's Bags",'/collections/women-bags'],['image',I.ladyDior,P(I.ladyDior),'Lady','/collections/women-bags/lady-dior'],['image',I.bookTote,P(I.bookTote),'Book Tote','/collections/women-bags/dior-book-tote'],['video',V1,P(I.saddle),'Crunchy','/collections/women-bags']],
        children:[
          { slug:'women-handbags',        name:'Handbags',                    sortOrder:1,  description:"Women's handbags.",            heroImage1:I.wBag,   heroImage2:I.ladyDior,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wBag,P(I.wBag),'Handbags','/collections/women-bags/women-handbags'],['image',I.ladyDior,P(I.ladyDior),'Lady','/collections/women-bags/lady-dior'],['video',V1,P(I.wBag),'Bow','/collections/women-bags'],['image',I.fallback,P(I.fallback),'Caro','/collections/women-bags']] },
          { slug:'women-crossbody',       name:'Cross-body & Shoulder Bags',  sortOrder:2,  description:"Cross-body bags.",             heroImage1:I.saddle, heroImage2:I.wBag,    heroVideo1:V1,heroVideo2:V2, mc:[['image',I.saddle,P(I.saddle),'Saddle','/collections/women-bags/saddle-bag'],['video',V1,P(I.wBag),'Cross-body','/collections/women-bags/women-crossbody'],['image',I.wBag,P(I.wBag),'Shoulder','/collections/women-bags/women-crossbody'],['image',I.fallback,P(I.fallback),'New In','/collections/women-bags']] },
          { slug:'women-totes',           name:'Tote Bags',                   sortOrder:3,  description:"Tote bags.",                   heroImage1:I.bookTote,heroImage2:I.wBag,   heroVideo1:V1,heroVideo2:V2, mc:[['image',I.bookTote,P(I.bookTote),'Book Tote','/collections/women-bags/dior-book-tote'],['video',V1,P(I.wBag),'Toujours','/collections/women-bags'],['image',I.wBag,P(I.wBag),'New In','/collections/women-bags/women-totes'],['image',I.fallback,P(I.fallback),'Icons','/collections/women-bags']] },
          { slug:'women-bucket-bags',     name:'Bucket Bags',                 sortOrder:4,  description:"Bucket bags.",                 heroImage1:I.wBag,   heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wBag,P(I.wBag),'Bucket Bags','/collections/women-bags/women-bucket-bags'],['video',V1,P(I.wBag),'Diorly','/collections/women-bags'],['image',I.fallback,P(I.fallback),'New In','/collections/women-bags/women-bucket-bags'],['image',I.fallback,P(I.fallback),'Icons','/collections/women-bags']] },
          { slug:'women-pouches',         name:'Pouches',                     sortOrder:5,  description:"Women's pouches.",             heroImage1:I.wBag,   heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wBag,P(I.wBag),'Pouches','/collections/women-bags/women-pouches'],['video',V1,P(I.wBag),'Evening','/collections/women-bags/women-pouches'],['image',I.fallback,P(I.fallback),'Day','/collections/women-bags/women-pouches'],['image',I.fallback,P(I.fallback),'New In','/collections/women-bags']] },
          { slug:'women-mini-bags',       name:'Mini Bags',                   sortOrder:6,  description:"Mini bags.",                   heroImage1:I.wBag,   heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wBag,P(I.wBag),'Mini Bags','/collections/women-bags/women-mini-bags'],['video',V1,P(I.wBag),'Lady Mini','/collections/women-bags/lady-dior'],['image',I.fallback,P(I.fallback),'Mini Bobby','/collections/women-bags'],['image',I.fallback,P(I.fallback),'Mini Saddle','/collections/women-bags/saddle-bag']] },
          { slug:'women-bag-accessories', name:'Accessorize Your Bag',        sortOrder:7,  description:"Bag charms and key rings.",     heroImage1:I.wAcc,   heroImage2:I.wBag,    heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wAcc,P(I.wAcc),'Bag Accessories','/collections/women-bags/women-bag-accessories'],['video',V1,P(I.wAcc),'Charms','/collections/women-bags/women-bag-accessories'],['image',I.wBag,P(I.wBag),'Straps','/collections/women-bags/women-bag-accessories'],['image',I.fallback,P(I.fallback),'New In','/collections/women-bags']] },
          // Bags by line
          { slug:'lady-dior',      name:'Lady',      sortOrder:10, description:"The iconic Lady bag.",          heroImage1:I.ladyDior, heroImage2:I.wBag,   heroVideo1:V1,heroVideo2:V2, mc:[['image',I.ladyDior,P(I.ladyDior),'Lady','/collections/women-bags/lady-dior'],['video',V1,P(I.ladyDior),'Medium','/collections/women-bags/lady-dior'],['image',I.wBag,P(I.wBag),'Mini','/collections/women-bags/lady-dior'],['image',I.fallback,P(I.fallback),'New Colors','/collections/women-bags/lady-dior']] },
          { slug:'saddle-bag',     name:'Saddle',         sortOrder:11, description:"The iconic Saddle bag.",            heroImage1:I.saddle,   heroImage2:I.wBag,   heroVideo1:V1,heroVideo2:V2, mc:[['image',I.saddle,P(I.saddle),'Saddle','/collections/women-bags/saddle-bag'],['video',V1,P(I.saddle),'Saddle Pouch','/collections/women-bags/saddle-bag'],['image',I.wBag,P(I.wBag),'Mini Saddle','/collections/women-bags/saddle-bag'],['image',I.fallback,P(I.fallback),'New Colors','/collections/women-bags/saddle-bag']] },
          { slug:'dior-book-tote', name:'Book Tote', sortOrder:12, description:"The Book Tote.",               heroImage1:I.bookTote, heroImage2:I.wBag,   heroVideo1:V1,heroVideo2:V2, mc:[['image',I.bookTote,P(I.bookTote),'Book Tote','/collections/women-bags/dior-book-tote'],['video',V1,P(I.bookTote),'Book Cover','/collections/women-bags/dior-book-tote'],['image',I.wBag,P(I.wBag),'Mini','/collections/women-bags/dior-book-tote'],['image',I.fallback,P(I.fallback),'New In','/collections/women-bags/dior-book-tote']] },
          { slug:'dior-caro',      name:'Caro',      sortOrder:13, description:"The Caro bag.",                heroImage1:I.wBag,     heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wBag,P(I.wBag),'Caro','/collections/women-bags/dior-caro'],['video',V1,P(I.wBag),'Medium','/collections/women-bags/dior-caro'],['image',I.fallback,P(I.fallback),'Mini','/collections/women-bags/dior-caro'],['image',I.fallback,P(I.fallback),'New In','/collections/women-bags/dior-caro']] },
          { slug:'dior-bobby',     name:'Bobby',     sortOrder:14, description:"The Bobby bag.",              heroImage1:I.wBag,     heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wBag,P(I.wBag),'Bobby','/collections/women-bags/dior-bobby'],['video',V1,P(I.wBag),'Medium','/collections/women-bags/dior-bobby'],['image',I.fallback,P(I.fallback),'Small','/collections/women-bags/dior-bobby'],['image',I.fallback,P(I.fallback),'New In','/collections/women-bags/dior-bobby']] },
          { slug:'dior-toujours',  name:'Toujours',  sortOrder:15, description:"The Toujours tote.",          heroImage1:I.wBag,     heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wBag,P(I.wBag),'Toujours','/collections/women-bags/dior-toujours'],['video',V1,P(I.wBag),'Medium','/collections/women-bags/dior-toujours'],['image',I.fallback,P(I.fallback),'Small','/collections/women-bags/dior-toujours'],['image',I.fallback,P(I.fallback),'New Colors','/collections/women-bags/dior-toujours']] },
          { slug:'dior-cigale',    name:'Cigale',    sortOrder:16, description:"The Cigale bag.",             heroImage1:I.wBag,     heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wBag,P(I.wBag),'Cigale','/collections/women-bags/dior-cigale'],['video',V1,P(I.wBag),'Tote','/collections/women-bags/dior-cigale'],['image',I.fallback,P(I.fallback),'Pouch','/collections/women-bags/dior-cigale'],['image',I.fallback,P(I.fallback),'New In','/collections/women-bags/dior-cigale']] },
          { slug:'montaigne-30',   name:'30 Montaigne',   sortOrder:17, description:"The 30 Montaigne bag.",            heroImage1:I.wBag,     heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wBag,P(I.wBag),'30 Montaigne','/collections/women-bags/montaigne-30'],['video',V1,P(I.wBag),'Box','/collections/women-bags/montaigne-30'],['image',I.fallback,P(I.fallback),'East-West','/collections/women-bags/montaigne-30'],['image',I.fallback,P(I.fallback),'New Colors','/collections/women-bags/montaigne-30']] },
          { slug:'lady-d-joy',     name:'Lady D-Joy',     sortOrder:18, description:"The Lady D-Joy bag.",              heroImage1:I.wBag,     heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wBag,P(I.wBag),'Lady D-Joy','/collections/women-bags/lady-d-joy'],['video',V1,P(I.wBag),'Large','/collections/women-bags/lady-d-joy'],['image',I.fallback,P(I.fallback),'Medium','/collections/women-bags/lady-d-joy'],['image',I.fallback,P(I.fallback),'Small','/collections/women-bags/lady-d-joy']] },
          { slug:'diorly',         name:'Diorly',         sortOrder:19, description:"The Diorly bucket bag.",           heroImage1:I.wBag,     heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wBag,P(I.wBag),'Diorly','/collections/women-bags/diorly'],['video',V1,P(I.wBag),'Large','/collections/women-bags/diorly'],['image',I.fallback,P(I.fallback),'Small','/collections/women-bags/diorly'],['image',I.fallback,P(I.fallback),'New Colors','/collections/women-bags/diorly']] },
          { slug:'dior-d-journey', name:'D-Journey',      sortOrder:20, description:"The D-Journey bag.",          heroImage1:I.wBag,     heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wBag,P(I.wBag),'D-Journey','/collections/women-bags/dior-d-journey'],['video',V1,P(I.wBag),'Large','/collections/women-bags/dior-d-journey'],['image',I.fallback,P(I.fallback),'Small','/collections/women-bags/dior-d-journey'],['image',I.fallback,P(I.fallback),'New Colors','/collections/women-bags/dior-d-journey']] },
        ],
      },
      // ── Small Leather Goods ────────────────────────────────────
      {
        slug:'women-small-leather-goods', name:'Small Leather Goods', sortOrder:3,
        description:"women's small leather goods - wallets, card holders, pouches.",
        heroImage1:I.wSlg, heroImage2:I.wBag, heroVideo1:V1, heroVideo2:V2,
        mc:[['image',I.wSlg,P(I.wSlg),'Small Leather Goods','/collections/women-small-leather-goods'],['image',I.wBag,P(I.wBag),'Wallets','/collections/women-small-leather-goods/women-wallets'],['video',V1,P(I.wSlg),'Card Holders','/collections/women-small-leather-goods/women-card-holders'],['image',I.fallback,P(I.fallback),'Pouches','/collections/women-small-leather-goods/women-slg-pouches']],
        children:[
          { slug:'women-card-holders',  name:'Card Holders',     sortOrder:1, description:"Card holders.",       heroImage1:I.wSlg,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wSlg,P(I.wSlg),'Card Holders','/collections/women-small-leather-goods/women-card-holders'],['video',V1,P(I.wSlg),'Lady','/collections/women-small-leather-goods/women-card-holders'],['image',I.fallback,P(I.fallback),'Saddle','/collections/women-small-leather-goods/women-card-holders'],['image',I.fallback,P(I.fallback),'New In','/collections/women-small-leather-goods']] },
          { slug:'women-wallets',       name:'Wallets',          sortOrder:2, description:"Women's wallets.",    heroImage1:I.wSlg,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wSlg,P(I.wSlg),'Wallets','/collections/women-small-leather-goods/women-wallets'],['video',V1,P(I.wSlg),'Compact','/collections/women-small-leather-goods/women-wallets'],['image',I.fallback,P(I.fallback),'Long','/collections/women-small-leather-goods/women-wallets'],['image',I.fallback,P(I.fallback),'New In','/collections/women-small-leather-goods']] },
          { slug:'women-slg-pouches',   name:'Pouches',          sortOrder:3, description:"Women's pouches.",    heroImage1:I.wSlg,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wSlg,P(I.wSlg),'Pouches','/collections/women-small-leather-goods/women-slg-pouches'],['video',V1,P(I.wSlg),'Zip','/collections/women-small-leather-goods/women-slg-pouches'],['image',I.fallback,P(I.fallback),'Evening','/collections/women-small-leather-goods/women-slg-pouches'],['image',I.fallback,P(I.fallback),'New In','/collections/women-small-leather-goods']] },
          { slug:'women-slg-tech',      name:'Tech Accessories', sortOrder:4, description:"Tech accessories.",   heroImage1:I.wSlg,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wSlg,P(I.wSlg),'Tech','/collections/women-small-leather-goods/women-slg-tech'],['video',V1,P(I.wSlg),'Phone Cases','/collections/women-small-leather-goods/women-slg-tech'],['image',I.fallback,P(I.fallback),'AirPods','/collections/women-small-leather-goods/women-slg-tech'],['image',I.fallback,P(I.fallback),'New In','/collections/women-small-leather-goods']] },
        ],
      },
      // ── Accessories ───────────────────────────────────────────
      {
        slug:'women-accessories', name:'Accessories', sortOrder:4,
        description:"women's accessories - sunglasses, scarves, belts, hats.",
        heroImage1:I.wAcc, heroImage2:I.wSlg, heroVideo1:V1, heroVideo2:V2,
        mc:[['image',I.wAcc,P(I.wAcc),'Accessories','/collections/women-accessories'],['video',V1,P(I.wAcc),'Sunglasses','/collections/women-accessories/women-sunglasses'],['image',I.wSlg,P(I.wSlg),'Silk Scarves','/collections/women-accessories/women-scarves'],['image',I.fallback,P(I.fallback),'Belts','/collections/women-accessories/women-belts']],
        children:[
          { slug:'women-sunglasses',       name:'Sunglasses and Glasses',   sortOrder:1, description:"Women's sunglasses.",      heroImage1:I.wAcc,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wAcc,P(I.wAcc),'Sunglasses','/collections/women-accessories/women-sunglasses'],['video',V1,P(I.wAcc),'DiorSignature','/collections/women-accessories/women-sunglasses'],['image',I.fallback,P(I.fallback),'Optical','/collections/women-accessories/women-sunglasses'],['image',I.fallback,P(I.fallback),'New In','/collections/women-accessories']] },
          { slug:'women-scarves',          name:'Silk Scarves & Mitzah',    sortOrder:2, description:"silk scarves.",        heroImage1:I.wAcc,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wAcc,P(I.wAcc),'Silk Scarves','/collections/women-accessories/women-scarves'],['video',V1,P(I.wAcc),'Mitzah','/collections/women-accessories/women-scarves'],['image',I.fallback,P(I.fallback),'Oblique','/collections/women-accessories/women-scarves'],['image',I.fallback,P(I.fallback),'New In','/collections/women-accessories']] },
          { slug:'women-shawls',           name:'Scarves & Shawls',         sortOrder:3, description:"Women's shawls.",          heroImage1:I.wAcc,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wAcc,P(I.wAcc),'Shawls','/collections/women-accessories/women-shawls'],['video',V1,P(I.wAcc),'Cashmere','/collections/women-accessories/women-shawls'],['image',I.fallback,P(I.fallback),'Wool','/collections/women-accessories/women-shawls'],['image',I.fallback,P(I.fallback),'New In','/collections/women-accessories']] },
          { slug:'women-hats',             name:'Hats',                     sortOrder:4, description:"Women's hats.",            heroImage1:I.wAcc,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wAcc,P(I.wAcc),'Hats','/collections/women-accessories/women-hats'],['video',V1,P(I.wAcc),'Bucket Hats','/collections/women-accessories/women-hats'],['image',I.fallback,P(I.fallback),'Caps','/collections/women-accessories/women-hats'],['image',I.fallback,P(I.fallback),'New In','/collections/women-accessories']] },
          { slug:'women-hair-accessories', name:'Hair Accessories',         sortOrder:5, description:"Hair accessories.",        heroImage1:I.wAcc,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wAcc,P(I.wAcc),'Hair Accessories','/collections/women-accessories/women-hair-accessories'],['video',V1,P(I.wAcc),'Headbands','/collections/women-accessories/women-hair-accessories'],['image',I.fallback,P(I.fallback),'Clips','/collections/women-accessories/women-hair-accessories'],['image',I.fallback,P(I.fallback),'New In','/collections/women-accessories']] },
          { slug:'women-belts',            name:'Belts',                    sortOrder:6, description:"Women's belts.",           heroImage1:I.wAcc,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wAcc,P(I.wAcc),'Belts','/collections/women-accessories/women-belts'],['video',V1,P(I.wAcc),'Thin','/collections/women-accessories/women-belts'],['image',I.fallback,P(I.fallback),'Wide','/collections/women-accessories/women-belts'],['image',I.fallback,P(I.fallback),'New In','/collections/women-accessories']] },
          { slug:'women-key-rings',        name:'Key Rings and Bag Charms', sortOrder:7, description:"Key rings and bag charms.", heroImage1:I.wAcc,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wAcc,P(I.wAcc),'Key Rings','/collections/women-accessories/women-key-rings'],['video',V1,P(I.wAcc),'Bag Charms','/collections/women-accessories/women-key-rings'],['image',I.fallback,P(I.fallback),'Oblique','/collections/women-accessories/women-key-rings'],['image',I.fallback,P(I.fallback),'New In','/collections/women-accessories']] },
        ],
      },
      // ── Fashion Jewelry ───────────────────────────────────────
      {
        slug:'women-jewellery', name:'Fashion Jewelry', sortOrder:5,
        description:"fashion jewelry - earrings, necklaces, bracelets, rings.",
        heroImage1:I.wJewel, heroImage2:I.wAcc, heroVideo1:V1, heroVideo2:V2,
        mc:[['image',I.wJewel,P(I.wJewel),'Fashion Jewelry','/collections/women-jewellery'],['video',V1,P(I.wJewel),'Tribales','/collections/women-jewellery/dior-tribales'],['image',I.wAcc,P(I.wAcc),'Earrings','/collections/women-jewellery/women-earrings'],['image',I.fallback,P(I.fallback),'Necklaces','/collections/women-jewellery/women-necklaces']],
        children:[
          { slug:'women-earrings',  name:'Earrings',  sortOrder:1, description:"Fashion earrings.",  heroImage1:I.wJewel,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wJewel,P(I.wJewel),'Earrings','/collections/women-jewellery/women-earrings'],['video',V1,P(I.wJewel),'Tribales','/collections/women-jewellery/dior-tribales'],['image',I.fallback,P(I.fallback),'Dior30','/collections/women-jewellery/women-earrings'],['image',I.fallback,P(I.fallback),'New In','/collections/women-jewellery']] },
          { slug:'women-necklaces', name:'Necklaces', sortOrder:2, description:"Fashion necklaces.", heroImage1:I.wJewel,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wJewel,P(I.wJewel),'Necklaces','/collections/women-jewellery/women-necklaces'],['video',V1,P(I.wJewel),'Chains','/collections/women-jewellery/women-necklaces'],['image',I.fallback,P(I.fallback),'Pendants','/collections/women-jewellery/women-necklaces'],['image',I.fallback,P(I.fallback),'New In','/collections/women-jewellery']] },
          { slug:'women-brooches',  name:'Brooches',  sortOrder:3, description:"Fashion brooches.",  heroImage1:I.wJewel,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wJewel,P(I.wJewel),'Brooches','/collections/women-jewellery/women-brooches'],['video',V1,P(I.wJewel),'Iconic','/collections/women-jewellery/women-brooches'],['image',I.fallback,P(I.fallback),'Floral','/collections/women-jewellery/women-brooches'],['image',I.fallback,P(I.fallback),'New In','/collections/women-jewellery']] },
          { slug:'women-bracelets', name:'Bracelets', sortOrder:4, description:"Fashion bracelets.", heroImage1:I.wJewel,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wJewel,P(I.wJewel),'Bracelets','/collections/women-jewellery/women-bracelets'],['video',V1,P(I.wJewel),'Bangles','/collections/women-jewellery/women-bracelets'],['image',I.fallback,P(I.fallback),'Cuffs','/collections/women-jewellery/women-bracelets'],['image',I.fallback,P(I.fallback),'New In','/collections/women-jewellery']] },
          { slug:'women-rings',     name:'Rings',     sortOrder:5, description:"Fashion rings.",     heroImage1:I.wJewel,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wJewel,P(I.wJewel),'Rings','/collections/women-jewellery/women-rings'],['video',V1,P(I.wJewel),'Stacking','/collections/women-jewellery/women-rings'],['image',I.fallback,P(I.fallback),'Statement','/collections/women-jewellery/women-rings'],['image',I.fallback,P(I.fallback),'New In','/collections/women-jewellery']] },
          { slug:'dior-tribales',   name:'Tribales', sortOrder:10, description:"The iconic Tribales earrings.", heroImage1:I.wJewel,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wJewel,P(I.wJewel),'Tribales','/collections/women-jewellery/dior-tribales'],['video',V1,P(I.wJewel),'Pearl','/collections/women-jewellery/dior-tribales'],['image',I.fallback,P(I.fallback),'Gold','/collections/women-jewellery/dior-tribales'],['image',I.fallback,P(I.fallback),'New Colors','/collections/women-jewellery/dior-tribales']] },
        ],
      },
      // ── Shoes ─────────────────────────────────────────────────
      {
        slug:'women-shoes', name:'Shoes', sortOrder:6,
        description:"women's shoes - pumps, sneakers, sandals and boots.",
        heroImage1:I.wShoe, heroImage2:I.sneaker, heroVideo1:V1, heroVideo2:V2,
        mc:[['image',I.wShoe,P(I.wShoe),'Shoes','/collections/women-shoes'],['video',V1,P(I.wShoe),'Pumps','/collections/women-shoes/women-pumps'],['image',I.sneaker,P(I.sneaker),'Sneakers','/collections/women-shoes/women-sneakers'],['image',I.fallback,P(I.fallback),'Sandals','/collections/women-shoes/women-sandals']],
        children:[
          { slug:'women-pumps',     name:'Pumps',                          sortOrder:1, description:"Women's pumps.",    heroImage1:I.wShoe, heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wShoe,P(I.wShoe),'Pumps','/collections/women-shoes/women-pumps'],['video',V1,P(I.wShoe),'JAdior','/collections/women-shoes/women-pumps'],['image',I.fallback,P(I.fallback),'High Heel','/collections/women-shoes/women-pumps'],['image',I.fallback,P(I.fallback),'New In','/collections/women-shoes']] },
          { slug:'women-sandals',   name:'Sandals, Slides & Espadrilles',  sortOrder:2, description:"Women's sandals.",  heroImage1:I.wShoe, heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wShoe,P(I.wShoe),'Sandals','/collections/women-shoes/women-sandals'],['video',V1,P(I.wShoe),'Slides','/collections/women-shoes/women-sandals'],['image',I.fallback,P(I.fallback),'Espadrilles','/collections/women-shoes/women-sandals'],['image',I.fallback,P(I.fallback),'New In','/collections/women-shoes']] },
          { slug:'women-loafers',   name:'Loafers & Flat Shoes',           sortOrder:3, description:"Women's loafers.",  heroImage1:I.wShoe, heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wShoe,P(I.wShoe),'Loafers','/collections/women-shoes/women-loafers'],['video',V1,P(I.wShoe),'Flats','/collections/women-shoes/women-loafers'],['image',I.fallback,P(I.fallback),'Moccasins','/collections/women-shoes/women-loafers'],['image',I.fallback,P(I.fallback),'New In','/collections/women-shoes']] },
          { slug:'women-ballerinas',name:'Ballerinas',                     sortOrder:4, description:"Ballet flats.",     heroImage1:I.wShoe, heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wShoe,P(I.wShoe),'Ballerinas','/collections/women-shoes/women-ballerinas'],['video',V1,P(I.wShoe),'Oblique','/collections/women-shoes/women-ballerinas'],['image',I.fallback,P(I.fallback),'Classic','/collections/women-shoes/women-ballerinas'],['image',I.fallback,P(I.fallback),'New In','/collections/women-shoes']] },
          { slug:'women-sneakers',  name:'Sneakers',                       sortOrder:5, description:"Women's sneakers.", heroImage1:I.sneaker,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.sneaker,P(I.sneaker),'Sneakers','/collections/women-shoes/women-sneakers'],['video',V1,P(I.sneaker),'DiorWalk','/collections/women-shoes/women-sneakers'],['image',I.fallback,P(I.fallback),'DiorWay','/collections/women-shoes/women-sneakers'],['image',I.fallback,P(I.fallback),'New In','/collections/women-shoes']] },
          { slug:'women-boots',     name:'Boots',                          sortOrder:6, description:"Women's boots.",    heroImage1:I.wShoe, heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.wShoe,P(I.wShoe),'Boots','/collections/women-shoes/women-boots'],['video',V1,P(I.wShoe),'Ankle','/collections/women-shoes/women-boots'],['image',I.fallback,P(I.fallback),'Knee-high','/collections/women-shoes/women-boots'],['image',I.fallback,P(I.fallback),'New In','/collections/women-shoes']] },
        ],
      },
    ],
  },

  // ════════════════════════════════════════════════════════════════
  // 4. MEN'S FASHION
  // ════════════════════════════════════════════════════════════════
  {
    slug:'men', name:"Men's Fashion", sortOrder:4,
    description:"Discover Men - ready-to-wear, bags, shoes and accessories.",
    heroImage1:I.men, heroImage2:I.mRtw, heroVideo1:V1, heroVideo2:V2,
    mc:[
      ['video', V1,      P(I.men),   "Men's Fashion",     '/collections/men'],
      ['image', I.mRtw,  P(I.mRtw), 'Ready-To-Wear',     '/collections/men/men-ready-to-wear'],
      ['image', I.mBag,  P(I.mBag), "Men's Bags",        '/collections/men-bags'],
      ['image', I.mShoe, P(I.mShoe),"Men's Shoes",       '/collections/men-shoes'],
    ],
    children:[
      {
        slug:'men-ready-to-wear', name:'Ready-To-Wear', sortOrder:1,
        description:"Men ready-to-wear.",
        heroImage1:I.mRtw, heroImage2:I.men, heroVideo1:V1, heroVideo2:V2,
        mc:[['video',V1,P(I.mRtw),'Ready-To-Wear','/collections/men/men-ready-to-wear'],['image',I.men,P(I.men),'Summer 2026','/collections/men'],['image',I.mRtw,P(I.mRtw),'Suits','/collections/men/men-ready-to-wear'],['image',I.fallback,P(I.fallback),'New In','/collections/men']],
        children:[
          { slug:'men-tshirts',   name:'T-Shirts & Polos',     sortOrder:1, description:"Men's T-shirts.",   heroImage1:I.mRtw,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mRtw,P(I.mRtw),'T-Shirts','/collections/men/men-ready-to-wear/men-tshirts'],['video',V1,P(I.mRtw),'Polos','/collections/men/men-ready-to-wear/men-tshirts'],['image',I.fallback,P(I.fallback),'Oblique','/collections/men/men-ready-to-wear/men-tshirts'],['image',I.fallback,P(I.fallback),'New In','/collections/men/men-ready-to-wear']] },
          { slug:'men-shirts',    name:'Shirts',               sortOrder:2, description:"Men's shirts.",     heroImage1:I.mRtw,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mRtw,P(I.mRtw),'Shirts','/collections/men/men-ready-to-wear/men-shirts'],['video',V1,P(I.mRtw),'Formal','/collections/men/men-ready-to-wear/men-shirts'],['image',I.fallback,P(I.fallback),'Casual','/collections/men/men-ready-to-wear/men-shirts'],['image',I.fallback,P(I.fallback),'New In','/collections/men/men-ready-to-wear']] },
          { slug:'men-knitwear',  name:'Knitwear & Sweaters',  sortOrder:3, description:"Men's knitwear.",   heroImage1:I.mRtw,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mRtw,P(I.mRtw),'Knitwear','/collections/men/men-ready-to-wear/men-knitwear'],['video',V1,P(I.mRtw),'Sweaters','/collections/men/men-ready-to-wear/men-knitwear'],['image',I.fallback,P(I.fallback),'Cashmere','/collections/men/men-ready-to-wear/men-knitwear'],['image',I.fallback,P(I.fallback),'New In','/collections/men/men-ready-to-wear']] },
          { slug:'men-trousers',  name:'Pants & Shorts',       sortOrder:4, description:"Men's trousers.",   heroImage1:I.mRtw,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mRtw,P(I.mRtw),'Trousers','/collections/men/men-ready-to-wear/men-trousers'],['video',V1,P(I.mRtw),'Shorts','/collections/men/men-ready-to-wear/men-trousers'],['image',I.fallback,P(I.fallback),'Tailored','/collections/men/men-ready-to-wear/men-trousers'],['image',I.fallback,P(I.fallback),'New In','/collections/men/men-ready-to-wear']] },
          { slug:'men-denim',     name:'Denim',                sortOrder:5, description:"Men's denim.",      heroImage1:I.mRtw,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mRtw,P(I.mRtw),'Denim','/collections/men/men-ready-to-wear/men-denim'],['video',V1,P(I.mRtw),'Jeans','/collections/men/men-ready-to-wear/men-denim'],['image',I.fallback,P(I.fallback),'Jackets','/collections/men/men-ready-to-wear/men-denim'],['image',I.fallback,P(I.fallback),'New In','/collections/men/men-ready-to-wear']] },
          { slug:'men-outerwear', name:'Outerwear',            sortOrder:6, description:"Men's outerwear.",  heroImage1:I.mRtw,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mRtw,P(I.mRtw),'Outerwear','/collections/men/men-ready-to-wear/men-outerwear'],['video',V1,P(I.mRtw),'Coats','/collections/men/men-ready-to-wear/men-outerwear'],['image',I.fallback,P(I.fallback),'Jackets','/collections/men/men-ready-to-wear/men-outerwear'],['image',I.fallback,P(I.fallback),'New In','/collections/men/men-ready-to-wear']] },
          { slug:'men-jackets',   name:'Jackets',              sortOrder:7, description:"Men's jackets.",    heroImage1:I.mRtw,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mRtw,P(I.mRtw),'Jackets','/collections/men/men-ready-to-wear/men-jackets'],['video',V1,P(I.mRtw),'Tailored','/collections/men/men-ready-to-wear/men-jackets'],['image',I.fallback,P(I.fallback),'Casual','/collections/men/men-ready-to-wear/men-jackets'],['image',I.fallback,P(I.fallback),'New In','/collections/men/men-ready-to-wear']] },
          { slug:'men-leather',   name:'Leather',              sortOrder:8, description:"Men's leather.",    heroImage1:I.mRtw,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mRtw,P(I.mRtw),'Leather','/collections/men/men-ready-to-wear/men-leather'],['video',V1,P(I.mRtw),'Jackets','/collections/men/men-ready-to-wear/men-leather'],['image',I.fallback,P(I.fallback),'Trousers','/collections/men/men-ready-to-wear/men-leather'],['image',I.fallback,P(I.fallback),'New In','/collections/men/men-ready-to-wear']] },
        ],
      },
      {
        slug:'men-bags', name:'Bags', sortOrder:2,
        description:"Men bags - backpacks, totes, briefcases.",
        heroImage1:I.mBag, heroImage2:I.men, heroVideo1:V1, heroVideo2:V2,
        mc:[['image',I.mBag,P(I.mBag),"Men's Bags",'/collections/men-bags'],['video',V1,P(I.mBag),'Backpacks','/collections/men-bags/men-backpacks'],['image',I.men,P(I.men),'Cross-body','/collections/men-bags/men-crossbody'],['image',I.fallback,P(I.fallback),'Briefcases','/collections/men-bags/men-briefcases']],
        children:[
          { slug:'men-crossbody',   name:'Cross-body & Shoulder Bags',  sortOrder:1, description:"Men's cross-body.",   heroImage1:I.mBag,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mBag,P(I.mBag),'Cross-body','/collections/men-bags/men-crossbody'],['video',V1,P(I.mBag),'Shoulder','/collections/men-bags/men-crossbody'],['image',I.fallback,P(I.fallback),'New In','/collections/men-bags'],['image',I.fallback,P(I.fallback),'Icons','/collections/men-bags']] },
          { slug:'men-backpacks',   name:'Backpacks',                   sortOrder:2, description:"Men's backpacks.",    heroImage1:I.mBag,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mBag,P(I.mBag),'Backpacks','/collections/men-bags/men-backpacks'],['video',V1,P(I.mBag),'Explorer','/collections/men-bags/men-backpacks'],['image',I.fallback,P(I.fallback),'Oblique','/collections/men-bags/men-backpacks'],['image',I.fallback,P(I.fallback),'New In','/collections/men-bags']] },
          { slug:'men-small-bags',  name:'Small Bags',                  sortOrder:3, description:"Men's small bags.",   heroImage1:I.mBag,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mBag,P(I.mBag),'Small Bags','/collections/men-bags/men-small-bags'],['video',V1,P(I.mBag),'Pouches','/collections/men-bags/men-small-bags'],['image',I.fallback,P(I.fallback),'Mini','/collections/men-bags/men-small-bags'],['image',I.fallback,P(I.fallback),'New In','/collections/men-bags']] },
          { slug:'men-totes',       name:'Tote Bags',                   sortOrder:4, description:"Men's totes.",        heroImage1:I.mBag,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mBag,P(I.mBag),'Totes','/collections/men-bags/men-totes'],['video',V1,P(I.mBag),'Book Tote','/collections/men-bags/men-totes'],['image',I.fallback,P(I.fallback),'Oblique','/collections/men-bags/men-totes'],['image',I.fallback,P(I.fallback),'New In','/collections/men-bags']] },
          { slug:'men-travel-bags', name:'Travel Bags & Accessories',   sortOrder:5, description:"Men's travel.",       heroImage1:I.mBag,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mBag,P(I.mBag),'Travel','/collections/men-bags/men-travel-bags'],['video',V1,P(I.mBag),'Luggage','/collections/men-bags/men-travel-bags'],['image',I.fallback,P(I.fallback),'Accessories','/collections/men-bags/men-travel-bags'],['image',I.fallback,P(I.fallback),'New In','/collections/men-bags']] },
          { slug:'men-briefcases',  name:'Briefcases',                  sortOrder:6, description:"Men's briefcases.",   heroImage1:I.mBag,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mBag,P(I.mBag),'Briefcases','/collections/men-bags/men-briefcases'],['video',V1,P(I.mBag),'Soft','/collections/men-bags/men-briefcases'],['image',I.fallback,P(I.fallback),'Structured','/collections/men-bags/men-briefcases'],['image',I.fallback,P(I.fallback),'New In','/collections/men-bags']] },
        ],
      },
      {
        slug:'men-small-leather-goods', name:'Small Leather Goods', sortOrder:3,
        description:"Men small leather goods.",
        heroImage1:I.mSlg, heroImage2:I.mBag, heroVideo1:V1, heroVideo2:V2,
        mc:[['image',I.mSlg,P(I.mSlg),'Small Leather Goods','/collections/men-small-leather-goods'],['video',V1,P(I.mSlg),'Wallets','/collections/men-small-leather-goods/men-compact-wallets'],['image',I.mBag,P(I.mBag),'Card Holders','/collections/men-small-leather-goods/men-card-holders'],['image',I.fallback,P(I.fallback),'Key Rings','/collections/men-small-leather-goods/men-key-rings']],
        children:[
          { slug:'men-card-holders',    name:'Card Holders',    sortOrder:1, description:"Men's card holders.",  heroImage1:I.mSlg,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mSlg,P(I.mSlg),'Card Holders','/collections/men-small-leather-goods/men-card-holders'],['video',V1,P(I.mSlg),'Oblique','/collections/men-small-leather-goods/men-card-holders'],['image',I.fallback,P(I.fallback),'Classic','/collections/men-small-leather-goods/men-card-holders'],['image',I.fallback,P(I.fallback),'New In','/collections/men-small-leather-goods']] },
          { slug:'men-compact-wallets', name:'Compact Wallets', sortOrder:2, description:"Compact wallets.",     heroImage1:I.mSlg,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mSlg,P(I.mSlg),'Compact Wallets','/collections/men-small-leather-goods/men-compact-wallets'],['video',V1,P(I.mSlg),'Bifold','/collections/men-small-leather-goods/men-compact-wallets'],['image',I.fallback,P(I.fallback),'Zip','/collections/men-small-leather-goods/men-compact-wallets'],['image',I.fallback,P(I.fallback),'New In','/collections/men-small-leather-goods']] },
          { slug:'men-long-wallets',    name:'Long Wallets',    sortOrder:3, description:"Long wallets.",        heroImage1:I.mSlg,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mSlg,P(I.mSlg),'Long Wallets','/collections/men-small-leather-goods/men-long-wallets'],['video',V1,P(I.mSlg),'Zip','/collections/men-small-leather-goods/men-long-wallets'],['image',I.fallback,P(I.fallback),'Classic','/collections/men-small-leather-goods/men-long-wallets'],['image',I.fallback,P(I.fallback),'New In','/collections/men-small-leather-goods']] },
          { slug:'men-slg-pouches',     name:'Pouches',         sortOrder:4, description:"Men's pouches.",       heroImage1:I.mSlg,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mSlg,P(I.mSlg),'Pouches','/collections/men-small-leather-goods/men-slg-pouches'],['video',V1,P(I.mSlg),'Zip','/collections/men-small-leather-goods/men-slg-pouches'],['image',I.fallback,P(I.fallback),'Flat','/collections/men-small-leather-goods/men-slg-pouches'],['image',I.fallback,P(I.fallback),'New In','/collections/men-small-leather-goods']] },
          { slug:'men-key-rings',       name:'Key Rings & Bag Charms', sortOrder:5, description:"Key rings.", heroImage1:I.mSlg,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mSlg,P(I.mSlg),'Key Rings','/collections/men-small-leather-goods/men-key-rings'],['video',V1,P(I.mSlg),'Bag Charms','/collections/men-small-leather-goods/men-key-rings'],['image',I.fallback,P(I.fallback),'Oblique','/collections/men-small-leather-goods/men-key-rings'],['image',I.fallback,P(I.fallback),'New In','/collections/men-small-leather-goods']] },
          { slug:'men-slg-tech',        name:'Tech Accessories',sortOrder:6, description:"Tech accessories.", heroImage1:I.mSlg,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mSlg,P(I.mSlg),'Tech','/collections/men-small-leather-goods/men-slg-tech'],['video',V1,P(I.mSlg),'Phone Cases','/collections/men-small-leather-goods/men-slg-tech'],['image',I.fallback,P(I.fallback),'Laptop','/collections/men-small-leather-goods/men-slg-tech'],['image',I.fallback,P(I.fallback),'New In','/collections/men-small-leather-goods']] },
        ],
      },
      {
        slug:'men-accessories', name:'Accessories', sortOrder:4,
        description:"Men accessories - sunglasses, ties, scarves, belts.",
        heroImage1:I.mAcc, heroImage2:I.men, heroVideo1:V1, heroVideo2:V2,
        mc:[['image',I.mAcc,P(I.mAcc),'Accessories','/collections/men-accessories'],['video',V1,P(I.mAcc),'Sunglasses','/collections/men-accessories/men-sunglasses'],['image',I.men,P(I.men),'Ties','/collections/men-accessories/men-ties'],['image',I.fallback,P(I.fallback),'Scarves','/collections/men-accessories/men-scarves']],
        children:[
          { slug:'men-jewelry-cufflinks',name:'Fashion Jewelry & Cufflinks',sortOrder:1, description:"Men's jewelry.",     heroImage1:I.mAcc,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mAcc,P(I.mAcc),'Jewelry','/collections/men-accessories/men-jewelry-cufflinks'],['video',V1,P(I.mAcc),'Cufflinks','/collections/men-accessories/men-jewelry-cufflinks'],['image',I.fallback,P(I.fallback),'Rings','/collections/men-accessories/men-jewelry-cufflinks'],['image',I.fallback,P(I.fallback),'New In','/collections/men-accessories']] },
          { slug:'men-silver-jewelry',   name:'Silver Jewelry',             sortOrder:2, description:"Men's silver.",      heroImage1:I.mAcc,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mAcc,P(I.mAcc),'Silver Jewelry','/collections/men-accessories/men-silver-jewelry'],['video',V1,P(I.mAcc),'Rings','/collections/men-accessories/men-silver-jewelry'],['image',I.fallback,P(I.fallback),'Bracelets','/collections/men-accessories/men-silver-jewelry'],['image',I.fallback,P(I.fallback),'New In','/collections/men-accessories']] },
          { slug:'men-belts',            name:'Belts',                      sortOrder:3, description:"Men's belts.",       heroImage1:I.mAcc,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mAcc,P(I.mAcc),'Belts','/collections/men-accessories/men-belts'],['video',V1,P(I.mAcc),'Classic','/collections/men-accessories/men-belts'],['image',I.fallback,P(I.fallback),'Canvas','/collections/men-accessories/men-belts'],['image',I.fallback,P(I.fallback),'New In','/collections/men-accessories']] },
          { slug:'men-sunglasses',       name:'Sunglasses',                 sortOrder:4, description:"Men's sunglasses.",  heroImage1:I.mAcc,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mAcc,P(I.mAcc),'Sunglasses','/collections/men-accessories/men-sunglasses'],['video',V1,P(I.mAcc),'DiorBlackSuit','/collections/men-accessories/men-sunglasses'],['image',I.fallback,P(I.fallback),'DiorSignature','/collections/men-accessories/men-sunglasses'],['image',I.fallback,P(I.fallback),'New In','/collections/men-accessories']] },
          { slug:'men-ties',             name:'Ties & Pocket Squares',      sortOrder:5, description:"Ties and squares.",  heroImage1:I.mAcc,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mAcc,P(I.mAcc),'Ties','/collections/men-accessories/men-ties'],['video',V1,P(I.mAcc),'Pocket Squares','/collections/men-accessories/men-ties'],['image',I.fallback,P(I.fallback),'Silk','/collections/men-accessories/men-ties'],['image',I.fallback,P(I.fallback),'New In','/collections/men-accessories']] },
          { slug:'men-scarves',          name:'Scarves',                    sortOrder:6, description:"Men's scarves.",     heroImage1:I.mAcc,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mAcc,P(I.mAcc),'Scarves','/collections/men-accessories/men-scarves'],['video',V1,P(I.mAcc),'Wool','/collections/men-accessories/men-scarves'],['image',I.fallback,P(I.fallback),'Cashmere','/collections/men-accessories/men-scarves'],['image',I.fallback,P(I.fallback),'New In','/collections/men-accessories']] },
          { slug:'men-hats',             name:'Hats',                       sortOrder:7, description:"Men's hats.",        heroImage1:I.mAcc,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mAcc,P(I.mAcc),'Hats','/collections/men-accessories/men-hats'],['video',V1,P(I.mAcc),'Caps','/collections/men-accessories/men-hats'],['image',I.fallback,P(I.fallback),'Beanies','/collections/men-accessories/men-hats'],['image',I.fallback,P(I.fallback),'New In','/collections/men-accessories']] },
          { slug:'men-socks',            name:'Socks',                      sortOrder:8, description:"Men's socks.",       heroImage1:I.mAcc,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mAcc,P(I.mAcc),'Socks','/collections/men-accessories/men-socks'],['video',V1,P(I.mAcc),'Oblique','/collections/men-accessories/men-socks'],['image',I.fallback,P(I.fallback),'Classic','/collections/men-accessories/men-socks'],['image',I.fallback,P(I.fallback),'New In','/collections/men-accessories']] },
        ],
      },
      {
        slug:'men-shoes', name:'Shoes', sortOrder:5,
        description:"Men shoes - B23, loafers, boots.",
        heroImage1:I.mShoe, heroImage2:I.sneaker, heroVideo1:V1, heroVideo2:V2,
        mc:[['image',I.mShoe,P(I.mShoe),"Men's Shoes",'/collections/men-shoes'],['video',V1,P(I.sneaker),'Sneakers','/collections/men-shoes/men-sneakers'],['image',I.mShoe,P(I.mShoe),'Loafers','/collections/men-shoes/men-loafers'],['image',I.fallback,P(I.fallback),'Boots','/collections/men-shoes/men-boots']],
        children:[
          { slug:'men-sneakers', name:'Sneakers',           sortOrder:1, description:"Men's sneakers.",    heroImage1:I.sneaker,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.sneaker,P(I.sneaker),'Sneakers','/collections/men-shoes/men-sneakers'],['video',V1,P(I.sneaker),'B23','/collections/men-shoes/men-sneakers'],['image',I.fallback,P(I.fallback),'B27','/collections/men-shoes/men-sneakers'],['image',I.fallback,P(I.fallback),'New In','/collections/men-shoes']] },
          { slug:'men-sandals',  name:'Sandals',            sortOrder:2, description:"Men's sandals.",    heroImage1:I.mShoe, heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mShoe,P(I.mShoe),'Sandals','/collections/men-shoes/men-sandals'],['video',V1,P(I.mShoe),'Slides','/collections/men-shoes/men-sandals'],['image',I.fallback,P(I.fallback),'Sport','/collections/men-shoes/men-sandals'],['image',I.fallback,P(I.fallback),'New In','/collections/men-shoes']] },
          { slug:'men-loafers',  name:'Loafers',            sortOrder:3, description:"Men's loafers.",    heroImage1:I.mShoe, heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mShoe,P(I.mShoe),'Loafers','/collections/men-shoes/men-loafers'],['video',V1,P(I.mShoe),'Classic','/collections/men-shoes/men-loafers'],['image',I.fallback,P(I.fallback),'Canvas','/collections/men-shoes/men-loafers'],['image',I.fallback,P(I.fallback),'New In','/collections/men-shoes']] },
          { slug:'men-lace-up',  name:'Lace-up Shoes',      sortOrder:4, description:"Lace-up shoes.",    heroImage1:I.mShoe, heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mShoe,P(I.mShoe),'Lace-up','/collections/men-shoes/men-lace-up'],['video',V1,P(I.mShoe),'Derby','/collections/men-shoes/men-lace-up'],['image',I.fallback,P(I.fallback),'Oxford','/collections/men-shoes/men-lace-up'],['image',I.fallback,P(I.fallback),'New In','/collections/men-shoes']] },
          { slug:'men-boots',    name:'Boots & Ankle Boots', sortOrder:5, description:"Men's boots.",     heroImage1:I.mShoe, heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.mShoe,P(I.mShoe),'Boots','/collections/men-shoes/men-boots'],['video',V1,P(I.mShoe),'Ankle','/collections/men-shoes/men-boots'],['image',I.fallback,P(I.fallback),'Chelsea','/collections/men-shoes/men-boots'],['image',I.fallback,P(I.fallback),'New In','/collections/men-shoes']] },
        ],
      },
    ],
  },

  // ════════════════════════════════════════════════════════════════
  // 5. BAGS (cross-gender hub)
  // ════════════════════════════════════════════════════════════════
  {
    slug:'bags', name:'Bags', sortOrder:5,
    description:"bags - all iconic lines for women and men.",
    heroImage1:I.wBag, heroImage2:I.ladyDior, heroVideo1:V1, heroVideo2:V2,
    mc:[
      ['image', I.wBag,    P(I.wBag),    "Women's Bags",   '/collections/women-bags'],
      ['image', I.ladyDior,P(I.ladyDior),'Lady',      '/collections/women-bags/lady-dior'],
      ['image', I.mBag,    P(I.mBag),    "Men's Bags",     '/collections/men-bags'],
      ['video', V1,        P(I.saddle),  'Crunchy',   '/collections/women-bags'],
    ],
  },

  // ════════════════════════════════════════════════════════════════
  // 6. JEWELRY & TIMEPIECES
  // ════════════════════════════════════════════════════════════════
  {
    slug:'jewelry', name:'Jewelry & Timepieces', sortOrder:6,
    description:"fine jewelry, fashion jewelry and timepieces.",
    heroImage1:I.jewelry, heroImage2:I.watch, heroVideo1:V1, heroVideo2:V2,
    mc:[
      ['image', I.jewelry, P(I.jewelry),'Fine Jewelry',    '/collections/jewelry/fine-jewelry'],
      ['image', I.watch,   P(I.watch),  'Timepieces',      '/collections/jewelry/timepieces'],
      ['video', V1,        P(I.jewelry),'Rose des Vents',  '/collections/jewelry/fine-jewelry'],
      ['image', I.fallback,P(I.fallback),'High Jewelry',   '/collections/jewelry/fine-jewelry'],
    ],
    children:[
      {
        slug:'fine-jewelry', name:'Jewelry', sortOrder:1,
        description:"fine jewelry - crafted in gold and precious stones.",
        heroImage1:I.jewelry, heroImage2:I.fallback, heroVideo1:V1, heroVideo2:V2,
        mc:[['image',I.jewelry,P(I.jewelry),'Jewelry','/collections/jewelry/fine-jewelry'],['video',V1,P(I.jewelry),'Rose des Vents','/collections/jewelry/fine-jewelry'],['image',I.fallback,P(I.fallback),'GEM DIOR','/collections/jewelry/fine-jewelry'],['image',I.fallback,P(I.fallback),'High Jewelry','/collections/jewelry/fine-jewelry']],
        children:[
          { slug:'jewelry-earrings',  name:'Earrings',   sortOrder:1, description:"Fine jewelry earrings.",  heroImage1:I.jewelry,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.jewelry,P(I.jewelry),'Earrings','/collections/jewelry/fine-jewelry/jewelry-earrings'],['video',V1,P(I.jewelry),'Studs','/collections/jewelry/fine-jewelry/jewelry-earrings'],['image',I.fallback,P(I.fallback),'Hoops','/collections/jewelry/fine-jewelry/jewelry-earrings'],['image',I.fallback,P(I.fallback),'New In','/collections/jewelry/fine-jewelry']] },
          { slug:'jewelry-necklaces', name:'Necklaces',  sortOrder:2, description:"Fine jewelry necklaces.", heroImage1:I.jewelry,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.jewelry,P(I.jewelry),'Necklaces','/collections/jewelry/fine-jewelry/jewelry-necklaces'],['video',V1,P(I.jewelry),'Pendants','/collections/jewelry/fine-jewelry/jewelry-necklaces'],['image',I.fallback,P(I.fallback),'Chains','/collections/jewelry/fine-jewelry/jewelry-necklaces'],['image',I.fallback,P(I.fallback),'New In','/collections/jewelry/fine-jewelry']] },
          { slug:'jewelry-bracelets', name:'Bracelets',  sortOrder:3, description:"Fine jewelry bracelets.", heroImage1:I.jewelry,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.jewelry,P(I.jewelry),'Bracelets','/collections/jewelry/fine-jewelry/jewelry-bracelets'],['video',V1,P(I.jewelry),'Bangles','/collections/jewelry/fine-jewelry/jewelry-bracelets'],['image',I.fallback,P(I.fallback),'Tennis','/collections/jewelry/fine-jewelry/jewelry-bracelets'],['image',I.fallback,P(I.fallback),'New In','/collections/jewelry/fine-jewelry']] },
          { slug:'jewelry-rings',     name:'Rings',      sortOrder:4, description:"Fine jewelry rings.",     heroImage1:I.jewelry,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.jewelry,P(I.jewelry),'Rings','/collections/jewelry/fine-jewelry/jewelry-rings'],['video',V1,P(I.jewelry),'Solitaire','/collections/jewelry/fine-jewelry/jewelry-rings'],['image',I.fallback,P(I.fallback),'Bands','/collections/jewelry/fine-jewelry/jewelry-rings'],['image',I.fallback,P(I.fallback),'New In','/collections/jewelry/fine-jewelry']] },
          { slug:'rose-des-vents',    name:'Rose des Vents',sortOrder:10,description:"Rose des Vents.",      heroImage1:I.jewelry,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.jewelry,P(I.jewelry),'Rose des Vents','/collections/jewelry/fine-jewelry/rose-des-vents'],['video',V1,P(I.jewelry),'Yellow Gold','/collections/jewelry/fine-jewelry/rose-des-vents'],['image',I.fallback,P(I.fallback),'White Gold','/collections/jewelry/fine-jewelry/rose-des-vents'],['image',I.fallback,P(I.fallback),'New In','/collections/jewelry/fine-jewelry']] },
          { slug:'gem-dior',          name:'GEM DIOR',   sortOrder:11,description:"GEM DIOR.",               heroImage1:I.jewelry,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.jewelry,P(I.jewelry),'GEM DIOR','/collections/jewelry/fine-jewelry/gem-dior'],['video',V1,P(I.jewelry),'Rings','/collections/jewelry/fine-jewelry/gem-dior'],['image',I.fallback,P(I.fallback),'Bracelets','/collections/jewelry/fine-jewelry/gem-dior'],['image',I.fallback,P(I.fallback),'New In','/collections/jewelry/fine-jewelry']] },
          { slug:'my-dior',           name:'My',    sortOrder:12,description:"My.",                heroImage1:I.jewelry,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.jewelry,P(I.jewelry),'My','/collections/jewelry/fine-jewelry/my-dior'],['video',V1,P(I.jewelry),'Bracelets','/collections/jewelry/fine-jewelry/my-dior'],['image',I.fallback,P(I.fallback),'Necklaces','/collections/jewelry/fine-jewelry/my-dior'],['image',I.fallback,P(I.fallback),'New In','/collections/jewelry/fine-jewelry']] },
          { slug:'high-jewelry',      name:'High Jewelry',sortOrder:20,description:"High Jewelry.",          heroImage1:I.jewelry,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.jewelry,P(I.jewelry),'High Jewelry','/collections/jewelry/fine-jewelry/high-jewelry'],['video',V1,P(I.jewelry),'Icons','/collections/jewelry/fine-jewelry/high-jewelry'],['image',I.fallback,P(I.fallback),'Victoire de Castellane','/collections/jewelry/fine-jewelry/high-jewelry'],['image',I.fallback,P(I.fallback),'New In','/collections/jewelry/fine-jewelry']] },
        ],
      },
      {
        slug:'timepieces', name:'Timepieces', sortOrder:2,
        description:"timepieces - watches of exceptional elegance.",
        heroImage1:I.watch, heroImage2:I.jewelry, heroVideo1:V1, heroVideo2:V2,
        mc:[['image',I.watch,P(I.watch),'Timepieces','/collections/jewelry/timepieces'],['video',V1,P(I.watch),'La D de','/collections/jewelry/timepieces/la-d-de-dior'],['image',I.jewelry,P(I.jewelry),'Chiffre Rouge','/collections/jewelry/timepieces/chiffre-rouge'],['image',I.fallback,P(I.fallback),'Grand Bal','/collections/jewelry/timepieces/dior-grand-bal']],
        children:[
          { slug:'la-d-de-dior',   name:'La D de',   sortOrder:1, description:"La D de watch.",   heroImage1:I.watch,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.watch,P(I.watch),'La D de','/collections/jewelry/timepieces/la-d-de-dior'],['video',V1,P(I.watch),'White','/collections/jewelry/timepieces/la-d-de-dior'],['image',I.fallback,P(I.fallback),'Rose Gold','/collections/jewelry/timepieces/la-d-de-dior'],['image',I.fallback,P(I.fallback),'New In','/collections/jewelry/timepieces']] },
          { slug:'chiffre-rouge',  name:'Chiffre Rouge',  sortOrder:2, description:"Chiffre Rouge watch.",  heroImage1:I.watch,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.watch,P(I.watch),'Chiffre Rouge','/collections/jewelry/timepieces/chiffre-rouge'],['video',V1,P(I.watch),'A02','/collections/jewelry/timepieces/chiffre-rouge'],['image',I.fallback,P(I.fallback),'A05','/collections/jewelry/timepieces/chiffre-rouge'],['image',I.fallback,P(I.fallback),'New In','/collections/jewelry/timepieces']] },
          { slug:'dior-grand-bal', name:'Grand Bal', sortOrder:3, description:"Grand Bal watch.", heroImage1:I.watch,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.watch,P(I.watch),'Grand Bal','/collections/jewelry/timepieces/dior-grand-bal'],['video',V1,P(I.watch),'Dentelle','/collections/jewelry/timepieces/dior-grand-bal'],['image',I.fallback,P(I.fallback),'Classic','/collections/jewelry/timepieces/dior-grand-bal'],['image',I.fallback,P(I.fallback),'New In','/collections/jewelry/timepieces']] },
          { slug:'watch-straps',   name:'Straps',         sortOrder:4, description:"Watch straps.",         heroImage1:I.watch,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.watch,P(I.watch),'Straps','/collections/jewelry/timepieces/watch-straps'],['video',V1,P(I.watch),'Leather','/collections/jewelry/timepieces/watch-straps'],['image',I.fallback,P(I.fallback),'Canvas','/collections/jewelry/timepieces/watch-straps'],['image',I.fallback,P(I.fallback),'New In','/collections/jewelry/timepieces']] },
        ],
      },
    ],
  },

  // ════════════════════════════════════════════════════════════════
  // 7. KIDS & BABY
  // ════════════════════════════════════════════════════════════════
  {
    slug:'kids', name:'Kids & Baby', sortOrder:7,
    description:"Baby - collections for newborns, babies and children.",
    heroImage1:I.kids, heroImage2:I.fallback, heroVideo1:V1, heroVideo2:V2,
    mc:[
      ['image', I.kids,    P(I.kids),    'Baby & Kids',       '/collections/kids'],
      ['video', V1,        P(I.kids),    "What's New",        '/collections/kids/new-for-kids'],
      ['image', I.fallback,P(I.fallback),'Gifts for Newborns','/collections/gifts/gifts-for-newborns'],
      ['image', I.fallback,P(I.fallback),'Baby Gift List',    '/collections/kids'],
    ],
    children:[
      { slug:'kids-newborn',    name:'Newborn (1-36 months)',    sortOrder:1, description:"Baby for newborns.",  heroImage1:I.kids,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.kids,P(I.kids),'Newborn','/collections/kids/kids-newborn'],['video',V1,P(I.kids),'Pyjamas','/collections/kids/kids-newborn'],['image',I.fallback,P(I.fallback),'Booties','/collections/kids/kids-newborn'],['image',I.fallback,P(I.fallback),'Gifts','/collections/gifts/gifts-for-newborns']] },
      { slug:'kids-baby-girls', name:'Baby Girls (3-36 months)', sortOrder:2, description:"Baby for baby girls.", heroImage1:I.kids,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.kids,P(I.kids),'Baby Girls','/collections/kids/kids-baby-girls'],['video',V1,P(I.kids),'Dresses','/collections/kids/kids-baby-girls'],['image',I.fallback,P(I.fallback),'Accessories','/collections/kids/kids-baby-girls'],['image',I.fallback,P(I.fallback),'Celebrations','/collections/kids/kids-baby-girls']] },
      { slug:'kids-baby-boys',  name:'Baby Boys (3-36 months)',  sortOrder:3, description:"Baby for baby boys.",  heroImage1:I.kids,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.kids,P(I.kids),'Baby Boys','/collections/kids/kids-baby-boys'],['video',V1,P(I.kids),'T-Shirts','/collections/kids/kids-baby-boys'],['image',I.fallback,P(I.fallback),'Accessories','/collections/kids/kids-baby-boys'],['image',I.fallback,P(I.fallback),'New In','/collections/kids']] },
      { slug:'kids-girls',      name:'Girls (4-12 years)',       sortOrder:4, description:"Baby for girls.",      heroImage1:I.kids,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.kids,P(I.kids),'Girls 4-12','/collections/kids/kids-girls'],['video',V1,P(I.kids),'Dresses','/collections/kids/kids-girls'],['image',I.fallback,P(I.fallback),'Accessories','/collections/kids/kids-girls'],['image',I.fallback,P(I.fallback),'New In','/collections/kids']] },
      { slug:'kids-boys',       name:'Boys (4-12 years)',        sortOrder:5, description:"Baby for boys.",       heroImage1:I.kids,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.kids,P(I.kids),'Boys 4-12','/collections/kids/kids-boys'],['video',V1,P(I.kids),'T-Shirts','/collections/kids/kids-boys'],['image',I.fallback,P(I.fallback),'Accessories','/collections/kids/kids-boys'],['image',I.fallback,P(I.fallback),'New In','/collections/kids']] },
    ],
  },

  // ════════════════════════════════════════════════════════════════
  // 8. MAISON DIOR
  // ════════════════════════════════════════════════════════════════
  {
    slug:'home', name:'Maison', sortOrder:8,
    description:"Maison - tableware, candles, stationery and linens.",
    heroImage1:I.home, heroImage2:I.fallback, heroVideo1:V1, heroVideo2:V2,
    mc:[
      ['image', I.home,    P(I.home),    'Maison',   '/collections/home'],
      ['video', V1,        P(I.home),    'Tableware',     '/collections/home/home-tableware'],
      ['image', I.fallback,P(I.fallback),'Candles',       '/collections/home/home-candles'],
      ['image', I.fallback,P(I.fallback),'Stationery',    '/collections/home/home-stationery'],
    ],
    children:[
      { slug:'home-tableware',  name:'Tableware',          sortOrder:1, description:"tableware.",   heroImage1:I.home,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.home,P(I.home),'Tableware','/collections/home/home-tableware'],['video',V1,P(I.home),'Plates','/collections/home/home-tableware'],['image',I.fallback,P(I.fallback),'Glasses','/collections/home/home-tableware'],['image',I.fallback,P(I.fallback),'New In','/collections/home']] },
      { slug:'home-decor',      name:'Decorative Objects', sortOrder:2, description:"decor.",        heroImage1:I.home,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.home,P(I.home),'Decor','/collections/home/home-decor'],['video',V1,P(I.home),'Objects','/collections/home/home-decor'],['image',I.fallback,P(I.fallback),'Frames','/collections/home/home-decor'],['image',I.fallback,P(I.fallback),'New In','/collections/home']] },
      { slug:'home-stationery', name:'Stationery',         sortOrder:3, description:"stationery.",   heroImage1:I.home,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.home,P(I.home),'Stationery','/collections/home/home-stationery'],['video',V1,P(I.home),'Notebooks','/collections/home/home-stationery'],['image',I.fallback,P(I.fallback),'Pens','/collections/home/home-stationery'],['image',I.fallback,P(I.fallback),'New In','/collections/home']] },
      { slug:'home-candles',    name:'Candles & Perfumes', sortOrder:4, description:"home candles.", heroImage1:I.home,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.home,P(I.home),'Candles','/collections/home/home-candles'],['video',V1,P(I.home),'Home Fragrances','/collections/home/home-candles'],['image',I.fallback,P(I.fallback),'Diffusers','/collections/home/home-candles'],['image',I.fallback,P(I.fallback),'New In','/collections/home']] },
      { slug:'home-linens',     name:'Linens',             sortOrder:5, description:"linens.",        heroImage1:I.home,heroImage2:I.fallback,heroVideo1:V1,heroVideo2:V2, mc:[['image',I.home,P(I.home),'Linens','/collections/home/home-linens'],['video',V1,P(I.home),'Bedding','/collections/home/home-linens'],['image',I.fallback,P(I.fallback),'Bath','/collections/home/home-linens'],['image',I.fallback,P(I.fallback),'New In','/collections/home']] },
    ],
  },
]

// ── Recursive upsert ────────────────────────────────────────────────────────
async function upsert(cat: C, parentId: string | null) {
  const mc = mcFields(cat.mc)
  const data = {
    name: cat.name, slug: cat.slug, description: cat.description,
    sortOrder: cat.sortOrder, parentId,
    heroImage1: cat.heroImage1, heroImage2: cat.heroImage2,
    heroVideo1: cat.heroVideo1, heroVideo2: cat.heroVideo2,
    ...mc,
  }
  const existing = await db.category.findUnique({ where: { slug: cat.slug } })
  let id: string
  if (existing) {
    await db.category.update({ where: { id: existing.id }, data })
    id = existing.id
    process.stdout.write('u')
  } else {
    const c = await db.category.create({ data })
    id = c.id
    process.stdout.write('.')
  }
  if (cat.children) {
    for (const child of cat.children) await upsert(child, id)
  }
  return id
}

// ── Products ────────────────────────────────────────────────────────────────
async function seedProducts() {
  const get = (s: string) => db.category.findUnique({ where: { slug: s } })
  const [wBags, wRtw, wShoes, wAcc, wJwl, wSlg, mBags, mRtw, mShoes, mAcc] =
    await Promise.all(['women-bags','women-ready-to-wear','women-shoes','women-accessories',
      'women-jewellery','women-small-leather-goods','men-bags','men-ready-to-wear',
      'men-shoes','men-accessories'].map(get))

  const products = [
    { name:'Lady Bag', slug:'lady-dior-bag-medium-black', desc:'The Lady bag - a true icon of the House, crafted in supple lambskin with Cannage topstitching and golden metal charms.', price:3800, catId:wBags!.id, gender:'WOMEN' as const, featured:true,  isNew:false, imgs:['https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80','https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80'], vars:[{sku:'LDB-BLK',color:'Black',size:null as string|null,stock:12},{sku:'LDB-BEI',color:'Beige',size:null as string|null,stock:8}] },
    { name:'Saddle Bag', slug:'dior-saddle-bag-oblique', desc:'The iconic Saddle bag in Oblique jacquard canvas with signature CD buckle.', price:2950, catId:wBags!.id, gender:'WOMEN' as const, featured:true,  isNew:true,  imgs:['https://images.unsplash.com/photo-1591410928122-97e5a07f1fe8?w=800&q=80'], vars:[{sku:'DSB-BLU',color:'Blue Oblique',size:null as string|null,stock:7}] },
    { name:'Bar Jacket', slug:'bar-jacket-wool-ivory', desc:'The cornerstone of the 1947 New Look silhouette, crafted in ivory wool with a sharply defined waist.', price:5600, catId:wRtw!.id, gender:'WOMEN' as const, featured:true,  isNew:false, imgs:['https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=800&q=80'], vars:[{sku:'BJ-36',size:'36',color:'Ivory',stock:5},{sku:'BJ-38',size:'38',color:'Ivory',stock:4}] },
    { name:'JAdior Slingback Pump', slug:'jadior-slingback-pump-nude', desc:'Nude suede slingback pump with 6.5cm heel and signature ribbon at the ankle.', price:780, catId:wShoes!.id, gender:'WOMEN' as const, featured:true,  isNew:false, imgs:['https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&q=80'], vars:[{sku:'JSP-37',size:'37',color:'Nude',stock:8},{sku:'JSP-38',size:'38',color:'Nude',stock:6}] },
    { name:'Oblique Silk Scarf', slug:'oblique-silk-scarf-90', desc:'90x90cm silk twill carre in the iconic Oblique motif with hand-rolled edges.', price:480, catId:wAcc!.id, gender:'WOMEN' as const, featured:true,  isNew:false, imgs:['https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=800&q=80'], vars:[{sku:'SLK-BLK',color:'Black',size:null as string|null,stock:15}] },
    { name:'Tribales Earrings', slug:'dior-tribales-earrings-gold', desc:'Iconic asymmetric earrings with white resin pearl and gold-finish metal star.', price:350, catId:wJwl!.id, gender:'WOMEN' as const, featured:false, isNew:true,  imgs:['https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=800&q=80'], vars:[{sku:'TRB-GLD',color:'Gold',size:null as string|null,stock:20}] },
    { name:'Diorama Card Holder', slug:'diorama-card-holder-black', desc:'Black grained calfskin card holder with four slots and gold-tone lettering.', price:290, catId:wSlg!.id, gender:'WOMEN' as const, featured:false, isNew:false, imgs:['https://images.unsplash.com/photo-1627123424574-724758594e93?w=800&q=80'], vars:[{sku:'DCH-BLK',color:'Black',size:null as string|null,stock:30}] },
    { name:'DiorWay Sneaker', slug:'diorway-sneaker-white', desc:'Technical mesh upper with calfskin overlays on a chunky translucent sole.', price:890, catId:wShoes!.id, gender:'WOMEN' as const, featured:false, isNew:true,  imgs:['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80'], vars:[{sku:'DWS-38',size:'38',color:'White',stock:6}] },
    { name:'Explorer Backpack', slug:'dior-explorer-backpack-oblique', desc:'Oblique jacquard canvas backpack with calfskin trimmings and CD hardware.', price:2150, catId:mBags!.id, gender:'MEN' as const, featured:true,  isNew:false, imgs:['https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80'], vars:[{sku:'EBP-OBL',color:'Oblique',size:null as string|null,stock:10}] },
    { name:'Oblique Slim-Fit Trousers', slug:'oblique-slim-fit-trousers', desc:'Tailored in Oblique jacquard with slim silhouette and side adjustor.', price:1450, catId:mRtw!.id, gender:'MEN' as const, featured:true,  isNew:true,  imgs:['https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=800&q=80'], vars:[{sku:'OST-46',size:'46',color:'Beige',stock:6}] },
    { name:'B23 High-Top Sneaker', slug:'b23-high-top-sneaker-oblique', desc:'Oblique canvas upper with calfskin reinforcements on a vulcanised sole.', price:1050, catId:mShoes!.id, gender:'MEN' as const, featured:true,  isNew:false, imgs:['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80'], vars:[{sku:'B23-42',size:'42',color:'Oblique',stock:8}] },
    { name:'Oblique Sunglasses', slug:'dior-oblique-sunglasses-men', desc:'Bold rectangular Oblique acetate frames with dark UV400 lenses.', price:360, catId:mAcc!.id, gender:'MEN' as const, featured:false, isNew:false, imgs:['https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&q=80'], vars:[{sku:'SNG-OBL',color:'Oblique',size:null as string|null,stock:18}] },
  ]

  let created = 0
  for (const p of products) {
    if (await db.product.findUnique({ where: { slug: p.slug } })) { process.stdout.write('s'); continue }
    await db.product.create({
      data: {
        name:p.name, slug:p.slug, description:p.desc, price:p.price,
        categoryId:p.catId, gender:p.gender, featured:p.featured, isNew:p.isNew,
        images:   { create: p.imgs.map((url,i) => ({ url, position:i })) },
        variants: { create: p.vars.map(v => ({ sku:v.sku, color:v.color??null, size:v.size??null, stock:v.stock })) },
      },
    })
    process.stdout.write('+')
    created++
  }
  return created
}

// ── Main ────────────────────────────────────────────────────────────────────
async function main() {
  console.log('Seeding categories...')
  for (const cat of TREE) await upsert(cat, null)
  const total = await db.category.count()
  console.log(`\nCategories in DB: ${total}`)

  console.log('Seeding products...')
  const n = await seedProducts()
  console.log(`\nProducts created: ${n}`)
  console.log('Done.')
}

main().catch(e => { console.error(e); process.exit(1) }).finally(() => db.$disconnect())
