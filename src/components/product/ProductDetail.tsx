'use client'

import { trField } from '@/i18n/fields'
import { useState } from 'react'
import Link from 'next/link'
import { translateColor } from '@/lib/color-translations'
import { ProductGallery } from './ProductGallery'
import { WishlistButton } from './WishlistButton'
import { ProductAccordion } from './ProductAccordion'
import { SizeGuide } from './SizeGuide'
import { StarRating } from './StarRating'
import { useCartStore } from '@/store/cart'
import { useExchangeRate } from '@/hooks/useExchangeRate'
import { COMMERCE } from '@/lib/osri-commerce'
import type { Dictionary } from '@/i18n/dictionaries'
import { pick4 } from '@/i18n/pick'

interface ProductImage { id: string; url: string; alt: string | null; color: string | null; position: number; videoUrl?: string | null }
interface Variant { id: string; size: string | null; color: string | null; stock: number; price: number | null }
interface Product {
  id: string; name: string; slug: string; price: number; compareAt: number | null
  description: string; descriptionEs: string | null
  gender: string | null
  accordionDetails: string | null; accordionDetailsEs: string | null
  accordionShipping: string | null; accordionShippingEs: string | null
  accordionPayment: string | null; accordionPaymentEs: string | null
  images: ProductImage[]; variants: Variant[]
}
export interface ProductMeta { avg: number; reviews: number; sold: number; featured: boolean; siteName: string }

const Chevron = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
)

