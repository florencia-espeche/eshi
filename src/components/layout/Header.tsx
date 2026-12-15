'use client'

import { useSiteName } from '@/components/SiteNameProvider'
import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useParams } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import { useCartStore } from '@/store/cart'
import { useMounted } from '@/hooks/useMounted'

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
interface NavItem  { label: string; href: string }
interface NavGroup { title: string; items: NavItem[]; highlights?: NavItem[] }

// Each panel card - image or video
interface MediaCard {
  type:    'image' | 'video'
  src:     string
  poster?: string   // video only
  label:   string
  href:    string
}

interface NavRoot {
  id:          string
  label:       string
  href?:       string
  explore?:    NavItem          // "Explore …" link at top of depth-1
  flat?:       NavItem[]        // flat list (no sub-groups)
  groups?:     NavGroup[]       // drill-down groups
  highlights?: NavItem[]        // root-level highlights (shown below groups)
  // 2×2 grid cards for right panel (1-4 cards)
  cards?:      MediaCard[]
  // cards shown when a specific group is active (keyed by group title)
  groupCards?: Record<string, MediaCard[]>
}

// ─────────────────────────────────────────────────────────────────────────────
// NAV DATA - exact structure from dior.com/en_gb/fashion
// ─────────────────────────────────────────────────────────────────────────────
const NAV: NavRoot[] = [
  // ── GIFTS ──────────────────────────────────────────────────────────────────
  {
    id: 'gifts', label: 'Gifts',
    flat: [
      { label: 'Explore Gifts',            href: '/collections/gifts' },
      { label: 'Gifts for Her',             href: '/collections/gifts/for-her' },
      { label: 'Little Luxuries for Her',   href: '/collections/gifts/little-luxuries-her' },
      { label: 'Gifts for Him',             href: '/collections/gifts/for-him' },
      { label: 'Little Luxuries for Him',   href: '/collections/gifts/little-luxuries-him' },
      { label: 'Gifts for Kids',            href: '/collections/gifts/for-kids' },
      { label: 'Gifts for Newborns',        href: '/collections/gifts/for-newborns' },
      { label: 'Gifts for the Home',        href: '/collections/gifts/for-the-home' },
    ],
    cards: [
      { type: 'image', src: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&q=85', label: 'Gifts for Her', href: '/collections/gifts/for-her' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1490114538077-0a7f8cb49891?w=600&q=85', label: 'Gifts for Him', href: '/collections/gifts/for-him' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1555252333-9f8e92e65df9?w=600&q=85', label: 'Gifts for Kids', href: '/collections/gifts/for-kids' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=600&q=85', label: 'Gifts for the Home', href: '/collections/gifts/for-the-home' },
    ],
  },

  // ── WHAT'S NEW ─────────────────────────────────────────────────────────────
  {
    id: 'new', label: "What's New",
    flat: [
      { label: 'For Her',         href: '/collections/women/new' },
      { label: 'For Him',         href: '/collections/men/new' },
      { label: 'For Kids & Baby', href: '/collections/kids/new' },
      { label: 'For the Home',    href: '/collections/home/new' },
    ],
    cards: [
      { type: 'video', src: 'https://www.w3schools.com/html/mov_bbb.mp4', poster: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=600&q=85', label: "What's New for Her", href: '/collections/women/new' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1490114538077-0a7f8cb49891?w=600&q=85', label: "What's New for Him", href: '/collections/men/new' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1555252333-9f8e92e65df9?w=600&q=85', label: 'For Kids & Baby', href: '/collections/kids/new' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=600&q=85', label: 'For the Home', href: '/collections/home/new' },
    ],
  },

  // ── WOMEN'S FASHION ────────────────────────────────────────────────────────
  {
    id: 'women', label: "Women's Fashion",
    explore: { label: "Explore Women's Fashion", href: '/collections/women' },
    highlights: [
      { label: 'Fall 2026 Collection',      href: '/collections/women/fall-2026' },
      { label: 'The Book Cover Collection', href: '/collections/women/book-covers' },
      { label: 'Dior Cigale',               href: '/collections/women/bags/dior-cigale' },
    ],
    // Default cards (depth-1, no group selected) - matches screenshot exactly:
    // top-left: video "Fall 2026", top-right: image "Dioriviera"
    // bottom-left: image "The Book Cover Collection", bottom-right: video "Dior Ribbon Sneakers"
    cards: [
      { type: 'video', src: 'https://www.w3schools.com/html/mov_bbb.mp4', poster: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=600&q=85', label: 'Fall 2026', href: '/collections/women/fall-2026' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?w=600&q=85', label: 'Dioriviera', href: '/collections/women/dioriviera' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600&q=85', label: 'The Book Cover Collection', href: '/collections/women/book-covers' },
      { type: 'video', src: 'https://www.w3schools.com/html/mov_bbb.mp4', poster: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&q=85', label: 'Dior Ribbon Sneakers', href: '/collections/women/shoes/sneakers' },
    ],
    groups: [
      {
        title: 'Ready-To-Wear',
        items: [
          { label: 'All Ready-To-Wear',        href: '/collections/women/ready-to-wear' },
          { label: 'Shirts',                   href: '/collections/women/ready-to-wear/shirts' },
          { label: 'Tops & T-Shirts',          href: '/collections/women/ready-to-wear/tops' },
          { label: 'Sweaters & Cardigans',     href: '/collections/women/ready-to-wear/sweaters' },
          { label: 'Jackets',                  href: '/collections/women/ready-to-wear/jackets' },
          { label: 'Dresses',                  href: '/collections/women/ready-to-wear/dresses' },
          { label: 'Skirts',                   href: '/collections/women/ready-to-wear/skirts' },
          { label: 'Denim',                    href: '/collections/women/ready-to-wear/denim' },
          { label: 'Pants & Shorts',           href: '/collections/women/ready-to-wear/trousers' },
          { label: 'Coats',                    href: '/collections/women/ready-to-wear/coats' },
          { label: 'Swimsuits',                href: '/collections/women/ready-to-wear/swimsuits' },
        ],
      },
      {
        title: 'Bags',
        items: [
          { label: 'All Bags',                 href: '/collections/women/bags' },
          { label: 'Handbags',                 href: '/collections/women/bags/handbags' },
          { label: 'Cross-body & Shoulder Bags', href: '/collections/women/bags/crossbody' },
          { label: 'Tote Bags',                href: '/collections/women/bags/totes' },
          { label: 'Bucket Bags',              href: '/collections/women/bags/bucket' },
          { label: 'Pouches',                  href: '/collections/women/bags/pouches' },
          { label: 'Mini Bags',                href: '/collections/women/bags/mini' },
          { label: 'Accessorize Your Bag',     href: '/collections/women/bags/accessories' },
        ],
        highlights: [
          { label: 'Bags By Line',             href: '/collections/bags/by-line' },
          { label: 'Key Rings and Bag Charms', href: '/collections/women/accessories/key-rings' },
        ],
      },
      {
        title: 'Small Leather Goods',
        items: [
          { label: 'All Small Leather Goods',  href: '/collections/women/small-leather-goods' },
          { label: 'Card Holders',             href: '/collections/women/small-leather-goods/card-holders' },
          { label: 'Wallets',                  href: '/collections/women/small-leather-goods/wallets' },
          { label: 'Pouches',                  href: '/collections/women/small-leather-goods/pouches' },
          { label: 'Tech Accessories',         href: '/collections/women/small-leather-goods/tech' },
        ],
      },
      {
        title: 'Accessories',
        items: [
          { label: 'All Accessories',          href: '/collections/women/accessories' },
          { label: 'Sunglasses and Glasses',   href: '/collections/women/accessories/sunglasses' },
          { label: 'Silk Scarves & Mitzah',    href: '/collections/women/accessories/scarves' },
          { label: 'Scarves & Shawls',         href: '/collections/women/accessories/shawls' },
          { label: 'Hats',                     href: '/collections/women/accessories/hats' },
          { label: 'Hair Accessories',         href: '/collections/women/accessories/hair' },
          { label: 'Belts',                    href: '/collections/women/accessories/belts' },
          { label: 'Key Rings and Bag Charms', href: '/collections/women/accessories/key-rings' },
        ],
      },
      {
        title: 'Fashion Jewelry',
        items: [
          { label: 'All Fashion Jewelry',      href: '/collections/women/jewellery' },
          { label: 'Earrings',                 href: '/collections/women/jewellery/earrings' },
          { label: 'Necklaces',                href: '/collections/women/jewellery/necklaces' },
          { label: 'Brooches',                 href: '/collections/women/jewellery/brooches' },
          { label: 'Bracelets',                href: '/collections/women/jewellery/bracelets' },
          { label: 'Rings',                    href: '/collections/women/jewellery/rings' },
        ],
        highlights: [
          { label: 'Gifts for Her',            href: '/collections/gifts/for-her' },
          { label: 'Dior Tribales',            href: '/collections/women/jewellery/tribales' },
        ],
      },
      {
        title: 'Shoes',
        items: [
          { label: 'All Shoes',                href: '/collections/women/shoes' },
          { label: 'Pumps',                    href: '/collections/women/shoes/pumps' },
          { label: 'Sandals, Slides & Espadrilles', href: '/collections/women/shoes/sandals' },
          { label: 'Loafers & Flat Shoes',     href: '/collections/women/shoes/loafers' },
          { label: 'Ballerinas',               href: '/collections/women/shoes/ballerinas' },
          { label: 'Sneakers',                 href: '/collections/women/shoes/sneakers' },
          { label: 'Boots',                    href: '/collections/women/shoes/boots' },
        ],
        highlights: [
          { label: 'Shoes By Line',            href: '/collections/women/shoes/by-line' },
        ],
      },
    ],
  },

  // ── MEN'S FASHION ──────────────────────────────────────────────────────────
  {
    id: 'men', label: "Men's Fashion",
    explore: { label: "Explore Men's Fashion", href: '/collections/men' },
    highlights: [
      { label: 'Summer 2026',                  href: '/collections/men/summer' },
      { label: "New Men's Wardrobe",           href: '/collections/men/essentials' },
    ],
    cards: [
      { type: 'video', src: 'https://www.w3schools.com/html/mov_bbb.mp4', poster: 'https://images.unsplash.com/photo-1490114538077-0a7f8cb49891?w=600&q=85', label: "Men's Fashion", href: '/collections/men' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=600&q=85', label: "Ready-To-Wear", href: '/collections/men/ready-to-wear' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&q=85', label: "Men's Bags", href: '/collections/men/bags' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=85', label: "Men's Shoes", href: '/collections/men/shoes' },
    ],
    groups: [
      {
        title: 'Ready-To-Wear',
        items: [
          { label: 'All Ready-To-Wear',        href: '/collections/men/ready-to-wear' },
          { label: 'T-Shirts & Polos',         href: '/collections/men/ready-to-wear/tshirts' },
          { label: 'Shirts',                   href: '/collections/men/ready-to-wear/shirts' },
          { label: 'Knitwear & Sweaters',      href: '/collections/men/ready-to-wear/knitwear' },
          { label: 'Pants & Shorts',           href: '/collections/men/ready-to-wear/trousers' },
          { label: 'Denim',                    href: '/collections/men/ready-to-wear/denim' },
          { label: 'Outerwear',                href: '/collections/men/ready-to-wear/outerwear' },
          { label: 'Jackets',                  href: '/collections/men/ready-to-wear/jackets' },
          { label: 'Leather',                  href: '/collections/men/ready-to-wear/leather' },
        ],
      },
      {
        title: 'Bags',
        items: [
          { label: 'All Bags',                 href: '/collections/men/bags' },
          { label: 'Cross-body & Shoulder Bags', href: '/collections/men/bags/crossbody' },
          { label: 'Backpacks',                href: '/collections/men/bags/backpacks' },
          { label: 'Small Bags',               href: '/collections/men/bags/small' },
          { label: 'Tote Bags',                href: '/collections/men/bags/totes' },
          { label: 'Travel Bags & Accessories', href: '/collections/men/bags/travel' },
          { label: 'Briefcases',               href: '/collections/men/bags/briefcases' },
        ],
        highlights: [{ label: "Men's Bags by Line", href: '/collections/men/bags/by-line' }],
      },
      {
        title: 'Small Leather Goods',
        items: [
          { label: 'All Small Leather Goods',  href: '/collections/men/small-leather-goods' },
          { label: 'Card Holders',             href: '/collections/men/small-leather-goods/card-holders' },
          { label: 'Compact Wallets',          href: '/collections/men/small-leather-goods/compact-wallets' },
          { label: 'Long Wallets',             href: '/collections/men/small-leather-goods/long-wallets' },
          { label: 'Pouches',                  href: '/collections/men/small-leather-goods/pouches' },
          { label: 'Key Rings & Bag Charms',   href: '/collections/men/accessories/key-rings' },
          { label: 'Tech Accessories',         href: '/collections/men/small-leather-goods/tech' },
        ],
      },
      {
        title: 'Accessories',
        items: [
          { label: 'All Accessories',          href: '/collections/men/accessories' },
          { label: 'Fashion Jewelry & Cufflinks', href: '/collections/men/accessories/jewelry' },
          { label: 'Silver Jewelry',           href: '/collections/men/accessories/silver-jewelry' },
          { label: 'Belts',                    href: '/collections/men/accessories/belts' },
          { label: 'Sunglasses',               href: '/collections/men/accessories/sunglasses' },
          { label: 'Ties & Pocket Squares',    href: '/collections/men/accessories/ties' },
          { label: 'Scarves',                  href: '/collections/men/accessories/scarves' },
          { label: 'Hats',                     href: '/collections/men/accessories/hats' },
          { label: 'Socks',                    href: '/collections/men/accessories/socks' },
          { label: 'Key Rings & Bag Charms',   href: '/collections/men/accessories/key-rings' },
          { label: 'Lifestyle Accessories',    href: '/collections/men/accessories/lifestyle' },
          { label: 'Tech Accessories',         href: '/collections/men/accessories/tech' },
        ],
        highlights: [
          { label: 'Accessorize Your Bag',     href: '/collections/men/bags/accessories' },
          { label: 'Make Your Own Belt',       href: '/collections/men/accessories/make-belt' },
        ],
      },
      {
        title: 'Shoes',
        items: [
          { label: 'All Shoes',                href: '/collections/men/shoes' },
          { label: 'Sneakers',                 href: '/collections/men/shoes/sneakers' },
          { label: 'Sandals',                  href: '/collections/men/shoes/sandals' },
          { label: 'Loafers',                  href: '/collections/men/shoes/loafers' },
          { label: 'Lace-up Shoes',            href: '/collections/men/shoes/lace-up' },
          { label: 'Boots & Ankle Boots',      href: '/collections/men/shoes/boots' },
        ],
        highlights: [{ label: 'Sneakers by Line', href: '/collections/men/shoes/sneakers-by-line' }],
      },
    ],
  },

  // ── BAGS ───────────────────────────────────────────────────────────────────
  {
    id: 'bags', label: 'Bags',
    explore: { label: 'Explore Bags', href: '/collections/bags' },
    highlights: [
      { label: 'Dior Lady Art',              href: '/collections/bags/lady-art' },
      { label: 'Dior Bow Bag',               href: '/collections/women/bags/dior-bow' },
      { label: 'Dior Jett Bag',              href: '/collections/men/bags/dior-jett' },
      { label: 'The Book Cover Collection',  href: '/collections/bags/book-cover' },
    ],
    cards: [
      { type: 'image', src: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600&q=85', label: "Women's Bags", href: '/collections/women/bags' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600&q=85', label: 'Lady Dior', href: '/collections/women/bags/lady-dior' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&q=85', label: "Men's Bags", href: '/collections/men/bags' },
      { type: 'video', src: 'https://www.w3schools.com/html/mov_bbb.mp4', poster: 'https://images.unsplash.com/photo-1591410928122-97e5a07f1fe8?w=600&q=85', label: 'Dior Crunchy', href: '/collections/women/bags/dior-crunchy' },
    ],
    groups: [
      {
        title: "Women's Bags by Category",
        items: [
          { label: 'All Bags',               href: '/collections/women/bags' },
          { label: 'Handbags',               href: '/collections/women/bags/handbags' },
          { label: 'Cross-body & Shoulder Bags', href: '/collections/women/bags/crossbody' },
          { label: 'Tote Bags',              href: '/collections/women/bags/totes' },
          { label: 'Bucket Bags',            href: '/collections/women/bags/bucket' },
          { label: 'Pouches',                href: '/collections/women/bags/pouches' },
          { label: 'Mini Bags',              href: '/collections/women/bags/mini' },
          { label: 'Accessorize Your Bag',   href: '/collections/women/bags/accessories' },
        ],
      },
      {
        title: "Women's Bags by Line",
        items: [
          { label: 'Discover All Lines',     href: '/collections/bags/womens-by-line' },
          { label: 'Dior Bow',               href: '/collections/women/bags/dior-bow' },
          { label: 'Dior Toujours',          href: '/collections/women/bags/dior-toujours' },
          { label: 'Diorly',                 href: '/collections/women/bags/diorly' },
          { label: 'Dior Book Tote',         href: '/collections/women/bags/book-tote' },
          { label: 'Saddle',                 href: '/collections/women/bags/saddle' },
          { label: 'Lady D-Joy',             href: '/collections/bags/lady-d-joy' },
          { label: 'Lady Dior',              href: '/collections/women/bags/lady-dior' },
          { label: 'Dior Cigale',            href: '/collections/women/bags/dior-cigale' },
          { label: 'D-Journey',              href: '/collections/women/bags/d-journey' },
          { label: 'Dior Bobby',             href: '/collections/women/bags/dior-bobby' },
          { label: 'Dior Caro',              href: '/collections/women/bags/dior-caro' },
          { label: '30 Montaigne',           href: '/collections/women/bags/30-montaigne' },
        ],
      },
      {
        title: "Men's Bags by Category",
        items: [
          { label: 'All Bags',               href: '/collections/men/bags' },
          { label: 'Cross-body & Shoulder Bags', href: '/collections/men/bags/crossbody' },
          { label: 'Backpacks',              href: '/collections/men/bags/backpacks' },
          { label: 'Small Bags',             href: '/collections/men/bags/small' },
          { label: 'Tote Bags',              href: '/collections/men/bags/totes' },
          { label: 'Travel Bags',            href: '/collections/men/bags/travel' },
          { label: 'Briefcases',             href: '/collections/men/bags/briefcases' },
        ],
      },
      {
        title: "Men's Bags by Line",
        items: [
          { label: 'Discover All Lines',     href: '/collections/bags/mens-by-line' },
          { label: 'Dior Jett',              href: '/collections/men/bags/dior-jett' },
          { label: 'Dior Book Tote',         href: '/collections/men/bags/book-tote' },
          { label: 'Dior Normandie',         href: '/collections/men/bags/dior-normandie' },
          { label: 'Dior Rider',             href: '/collections/men/bags/dior-rider' },
          { label: 'Saddle',                 href: '/collections/men/bags/saddle' },
          { label: 'Dior Hit The Road',      href: '/collections/men/bags/hit-the-road' },
        ],
      },
    ],
  },

  // ── JEWELRY & TIMEPIECES ───────────────────────────────────────────────────
  {
    id: 'jewelry', label: 'Jewelry & Timepieces',
    explore: { label: 'Explore Jewelry & Timepieces', href: '/collections/jewelry' },
    highlights: [
      { label: 'Rose des Vents',          href: '/collections/jewelry/rose-des-vents' },
      { label: 'Story Of An Icon',        href: '/collections/jewelry/story-of-an-icon' },
    ],
    cards: [
      { type: 'image', src: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600&q=85', label: 'Fine Jewelry', href: '/collections/jewelry' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=600&q=85', label: 'Rose des Vents', href: '/collections/jewelry/rose-des-vents' },
      { type: 'video', src: 'https://www.w3schools.com/html/mov_bbb.mp4', poster: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&q=85', label: 'Timepieces', href: '/collections/timepieces' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=600&q=85', label: 'High Jewelry', href: '/collections/jewelry/high-jewelry' },
    ],
    groups: [
      {
        title: 'Jewelry',
        items: [
          { label: 'All Jewelry',        href: '/collections/jewelry' },
          { label: 'Jewelry By Line',    href: '/collections/jewelry/by-line' },
          { label: 'Earrings',           href: '/collections/jewelry/earrings' },
          { label: 'Necklaces',          href: '/collections/jewelry/necklaces' },
          { label: 'Bracelets',          href: '/collections/jewelry/bracelets' },
          { label: 'Rings',              href: '/collections/jewelry/rings' },
        ],
        highlights: [
          { label: 'Rose des Vents',     href: '/collections/jewelry/rose-des-vents' },
          { label: 'My Dior',            href: '/collections/jewelry/my-dior' },
          { label: 'La Rose Dior',       href: '/collections/jewelry/la-rose-dior' },
          { label: 'GEM DIOR',           href: '/collections/jewelry/gem-dior' },
        ],
      },
      {
        title: 'Timepieces',
        items: [
          { label: 'All Timepieces',     href: '/collections/timepieces' },
          { label: 'Straps',             href: '/collections/timepieces/straps' },
          { label: 'High Timepieces',    href: '/collections/timepieces/high' },
        ],
        highlights: [
          { label: 'La D de Dior',       href: '/collections/timepieces/la-d-de-dior' },
          { label: 'Chiffre Rouge',      href: '/collections/timepieces/chiffre-rouge' },
          { label: 'Dior Grand Bal',     href: '/collections/timepieces/grand-bal' },
        ],
      },
      {
        title: 'High Jewelry',
        items: [
          { label: 'High Jewelry',       href: '/collections/jewelry/high-jewelry' },
          { label: 'Dior Icons',         href: '/collections/jewelry/icons' },
          { label: 'Victoire de Castellane', href: '/collections/jewelry/victoire-de-castellane' },
        ],
      },
    ],
  },

  // ── KIDS & BABY ────────────────────────────────────────────────────────────
  {
    id: 'kids', label: 'Kids & Baby',
    explore: { label: 'Explore Kids & Baby', href: '/collections/kids' },
    cards: [
      { type: 'image', src: 'https://images.unsplash.com/photo-1555252333-9f8e92e65df9?w=600&q=85', label: 'Baby & Kids', href: '/collections/kids' },
      { type: 'video', src: 'https://www.w3schools.com/html/mov_bbb.mp4', poster: 'https://images.unsplash.com/photo-1555252333-9f8e92e65df9?w=600&q=85', label: "What's New for Kids", href: '/collections/kids/new' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=600&q=85', label: 'Gifts for Newborns', href: '/collections/gifts/for-newborns' },
      { type: 'image', src: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&q=85', label: 'Dior Baby Gift List', href: '/collections/kids/gift-list' },
    ],
    groups: [
      {
        title: 'Gifts',
        items: [
          { label: 'Gifts for Kids',       href: '/collections/gifts/for-kids' },
          { label: 'Gifts for Newborns',   href: '/collections/gifts/for-newborns' },
          { label: 'Dior Baby Gift List',  href: '/collections/kids/gift-list' },
        ],
      },
      {
        title: 'Newborn (1-36 months)',
        items: [
          { label: 'All Products',         href: '/collections/kids/newborn' },
          { label: 'Pyjamas & Bodysuits',  href: '/collections/kids/newborn/pyjamas' },
          { label: 'Booties & First Steps', href: '/collections/kids/newborn/booties' },
          { label: 'Baby Items & Cuddly Toys', href: '/collections/kids/newborn/toys' },
          { label: 'Newborn Sets',         href: '/collections/kids/newborn/sets' },
          { label: 'Changing Bags',        href: '/collections/kids/newborn/changing-bags' },
          { label: 'The Baby Dior Stroller', href: '/collections/kids/newborn/stroller' },
          { label: 'Skincare For Babies',  href: '/collections/kids/newborn/skincare' },
        ],
      },
      {
        title: 'Baby Girls (3-36 months)',
        items: [
          { label: 'All Products',         href: '/collections/kids/baby-girls' },
          { label: 'Dresses & Jumpsuits',  href: '/collections/kids/baby-girls/dresses' },
          { label: 'T-shirts & Blouses',   href: '/collections/kids/baby-girls/tops' },
          { label: 'Sweaters',             href: '/collections/kids/baby-girls/sweaters' },
          { label: 'Jackets & Coats',      href: '/collections/kids/baby-girls/jackets' },
          { label: 'Pants & Shorts',       href: '/collections/kids/baby-girls/trousers' },
          { label: 'Accessories',          href: '/collections/kids/baby-girls/accessories' },
          { label: 'Shoes',                href: '/collections/kids/baby-girls/shoes' },
        ],
        highlights: [
          { label: 'Celebrations',         href: '/collections/kids/baby-girls/celebrations' },
          { label: 'Dior Essentials',      href: '/collections/kids/baby-girls/essentials' },
        ],
      },
      {
        title: 'Baby Boys (3-36 months)',
        items: [
          { label: 'All Products',         href: '/collections/kids/baby-boys' },
          { label: 'T-shirts',             href: '/collections/kids/baby-boys/tshirts' },
          { label: 'Sweaters',             href: '/collections/kids/baby-boys/sweaters' },
          { label: 'Jackets & Coats',      href: '/collections/kids/baby-boys/jackets' },
          { label: 'Pants & Shorts',       href: '/collections/kids/baby-boys/trousers' },
          { label: 'Accessories',          href: '/collections/kids/baby-boys/accessories' },
          { label: 'Shoes',                href: '/collections/kids/baby-boys/shoes' },
        ],
      },
      {
        title: 'Girls (4-12 years)',
        items: [
          { label: 'All Products',         href: '/collections/kids/girls' },
          { label: 'Dresses',              href: '/collections/kids/girls/dresses' },
          { label: 'T-shirts & Blouses',   href: '/collections/kids/girls/tops' },
          { label: 'Sweaters',             href: '/collections/kids/girls/sweaters' },
          { label: 'Jackets & Coats',      href: '/collections/kids/girls/jackets' },
          { label: 'Pants & Skirts',       href: '/collections/kids/girls/trousers' },
          { label: 'Accessories',          href: '/collections/kids/girls/accessories' },
          { label: 'Shoes',                href: '/collections/kids/girls/shoes' },
        ],
      },
      {
        title: 'Boys (4-12 years)',
        items: [
          { label: 'All Products',         href: '/collections/kids/boys' },
          { label: 'T-shirts & Polo Shirts', href: '/collections/kids/boys/tshirts' },
          { label: 'Sweaters',             href: '/collections/kids/boys/sweaters' },
          { label: 'Jackets & Coats',      href: '/collections/kids/boys/jackets' },
          { label: 'Pants & Shorts',       href: '/collections/kids/boys/trousers' },
          { label: 'Accessories',          href: '/collections/kids/boys/accessories' },
          { label: 'Shoes',                href: '/collections/kids/boys/shoes' },
        ],
      },
    ],
  },
]

// ─────────────────────────────────────────────────────────────────────────────
// VIDEO CARD component - muted autoplay with pause button
// ─────────────────────────────────────────────────────────────────────────────
function VideoCard({ card, onClose }: { card: MediaCard; onClose: () => void }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    v.play().catch(() => {})
    const onP  = () => setPaused(true)
    const onPl = () => setPaused(false)
    v.addEventListener('pause', onP)
    v.addEventListener('play', onPl)
    return () => { v.removeEventListener('pause', onP); v.removeEventListener('play', onPl) }
  }, [card.src])

  const toggle = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation()
    paused ? ref.current?.play() : ref.current?.pause()
  }

  return (
    <Link href={card.href} onClick={onClose} className="relative block w-full h-full overflow-hidden group">
      <video ref={ref} src={card.src} poster={card.poster}
        autoPlay muted loop playsInline
        className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
      {/* Pause/play button - bottom left */}
      <button onClick={toggle} aria-label={paused ? 'Play' : 'Pause'}
        className="absolute bottom-3 left-3 w-7 h-7 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center hover:bg-white/35 transition-colors z-10">
        {paused
          ? <svg width="8" height="9" viewBox="0 0 8 9" fill="white"><polygon points="1,0.5 7.5,4.5 1,8.5"/></svg>
          : <svg width="7" height="8" viewBox="0 0 7 8" fill="white"><rect x="0.5" y="0.5" width="2" height="7" rx="0.4"/><rect x="4" y="0.5" width="2" height="7" rx="0.4"/></svg>
        }
      </button>
      {/* Label - bottom right, underlined */}
      <span className="absolute bottom-3 right-3 font-body text-white text-[12px] font-medium underline underline-offset-2 decoration-white/60 group-hover:decoration-white transition-all leading-tight max-w-[120px] text-right">
        {card.label}
      </span>
    </Link>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// IMAGE CARD component
// ─────────────────────────────────────────────────────────────────────────────
function ImgCard({ card, onClose }: { card: MediaCard; onClose: () => void }) {
  return (
    <Link href={card.href} onClick={onClose} className="relative block w-full h-full overflow-hidden group">
      <Image src={card.src} alt={card.label} fill
        className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.04]"
        sizes="200px" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
      <span className="absolute bottom-3 right-3 font-body text-white text-[12px] font-medium underline underline-offset-2 decoration-white/60 group-hover:decoration-white transition-all leading-tight max-w-[120px] text-right">
        {card.label}
      </span>
    </Link>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 2x2 GRID PANEL - exact layout from screenshot
// ─────────────────────────────────────────────────────────────────────────────
function MediaGrid({ cards, onClose }: { cards: MediaCard[]; onClose: () => void }) {
  // Always render 2×2 grid. Fill with placeholders if < 4 cards.
  const c = [...cards]
  while (c.length < 4) c.push(null as any)

  return (
    <div className="w-full h-full grid grid-cols-2 grid-rows-2 gap-[3px] bg-dior-gray-100">
      {c.slice(0, 4).map((card, i) => {
        if (!card) return <div key={i} className="bg-dior-gray-50" />
        return (
          <div key={i} className="relative overflow-hidden">
            {card.type === 'video'
              ? <VideoCard card={card} onClose={onClose} />
              : <ImgCard   card={card} onClose={onClose} />
            }
          </div>
        )
      })}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// SLIDE animation wrapper
// ─────────────────────────────────────────────────────────────────────────────
let _animKey = 0
function Slide({ children, dir }: { children: React.ReactNode; dir: 'r' | 'l' }) {
  const k = ++_animKey
  return (
    <div key={k} className="flex-1 overflow-y-auto overscroll-contain py-2"
      style={{ animation: `hdrSlide${dir === 'r' ? 'R' : 'L'} 0.22s cubic-bezier(0.16,1,0.3,1) both` }}>
      {children}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN HEADER
// ─────────────────────────────────────────────────────────────────────────────
export function Header() {
  const siteName = useSiteName()
  const lang = (useParams()?.lang as string | undefined) ?? 'en'
  const [open,  setOpen]  = useState(false)
  const [depth, setDepth] = useState(0)
  const [dir,   setDir]   = useState<'r' | 'l'>('r')
  const [root,  setRoot]  = useState<NavRoot | null>(null)
  const [group, setGroup] = useState<NavGroup | null>(null)
  const [srch,  setSrch]  = useState(false)
  const [query, setQuery] = useState('')

  const mounted    = useMounted()
  const itemCount  = useCartStore(s => s.itemCount())
  const toggleCart = useCartStore(s => s.toggleCart)
  const { data: session } = useSession()

  // ESC closes everything
  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); setSrch(false) } }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [])

  // Scroll lock
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  const closeAll = useCallback(() => { setOpen(false); setDepth(0); setRoot(null); setGroup(null) }, [])
  const goBack   = useCallback(() => {
    setDir('l')
    if (depth === 2) { setGroup(null); setDepth(1) }
    else             { setRoot(null);  setDepth(0) }
  }, [depth])
  const goRoot  = useCallback((r: NavRoot)  => { setDir('r'); setRoot(r);  setGroup(null); setDepth(1) }, [])
  const goGroup = useCallback((g: NavGroup) => { setDir('r'); setGroup(g);                setDepth(2) }, [])

  // Which cards to show - always root cards (they don't change per group, matching Dior)
  const activeCards = root?.cards ?? null
  const backLabel   = depth === 2 ? group?.title : root?.label

  // ── Panel dimensions ── responsive
  // Desktop: 820px wide (left 380px + right flex)
  // Mobile: full width, no right panel
  const PANEL_W = 'min(820px, calc(100vw - 32px))'

  return (
    <>
      <style>{`
        @keyframes hdrSlideR { from{transform:translateX(10px);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes hdrSlideL { from{transform:translateX(-10px);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes hdrFade   { from{opacity:0} to{opacity:1} }
        @keyframes hdrPanel  { from{opacity:0;transform:translateY(-4px)} to{opacity:1;transform:translateY(0)} }
      `}</style>

      {/* ══ TOP BAR ══════════════════════════════════════════════════════════ */}
      <header className="sticky top-0 z-40 bg-white border-b border-dior-gray-200"
        style={{ height: '56px' }}>
        <div className="relative flex items-center justify-between h-full px-4 sm:px-6 md:px-8">

          {/* Hamburger ↔ X */}
          <button
            onClick={() => open ? closeAll() : setOpen(true)}
            className="flex flex-col justify-center gap-[5px] w-8 h-8 shrink-0 z-10"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}>
            <span className={`block h-px bg-dior-black transition-all duration-300 origin-center ${open ? 'rotate-45 translate-y-[7px] w-5' : 'w-5'}`} />
            <span className={`block h-px bg-dior-black transition-all duration-300 ${open ? 'opacity-0 w-5' : 'w-[14px]'}`} />
            <span className={`block h-px bg-dior-black transition-all duration-300 origin-center ${open ? '-rotate-45 -translate-y-[7px] w-5' : 'w-5'}`} />
          </button>

          {/* Logo - always centered */}
          <Link href="/" onClick={closeAll}
            className="absolute left-1/2 -translate-x-1/2 font-display text-lg sm:text-xl tracking-[0.4em] text-dior-black hover:opacity-70 transition-opacity select-none">
            {siteName}
          </Link>

          {/* Right icons */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Search */}
            <button onClick={() => { setSrch(v => !v); closeAll() }} aria-label="Search"
              className="p-1 text-dior-gray-600 hover:text-dior-black transition-colors">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
            </button>

            {/* Account */}
            {session ? (
              <div className="relative group">
                <Link href="/account" className="p-1 text-dior-gray-600 hover:text-dior-black transition-colors block">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                  </svg>
                </Link>
                <div className="absolute right-0 top-full pt-2 hidden group-hover:block z-50">
                  <div className="bg-white border border-dior-gray-200 shadow-sm py-1 min-w-[180px]">
                    <Link href="/account"          className="block px-5 py-2.5 label-dior text-[9px] hover:bg-dior-gray-50">My Account</Link>
                    <Link href="/account/orders"   className="block px-5 py-2.5 label-dior text-[9px] hover:bg-dior-gray-50">My Orders</Link>
                    <Link href="/account/wishlist" className="block px-5 py-2.5 label-dior text-[9px] hover:bg-dior-gray-50">Wishlist</Link>
                    <button onClick={() => signOut({ redirect: false }).then(() => { window.location.href = `/${lang}/` })} className="block w-full text-left px-5 py-2.5 label-dior text-[9px] hover:bg-dior-gray-50">Sign Out</button>
                  </div>
                </div>
              </div>
            ) : (
              <Link href="/auth/login" className="p-1 text-dior-gray-600 hover:text-dior-black transition-colors">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                </svg>
              </Link>
            )}

            {/* Cart */}
            <button onClick={toggleCart}
              className="relative p-1 text-dior-gray-600 hover:text-dior-black transition-colors">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 0 1-8 0"/>
              </svg>
              {mounted && itemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-[14px] h-[14px] bg-dior-black text-white text-[8px] flex items-center justify-center rounded-full leading-none">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Search bar */}
        {srch && (
          <div className="absolute top-full left-0 right-0 bg-white border-b border-dior-gray-200 z-50 shadow-sm"
            style={{ animation: 'hdrSlideR 0.25s ease both' }}>
            <div className="max-w-2xl mx-auto px-6 py-5 flex items-center gap-4">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-dior-gray-400 shrink-0">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
              <input autoFocus type="text" value={query} onChange={e => setQuery(e.target.value)}
                placeholder="Search for a product, a collection..."
                className="flex-1 outline-none font-body text-sm text-dior-black placeholder-dior-gray-300 bg-transparent"/>
              <button onClick={() => { setSrch(false); setQuery('') }}
                className="label-dior text-[9px] text-dior-gray-400 hover:text-dior-black transition-colors tracking-[0.2em] shrink-0">
                CLOSE
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ══ BACKDROP ═════════════════════════════════════════════════════════ */}
      {open && (
        <div className="fixed inset-0 z-30"
          style={{ top: '56px', background: 'rgba(60,58,55,0.5)', animation: 'hdrFade 0.25s ease both' }}
          onClick={closeAll} />
      )}

      {/* ══ FLOATING PANEL ═══════════════════════════════════════════════════ */}
      {open && (
        <div
          className="fixed z-40"
          style={{
            top:       '56px',
            left:      '16px',
            width:     PANEL_W,
            animation: 'hdrPanel 0.28s cubic-bezier(0.16,1,0.3,1) both',
          }}
        >
          <div className="flex overflow-hidden bg-white"
            style={{
              borderRadius: '12px',
              boxShadow:    '0 8px 48px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.06)',
              // Max height: leave room at bottom
              maxHeight:    'calc(100vh - 80px)',
            }}>

            {/* ── LEFT PANEL ──────────────────────────────────────────────── */}
            <div className="flex flex-col bg-white shrink-0 overflow-hidden"
              style={{ width: 'min(400px, 55vw)', minWidth: '280px' }}>

              {/* Header row: Close or Back */}
              <div className="flex items-center shrink-0 px-6" style={{ height: '52px' }}>
                {depth === 0 ? (
                  <button onClick={closeAll} className="flex items-center gap-2.5 group">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-dior-black">
                      <path d="M18 6 6 18M6 6l12 12"/>
                    </svg>
                    <span className="font-body text-[13px] text-dior-black group-hover:text-dior-gray-500 transition-colors">Close</span>
                  </button>
                ) : (
                  <button onClick={goBack} className="flex items-center gap-2.5 group">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-dior-black">
                      <path d="m15 18-6-6 6-6"/>
                    </svg>
                    <span className="font-body text-[13px] text-dior-black font-medium group-hover:text-dior-gray-500 transition-colors truncate" style={{ maxWidth: '320px' }}>
                      {backLabel}
                    </span>
                  </button>
                )}
              </div>
              {/* Separator */}
              <div className="h-px bg-dior-gray-200 mx-6 shrink-0" />

              {/* ── DEPTH 0: Root nav ── */}
              {depth === 0 && (
                <Slide dir={dir}>
                  <ul className="py-1.5">
                    {NAV.map(item => (
                      <li key={item.id}>
                        <button onClick={() => goRoot(item)}
                          className="w-full flex items-center justify-between px-6 py-[11px] hover:bg-dior-gray-50 transition-colors group text-left">
                          <span className="font-body text-[14px] text-dior-black group-hover:text-dior-gray-500 transition-colors">
                            {item.label}
                          </span>
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-dior-gray-400 shrink-0">
                            <path d="m9 18 6-6-6-6"/>
                          </svg>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {/* Account links at bottom */}
                  <div className="mx-6 mt-4 pt-4 border-t border-dior-gray-200 pb-4 space-y-0">
                    {session ? (
                      <>
                        <Link href="/account"          onClick={closeAll} className="block py-1.5 label-dior text-[9px] text-dior-gray-500 hover:text-dior-black transition-colors">My Account</Link>
                        <Link href="/account/orders"   onClick={closeAll} className="block py-1.5 label-dior text-[9px] text-dior-gray-500 hover:text-dior-black transition-colors">My Orders</Link>
                        <Link href="/account/wishlist" onClick={closeAll} className="block py-1.5 label-dior text-[9px] text-dior-gray-500 hover:text-dior-black transition-colors">Wishlist</Link>
                        <button onClick={() => { signOut({ redirect: false }).then(() => { window.location.href = `/${lang}/` }); closeAll() }} className="block py-1.5 label-dior text-[9px] text-dior-gray-500 hover:text-dior-black transition-colors">Sign Out</button>
                      </>
                    ) : (
                      <>
                        <Link href="/auth/login"    onClick={closeAll} className="block py-1.5 label-dior text-[9px] text-dior-gray-500 hover:text-dior-black transition-colors">Sign In</Link>
                        <Link href="/auth/register" onClick={closeAll} className="block py-1.5 label-dior text-[9px] text-dior-gray-500 hover:text-dior-black transition-colors">Create Account</Link>
                      </>
                    )}
                  </div>
                </Slide>
              )}

              {/* ── DEPTH 1: Groups of selected root ── */}
              {depth === 1 && root && (
                <Slide dir={dir}>
                  {/* Explore link */}
                  {root.explore && (
                    <Link href={root.explore.href} onClick={closeAll}
                      className="flex items-center px-6 py-[11px] font-body text-[14px] text-dior-black hover:bg-dior-gray-50 hover:text-dior-gray-500 transition-colors">
                      {root.explore.label}
                    </Link>
                  )}

                  {/* Flat list (Gifts, What's New) */}
                  {root.flat && (
                    <ul>
                      {root.flat.map(item => (
                        <li key={item.label}>
                          <Link href={item.href} onClick={closeAll}
                            className="flex items-center px-6 py-[11px] font-body text-[14px] text-dior-black hover:bg-dior-gray-50 hover:text-dior-gray-500 transition-colors">
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Sub-groups with › arrow */}
                  {root.groups && (
                    <ul>
                      {root.groups.map(g => (
                        <li key={g.title}>
                          <button onClick={() => goGroup(g)}
                            className="w-full flex items-center justify-between px-6 py-[11px] hover:bg-dior-gray-50 transition-colors group text-left">
                            <span className="font-body text-[14px] text-dior-black group-hover:text-dior-gray-500 transition-colors">
                              {g.title}
                            </span>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-dior-gray-400 shrink-0">
                              <path d="m9 18 6-6-6-6"/>
                            </svg>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Root-level highlights */}
                  {root.highlights && (
                    <div className="mx-6 mt-3 pt-4 border-t border-dior-gray-200 pb-4">
                      <p className="label-dior text-[8px] text-dior-gray-400 mb-3 tracking-[0.3em]">Highlights</p>
                      {root.highlights.map(h => (
                        <Link key={h.label} href={h.href} onClick={closeAll}
                          className="block py-1.5 font-body text-[13px] text-dior-gray-600 hover:text-dior-black transition-colors">
                          {h.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </Slide>
              )}

              {/* ── DEPTH 2: Items of selected group ── */}
              {depth === 2 && group && (
                <Slide dir={dir}>
                  <ul>
                    {group.items.map(item => (
                      <li key={item.label}>
                        <Link href={item.href} onClick={closeAll}
                          className="flex items-center px-6 py-[11px] font-body text-[14px] text-dior-black hover:bg-dior-gray-50 hover:text-dior-gray-500 transition-colors">
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {group.highlights && (
                    <div className="mx-6 mt-3 pt-4 border-t border-dior-gray-200 pb-4">
                      <p className="label-dior text-[8px] text-dior-gray-400 mb-3 tracking-[0.3em]">Highlights</p>
                      {group.highlights.map(h => (
                        <Link key={h.label} href={h.href} onClick={closeAll}
                          className="block py-1.5 font-body text-[13px] text-dior-gray-600 hover:text-dior-black transition-colors">
                          {h.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </Slide>
              )}
            </div>

            {/* ── RIGHT PANEL: 2x2 media grid ─────────────────────────────── */}
            {/* Hidden on mobile (<640px), visible on sm+ */}
            {activeCards && activeCards.length > 0 && (
              <div
                className="hidden sm:block flex-1 overflow-hidden"
                style={{
                  borderRadius: '0 12px 12px 0',
                  opacity:      depth > 0 ? 1 : 0,
                  transition:   'opacity 0.3s ease',
                  // minimum size so the grid looks good
                  minWidth:     '320px',
                }}>
                <MediaGrid cards={activeCards} onClose={closeAll} />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
