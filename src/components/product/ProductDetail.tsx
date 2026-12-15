'use client'

import { useState } from 'react'
import { translateColor } from '@/lib/color-translations'
import { colorHex } from '@/lib/colors'
import { ProductGallery } from './ProductGallery'
import { WishlistButton } from './WishlistButton'
import { ProductAccordion } from './ProductAccordion'
import { SizeGuide } from './SizeGuide'
import { useCartStore } from '@/store/cart'
import { useExchangeRate } from '@/hooks/useExchangeRate'
import type { Dictionary } from '@/i18n/dictionaries'

interface ProductImage { id:string; url:string; alt:string|null; color:string|null; position:number }
interface Variant { id:string; size:string|null; color:string|null; stock:number; price:number|null }
interface Product {
  id:string; name:string; slug:string; price:number; compareAt:number|null
  description:string; descriptionEs:string|null
  gender:string|null
  accordionDetails:string|null;   accordionDetailsEs:string|null
  accordionShipping:string|null;  accordionShippingEs:string|null
  accordionPayment:string|null;   accordionPaymentEs:string|null
  images:ProductImage[]; variants:Variant[]
}

// El tono de cada color sale del catálogo de colores (@/lib/colors): más de 170 colores, no solo 9.

export function ProductDetail({ product, initialColor, lang, dict, initialInWishlist = false }: {
  product: Product; initialColor?: string; lang: string; dict: Dictionary['product']
  initialInWishlist?: boolean
}) {
  const colors = [...new Set(product.variants.map(v => v.color).filter(Boolean))] as string[]
  const sizes  = [...new Set(product.variants.map(v => v.size).filter(Boolean))]  as string[]

  // Stock and price live on the product+size+color variant, so every lookup
  // must match all three. Products without sizes (accessories, ONE SIZE)
  // carry a single variant per color, matched on colour alone.
  const hasSizes = sizes.length > 0
  const findVariant = (color: string, size: string) =>
    product.variants.find(v =>
      v.color === color && (hasSizes ? v.size === size : true)
    )

  /** Stock for one exact color+size combination. */
  const stockFor = (color: string, size: string) => findVariant(color, size)?.stock ?? 0

  /** True when a colour has stock in at least one size. */
  const colorHasStock = (color: string) =>
    hasSizes
      ? sizes.some(size => stockFor(color, size) > 0)
      : stockFor(color, '') > 0

  const [selectedColor, setSelectedColor] = useState(
    initialColor && colors.includes(initialColor) ? initialColor : (colors[0] ?? '')
  )
  // Default to the first size that actually has stock for the selected color,
  // falling back to the first size overall if none are in stock.
  const initialSelectedColor = (initialColor && colors.includes(initialColor)) ? initialColor : (colors[0] ?? '')
  const firstAvailableSize =
    sizes.find(size => stockFor(initialSelectedColor, size) > 0) ?? sizes[0] ?? ''
  const [selectedSize, setSelectedSize] = useState(firstAvailableSize)
  const [added, setAdded] = useState(false)

  const addItem = useCartStore(s => s.addItem)
  const { formatLocalized } = useExchangeRate(lang)

  // Strict match — no fallback to a different size, which would sell the
  // buyer a variant with unrelated stock and price.
  const variant = findVariant(selectedColor, selectedSize)

  const inStock = (variant?.stock ?? 0) > 0
  const price   = variant?.price ?? product.price

  const handleAddToCart = () => {
    const colorImage = product.images.filter(i => i.color === selectedColor).sort((a,b) => a.position - b.position)[0] ?? product.images[0]
    addItem({ productId:product.id, variantId:variant?.id, name:product.name, price, image:colorImage?.url ?? '', slug:product.slug, color:selectedColor, size:selectedSize })
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-0 md:gap-8 lg:gap-12 max-w-screen-2xl mx-auto px-6 md:px-10 lg:px-16 py-12 md:py-20">

      <ProductGallery images={product.images} colors={colors} selectedColor={selectedColor} onColorChange={c => { setSelectedColor(c) }} lang={lang}/>

      <div className="pt-6 md:pt-0 flex flex-col">
        <h1 className="font-display text-3xl md:text-4xl font-light text-dior-black mb-3 leading-tight">{product.name}</h1>
        <div className="flex items-baseline gap-4 mb-8">
          <span className="font-body text-lg text-dior-black">
            {formatLocalized(price)}
          </span>
          {product.compareAt && product.compareAt > price && (
            <span className="font-body text-sm text-dior-gray-400 line-through">
              {formatLocalized(product.compareAt)}
            </span>
          )}
        </div>

        {/* Color */}
        {colors.length > 0 && (
          <div className="mb-8">
            <p className="font-body text-[11px] tracking-[0.2em] uppercase text-dior-gray-500 mb-4">
              {dict.colour} - <span className="text-dior-black">{translateColor(selectedColor, lang)}</span>
            </p>
            <div className="flex gap-3">
              {colors.map(color => {
                const available = colorHasStock(color)
                const selected  = selectedColor === color
                return (
                  <button
                    key={color}
                    onClick={() => {
                      if (!available) return
                      setSelectedColor(color)
                      // Jump to the first in-stock size for the newly selected color
                      const availableForColor =
                        sizes.find(size => stockFor(color, size) > 0) ?? sizes[0] ?? ''
                      setSelectedSize(availableForColor)
                    }}
                    disabled={!available}
                    aria-label={`${translateColor(color, lang)}${available ? '' : ` — ${dict.outOfStock}`}`}
                    title={`${translateColor(color, lang)}${available ? '' : ` — ${dict.outOfStock}`}`}
                    className={`relative w-8 h-8 rounded-full border-2 transition-all ${
                      selected        ? 'border-dior-black scale-110'
                      : available     ? 'border-dior-gray-200 hover:border-dior-gray-400'
                                      : 'border-dior-gray-200 opacity-40 cursor-not-allowed'
                    }`}
                    style={{ background: colorHex(color) }}
                  >
                    {/* Diagonal strike marks a colour with no stock in any size */}
                    {!available && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        <span className="block w-full h-px bg-dior-gray-500 rotate-45" />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Size */}
        {sizes.length > 0 && sizes[0] !== 'ONE SIZE' && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <p className="font-body text-[11px] tracking-[0.2em] uppercase text-dior-gray-500">
                {dict.size} - <span className="text-dior-black">{selectedSize}</span>
              </p>
              <SizeGuide lang={lang} gender={product.gender ?? 'WOMEN'} sizes={sizes}/>
            </div>
            <div className="flex flex-wrap gap-2">
              {sizes.map(size => {
                const avail = stockFor(selectedColor, size) > 0
                return (
                  <button key={size} onClick={() => avail && setSelectedSize(size)} disabled={!avail}
                    className={`min-w-[52px] h-10 px-3 font-body text-[11px] tracking-[0.1em] border transition-all ${
                      selectedSize === size ? 'border-dior-black bg-dior-black text-white'
                      : avail ? 'border-dior-gray-300 text-dior-black hover:border-dior-black'
                      : 'border-dior-gray-200 text-dior-gray-300 cursor-not-allowed line-through'
                    }`}>
                    {size}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {sizes[0] === 'ONE SIZE' && (
          <div className="mb-8">
            <p className="font-body text-[11px] tracking-[0.2em] uppercase text-dior-gray-500 mb-3">{dict.size}</p>
            <div className="inline-flex items-center border border-dior-black px-4 h-10">
              <span className="font-body text-[11px] tracking-[0.1em]">{dict.oneSize}</span>
            </div>
          </div>
        )}

        {!inStock && <p className="font-body text-[11px] text-red-500 mb-4">{dict.outOfStock}</p>}

        <div className="flex gap-3 mb-4">
          <button onClick={handleAddToCart} disabled={!inStock}
            className={`flex-1 py-5 font-body text-[11px] tracking-[0.25em] uppercase transition-all ${
              added ? 'bg-green-700 text-white border border-green-700'
              : inStock ? 'bg-dior-black text-white border border-dior-black hover:bg-white hover:text-dior-black'
              : 'bg-dior-gray-100 text-dior-gray-400 border border-dior-gray-200 cursor-not-allowed'
            }`}>
            {added ? dict.added : inStock ? dict.addToBag : dict.unavailable}
          </button>
          <WishlistButton productId={product.id} initialInWishlist={initialInWishlist} lang={lang}/>
        </div>

        <div className="mt-6">
          <ProductAccordion
            lang={lang}
            description={product.description}
            descriptionEs={product.descriptionEs ?? null}
            details={(product as any).accordionDetails ?? null}
            detailsEs={(product as any).accordionDetailsEs ?? null}
            shipping={(product as any).accordionShipping ?? null}
            shippingEs={(product as any).accordionShippingEs ?? null}
            payment={(product as any).accordionPayment ?? null}
            paymentEs={(product as any).accordionPaymentEs ?? null}
          />
        </div>
      </div>
    </div>
  )
}