export function ProductDetail({ product, initialColor, lang, dict, initialInWishlist = false, initialWishlistColor = null, meta }: {
  product: Product; initialColor?: string; lang: string; dict: Dictionary['product']
  initialInWishlist?: boolean; initialWishlistColor?: string | null; meta: ProductMeta
}) {
  const es = lang === 'es'
  const colors = [...new Set(product.variants.map(v => v.color).filter(Boolean))] as string[]
  const sizes = [...new Set(product.variants.map(v => v.size).filter(Boolean))] as string[]

  // Stock y precio viven en la variante producto+talle+color: toda busqueda debe coincidir en los tres.
  const hasSizes = sizes.length > 0
  const findVariant = (color: string, size: string) =>
    product.variants.find(v => v.color === color && (hasSizes ? v.size === size : true))
  const stockFor = (color: string, size: string) => findVariant(color, size)?.stock ?? 0
  const colorHasStock = (color: string) =>
    hasSizes ? sizes.some(size => stockFor(color, size) > 0) : stockFor(color, '') > 0

  const initialSelectedColor = (initialColor && colors.includes(initialColor)) ? initialColor : (colors[0] ?? '')
  const [selectedColor, setSelectedColor] = useState(initialSelectedColor)
  const firstAvailableSize = sizes.find(size => stockFor(initialSelectedColor, size) > 0) ?? sizes[0] ?? ''
  const [selectedSize, setSelectedSize] = useState(firstAvailableSize)
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)

  const addItem = useCartStore(s => s.addItem)
  const { formatLocalized } = useExchangeRate(lang)

  // Coincidencia estricta: nunca se vende otra variante con stock y precio ajenos.
  const variant = findVariant(selectedColor, selectedSize)
  const stock = variant?.stock ?? 0
  const inStock = stock > 0
  const price = variant?.price ?? product.price
  const off = product.compareAt && product.compareAt > price ? Math.round((1 - price / product.compareAt) * 100) : 0
  const lowStock = inStock && stock <= COMMERCE.lowStockAt
  const maxQty = Math.max(1, Math.min(10, stock))
  const safeQty = Math.min(qty, maxQty)

  const imageFor = (color: string) =>
    product.images.filter(i => i.color === color && !i.videoUrl).sort((a, b) => a.position - b.position)[0]?.url
    ?? product.images.find(i => i.color === color)?.url ?? null

  const handleAddToCart = () => {
    const colorImage = product.images.filter(i => i.color === selectedColor && !i.videoUrl).sort((a, b) => a.position - b.position)[0] ?? product.images[0]
    addItem({ productId: product.id, variantId: variant?.id, name: product.name, price, image: colorImage?.url ?? '', slug: product.slug, color: selectedColor, size: selectedSize, quantity: safeQty })
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  const ctaLabel = added ? dict.added : inStock ? (lowStock ? (pick4(lang, `¡AGREGAR, QUEDAN ${stock}!`, `ADD, ONLY ${stock} LEFT!`, `AJOUTER, IL EN RESTE ${stock} !`, `AGGIUNGI, ne restano ${stock}!`)) : dict.addToBag) : dict.unavailable
  const ctaClass = added ? 'bg-green-700' : inStock ? 'bg-[#ff6a00] hover:bg-[#e85f00]' : 'cursor-not-allowed bg-dior-gray-300'
  const t = {
    freeShip: pick4(lang, 'Envío gratis', 'Free shipping', 'Livraison gratuite', 'Spedizione gratuita'),
    freeShipAll: pick4(lang, 'Envío gratis en todos los pedidos', 'Free shipping on all orders', 'Livraison gratuite sur toutes les commandes', 'Spedizione gratuita su tutti gli ordini'),
    delivery: pick4(lang, 'Entrega', 'Delivery', 'Livraison', 'Consegna'),
    days: pick4(lang, 'días hábiles', 'business days', 'jours ouvrés', 'giorni lavorativi'),
    store: pick4(lang, 'Tienda oficial', 'Official Store', 'Boutique officielle', 'Negozio ufficiale'),
    quality: pick4(lang, 'Garantía de calidad', 'Quality assurance', 'Garantie qualité', 'Garanzia di qualità'),
    soldBy: pick4(lang, 'Vendido por', 'Sold by', 'Vendu par', 'Venduto da'),
    best: pick4(lang, 'Más vendido', 'Best Seller', 'Meilleure vente', 'Più venduto'),
    popular: pick4(lang, 'Popular', 'Popular', 'Populaire', 'Popolare'),
    sold: pick4(lang, 'vendidos', 'sold', 'vendus', 'venduti'),
    reviews: pick4(lang, 'reseñas', 'reviews', 'avis', 'recensioni'),
    qty: pick4(lang, 'Cant.', 'Qty', 'Qté', 'Qtà'),
    safe: pick4(lang, 'Pagos seguros · Privacidad protegida', 'Safe payments · Secure privacy', 'Paiements sécurisés · Confidentialité protégée', 'Pagamenti sicuri · Privacy protetta'),
    guarantee: pick4(lang, 'Garantía del pedido', 'Order guarantee', 'Garantie de commande', 'Garanzia sull\'ordine'),
    freeReturns: pick4(lang, 'Devolución gratis', 'Free returns', 'Retours gratuits', 'Resi gratuiti'),
    returnDays: pick4(lang, `${COMMERCE.returnDays} días para devolver`, `${COMMERCE.returnDays}-day returns`, `${COMMERCE.returnDays} jours pour retourner`, `Reso entro ${COMMERCE.returnDays} giorni`),
    damaged: pick4(lang, 'Devolución si llega dañado', 'Return if item damaged', 'Retour si l\'article arrive endommagé', 'Reso se l\'articolo arriva danneggiato'),
    left: pick4(lang, `QUEDAN ${stock}`, `ONLY ${stock} LEFT`, `PLUS QUE ${stock}`, `SOLO ${stock} DISPONIBILI`),
  }
  const showTag = meta.sold > 0  // meta.featured = está entre los más vendidos (ver la ficha del producto)

  return (
    <>
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-5 px-3 py-3 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-8 md:px-6 md:py-5 lg:gap-12">
        <ProductGallery images={product.images} colors={colors} selectedColor={selectedColor} onColorChange={c => { setSelectedColor(c) }} lang={lang} />

        <div className="flex min-w-0 flex-col">
          {/* Titulo y etiquetas */}
          <h1 className="text-[17px] font-semibold leading-snug text-dior-black md:text-[19px]">
            {COMMERCE.freeShipping && (
              <span className="mr-2 inline-block rounded-[3px] bg-[#0a8a3a] px-1.5 py-[1px] align-middle text-[11px] font-bold text-white">{t.freeShip}</span>
            )}
            {product.name}
          </h1>

          {/* Anuncio destacado */}
          {COMMERCE.officialStore && (
            <Link href={`/${lang}`} className="mt-3 flex items-center justify-between rounded-[4px] bg-gradient-to-r from-[#2c2018] to-[#5b4132] px-3 py-2.5 text-[13px] font-semibold text-white">
              <span className="truncate">{meta.siteName} {t.store} · {t.quality}</span>
              <Chevron />
            </Link>
          )}

          {/* Vendedor y calificacion */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
            <span className="text-dior-gray-600">{t.soldBy} <strong className="text-dior-black">{meta.siteName}</strong></span>
            {meta.reviews > 0 && (
              <a href="#reviews" className="flex items-center gap-1.5 hover:underline">
                <span className="text-dior-gray-700">{meta.avg.toFixed(1)}</span>
                <StarRating rating={meta.avg} size="sm" />
                <span className="text-dior-gray-500">({meta.reviews} {t.reviews})</span>
              </a>
            )}
          </div>

          {showTag && (
            <p className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-[3px] bg-[#fdf1e3] px-2 py-1 text-[12px] font-semibold text-[#8a4b00]">
              <span>{meta.featured ? t.best : t.popular}</span>
              {meta.sold > 0 && <span className="font-normal">| {meta.sold}+ {t.sold}</span>}
            </p>
          )}

          {/* Precio */}
          <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            {product.compareAt && product.compareAt > price && (
              <span className="text-[14px] text-dior-gray-400 line-through">{formatLocalized(product.compareAt)}</span>
            )}
            <span className="text-[30px] font-extrabold leading-none text-[#fa3e25]">{formatLocalized(price)}</span>
            {off > 0 && <span className="rounded-[3px] border border-[#ff6a00] px-1.5 py-[1px] text-[12px] font-bold text-[#ff6a00]">{off}% OFF</span>}
          </div>
          {lowStock && (
            <p className="mt-2 inline-flex w-fit rounded-[3px] bg-[#ff6a00] px-2 py-[2px] text-[11px] font-bold text-white">{t.left}</p>
          )}

          {/* Color */}
          {colors.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-[13px] text-dior-gray-600">{dict.colour}: <span className="font-semibold text-dior-black">{translateColor(selectedColor, lang)}</span></p>
              <div className="flex flex-wrap gap-2">
                {colors.map(color => {
                  const available = colorHasStock(color)
                  const selected = selectedColor === color
                  const img = imageFor(color)
                  return (
                    <button key={color} type="button" disabled={!available}
                      onClick={() => {
                        if (!available) return
                        setSelectedColor(color)
                        setSelectedSize(sizes.find(size => stockFor(color, size) > 0) ?? sizes[0] ?? '')
                        setQty(1)
                      }}
                      aria-label={`${translateColor(color, lang)}${available ? '' : ` — ${dict.outOfStock}`}`}
                      className={`w-[72px] overflow-hidden rounded-[4px] border-2 bg-white text-center transition-colors ${selected ? 'border-dior-black' : 'border-dior-gray-200 hover:border-dior-gray-400'} ${available ? '' : 'cursor-not-allowed opacity-40'}`}>
                      <span className="relative block bg-dior-gray-100" style={{ aspectRatio: '3/4' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {img && <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                      </span>
                      <span className="block truncate px-1 py-1 text-[11px] leading-tight">{translateColor(color, lang)}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Talle */}
          {sizes.length > 0 && sizes[0] !== 'ONE SIZE' && (
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[13px] text-dior-gray-600">{dict.size}: <span className="font-semibold text-dior-black">{selectedSize}</span></p>
                <SizeGuide lang={lang} gender={product.gender ?? 'WOMEN'} sizes={sizes} />
              </div>
              <div className="flex flex-wrap gap-2">
                {sizes.map(size => {
                  const avail = stockFor(selectedColor, size) > 0
                  return (
                    <button key={size} type="button" disabled={!avail} onClick={() => { if (avail) { setSelectedSize(size); setQty(1) } }}
                      className={`h-8 min-w-[44px] rounded-full border px-3 text-[13px] transition-colors ${
                        selectedSize === size ? 'border-dior-black bg-dior-black font-semibold text-white'
                        : avail ? 'border-dior-gray-400 text-dior-black hover:border-dior-black'
                        : 'cursor-not-allowed border-dior-gray-200 text-dior-gray-300 line-through'}`}>
                      {size}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
          {sizes[0] === 'ONE SIZE' && (
            <div className="mt-5">
              <p className="mb-2 text-[13px] text-dior-gray-600">{dict.size}</p>
              <span className="inline-flex h-8 items-center rounded-full border border-dior-black px-4 text-[13px]">{dict.oneSize}</span>
            </div>
          )}

          {/* Cantidad */}
          {inStock && (
            <div className="mt-5 flex items-center gap-3">
              <label htmlFor="osri-qty" className="text-[13px] font-semibold">{t.qty}</label>
              <select id="osri-qty" value={safeQty} onChange={e => setQty(Number(e.target.value))}
                className="h-9 rounded-[4px] border border-dior-gray-300 bg-white px-3 text-[13px] outline-none focus:border-dior-black">
                {Array.from({ length: maxQty }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          )}
          {!inStock && <p className="mt-4 text-[13px] font-semibold text-red-500">{dict.outOfStock}</p>}

          {/* Boton principal */}
          <div className="mt-5 flex items-center gap-3">
            <button type="button" onClick={handleAddToCart} disabled={!inStock}
              className={`h-12 flex-1 rounded-full px-6 text-[15px] font-bold uppercase text-white transition-colors ${ctaClass}`}>
              {ctaLabel}
            </button>
            <WishlistButton productId={product.id} initialInWishlist={initialInWishlist} initialWishlistColor={initialWishlistColor} lang={lang} color={selectedColor} />
          </div>

          {/* Envio, pagos y garantia */}
          <div className="mt-6 space-y-3 text-[13px]">
            {COMMERCE.freeShipping && (
              <p className="flex items-center gap-2 font-semibold text-[#0a8a3a]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M3 5h11v9h-1.2a2.8 2.8 0 0 0-5.6 0H5.5V5zM14 8h4l3 3.5V14h-1a2.8 2.8 0 0 0-5.6 0H14V8zM10 14.5a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6zM17.5 14.5a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6z" /></svg>
                {t.freeShipAll} <Chevron />
              </p>
            )}
            <p className="pl-6 text-dior-gray-600">{t.delivery}: {COMMERCE.deliveryMinDays}-{COMMERCE.deliveryMaxDays} {t.days}</p>
            {COMMERCE.safePayments && (
              <p className="flex items-center gap-2 font-semibold">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#0a8a3a"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3zm-1.2 14-3.3-3.3 1.4-1.4 1.9 1.9 4.4-4.4 1.4 1.4-5.8 5.8z" /></svg>
                {t.safe}
              </p>
            )}
            <p className="flex items-center gap-2 font-semibold">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0a8a3a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="3" width="14" height="18" rx="2" /><path d="m9 12 2 2 4-4" /></svg>
              {t.guarantee} <Chevron />
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {COMMERCE.returnDays > 0 && <span className="rounded-[3px] border border-[#0a8a3a] px-1.5 py-[2px] text-[11px] font-semibold text-[#0a8a3a]">{t.freeReturns}</span>}
              {COMMERCE.returnDays > 0 && <span className="rounded-[3px] border border-[#0a8a3a] px-1.5 py-[2px] text-[11px] font-semibold text-[#0a8a3a]">{t.returnDays}</span>}
              <span className="rounded-[3px] border border-[#0a8a3a] px-1.5 py-[2px] text-[11px] font-semibold text-[#0a8a3a]">{t.damaged}</span>
            </div>
          </div>

          <div className="mt-6">
            <ProductAccordion
              lang={lang}
              description={product.description}
              details={trField<string | null>(product, 'accordionDetails', lang) ?? null}
              shipping={trField<string | null>(product, 'accordionShipping', lang) ?? null}
              payment={trField<string | null>(product, 'accordionPayment', lang) ?? null}
            />
          </div>
        </div>
      </div>

      {/* Barra fija inferior (celular) */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-dior-gray-200 bg-white px-3 py-2 md:hidden">
        <div className="min-w-0">
          <p className="text-[20px] font-extrabold leading-none text-[#fa3e25]">{formatLocalized(price)}</p>
          {off > 0 && <p className="mt-0.5 text-[11px] font-bold text-[#ff6a00]">{off}% OFF</p>}
        </div>
        <button type="button" onClick={handleAddToCart} disabled={!inStock}
          className={`h-11 flex-1 rounded-full px-4 text-[14px] font-bold uppercase text-white ${ctaClass}`}>
          {ctaLabel}
        </button>
      </div>
    </>
  )
}
