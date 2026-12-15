'use client'

import { useCartStore } from '@/store/cart'
import { useMounted } from '@/hooks/useMounted'
import { translateColor } from '@/lib/color-translations'
import { useFormatPrice } from '@/hooks/useFormatPrice'
import { useExchangeRate } from '@/hooks/useExchangeRate'
import Link from 'next/link'
import Image from 'next/image'
import { useParams } from 'next/navigation'
import type { Dictionary } from '@/i18n/dictionaries'

export function CartDrawer({ dict }: { dict: Dictionary['cart'] }) {
  const formatPrice = useFormatPrice()
  const { items, isOpen, closeCart, removeItem, updateQuantity, subtotal } = useCartStore()
  const mounted = useMounted()
  const params  = useParams()
  const lang    = (params?.lang as string) ?? 'en'
  const { formatLocalized } = useExchangeRate(lang)

  if (!mounted || !isOpen) return null

  return (
    <>
      <div className="cart-overlay" onClick={closeCart}/>
      <div className="cart-drawer flex flex-col">

        <div className="flex items-center justify-between px-8 py-6 border-b border-dior-gray-200">
          <h2 className="font-display text-xl tracking-[0.1em] font-light">{dict.title}</h2>
          <button onClick={closeCart} className="p-1 text-dior-gray-500 hover:text-dior-black transition-colors">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-6 px-8 text-center">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 0 1-8 0"/>
              </svg>
              <div>
                <p className="font-display text-lg font-light text-dior-gray-700">{dict.empty}</p>
                <p className="font-body text-xs text-dior-gray-400 mt-2">{dict.emptyDesc}</p>
              </div>
              <button onClick={closeCart} className="btn-dior text-xs px-8 py-3">{dict.continueShopping}</button>
            </div>
          ) : (
            <ul className="divide-y divide-dior-gray-100">
              {items.map(item => {
                const productUrl = `/${lang}/product/${item.slug}${item.color ? `?color=${encodeURIComponent(item.color)}` : ''}`
                return (
                  <li key={item.id} className="px-8 py-6 flex gap-5">
                    <Link href={productUrl} onClick={closeCart}
                      className="relative w-24 shrink-0 overflow-hidden bg-dior-cream block hover:opacity-80 transition-opacity"
                      style={{ aspectRatio: '3/4' }}>
                      <Image src={item.image} alt={item.name} fill className="object-cover" sizes="96px"/>
                    </Link>
                    <div className="flex-1 min-w-0">
                      <Link href={productUrl} onClick={closeCart}
                        className="font-display text-sm font-light text-dior-black hover:text-dior-gray-500 transition-colors line-clamp-2">
                        {item.name}
                      </Link>
                      <div className="mt-2 space-y-1">
                        {item.color && <p className="label-dior text-[9px] text-dior-gray-400">{dict.colour}: <span className="text-dior-black">{translateColor(item.color, lang)}</span></p>}
                        {item.size && item.size !== 'ONE SIZE' && <p className="label-dior text-[9px] text-dior-gray-400">{dict.size}: <span className="text-dior-black">{item.size}</span></p>}
                      </div>
                      <div className="flex items-center justify-between mt-4">
                        <div className="flex items-center border border-dior-gray-200">
                          <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="w-8 h-8 flex items-center justify-center text-dior-gray-500 hover:text-dior-black">-</button>
                          <span className="w-8 text-center font-body text-xs">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="w-8 h-8 flex items-center justify-center text-dior-gray-500 hover:text-dior-black">+</button>
                        </div>
                        <p className="font-body text-sm text-dior-black">{formatLocalized(item.price * item.quantity)}</p>
                      </div>
                    </div>
                    <button onClick={() => removeItem(item.id)} className="p-1 text-dior-gray-300 hover:text-dior-black self-start mt-0.5">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 6 6 18M6 6l12 12"/></svg>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-dior-gray-200 px-8 py-6 space-y-5 bg-white">
            <div className="flex items-center justify-between">
              <p className="label-dior text-[10px] text-dior-gray-500 tracking-[0.2em]">{dict.subtotal}</p>
              <p className="font-body text-sm font-medium text-dior-black">{formatLocalized(subtotal())}</p>
            </div>
            <p className="font-body text-[11px] text-dior-gray-400">{dict.shippingNote}</p>
            <Link href={`/${lang}/checkout`} onClick={closeCart} className="btn-dior w-full py-4 text-[11px]">{dict.checkout}</Link>
            <button onClick={closeCart} className="w-full label-dior text-[10px] text-dior-gray-500 hover:text-dior-black transition-colors py-1">{dict.continueShopping}</button>
          </div>
        )}
      </div>
    </>
  )
}
