'use client'
import { useCartStore } from '@/store/cart'
import { useMounted } from '@/hooks/useMounted'
import { useExchangeRate } from '@/hooks/useExchangeRate'
import { formatPrice } from '@/lib/utils'
import { usdToArs } from '@/lib/exchange-rate'
import Image from 'next/image'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { getDictionary } from '@/i18n/dictionaries'
import { isValidLocale } from '@/i18n/config'

export default function CartPage() {
  const { items, removeItem, updateQuantity, subtotal, clearCart } = useCartStore()
  const mounted = useMounted()
  const params  = useParams()
  const lang    = isValidLocale(params?.lang as string) ? (params?.lang as string) : 'en'
  const dict    = getDictionary(lang as any)
  const d       = dict.cart
  const l       = (p: string) => `/${lang}${p}`
  const { formatLocalized } = useExchangeRate(lang)

  if (!mounted) return <div className="overflow-x-hidden w-full min-h-screen bg-dior-cream"/>

  if (items.length === 0) return (
    <div className="min-h-screen bg-dior-cream flex flex-col items-center justify-center text-center px-6 py-20">
      <p className="font-display text-3xl font-light mb-4">{d.empty}</p>
      <p className="font-body text-sm text-dior-gray-500 mb-8">{d.emptyDesc}</p>
      <Link href={l('/collections')} className="btn-dior px-12 py-4 text-[11px]">{d.continueShopping}</Link>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#f9f8f6]">
      <div className="max-w-screen-lg mx-auto px-6 md:px-10 py-16">
        <h1 className="font-display text-4xl font-light mb-12">{d.title}</h1>
        <div className="grid md:grid-cols-3 gap-10">
          <div className="md:col-span-2 space-y-6">
            {items.map(item => (
              <div key={item.id} className="bg-white p-6 flex gap-5">
                <Link href={l(`/product/${item.slug}${item.color ? `?color=${item.color}` : ''}`)}>
                  <div className="relative w-24 shrink-0 bg-dior-cream" style={{ aspectRatio:'3/4' }}>
                    <Image src={item.image} alt={item.name} fill className="object-cover" sizes="96px"/>
                  </div>
                </Link>
                <div className="flex-1">
                  <p className="font-display text-base font-light mb-2">{item.name}</p>
                  {item.color && <p className="label-dior text-[9px] text-dior-gray-400">{d.colour}: <span className="text-dior-black">{item.color}</span></p>}
                  {item.size && item.size !== 'ONE SIZE' && <p className="label-dior text-[9px] text-dior-gray-400">{d.size}: <span className="text-dior-black">{item.size}</span></p>}
                  <div className="flex items-center justify-between mt-4">
                    <div className="flex items-center border border-dior-gray-200">
                      <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="w-8 h-8 flex items-center justify-center text-dior-gray-500 hover:text-dior-black">-</button>
                      <span className="w-8 text-center font-body text-xs">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="w-8 h-8 flex items-center justify-center text-dior-gray-500 hover:text-dior-black">+</button>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className="font-body text-sm">{formatLocalized(item.price * item.quantity)}</p>
                      <button onClick={() => removeItem(item.id)} className="text-dior-gray-300 hover:text-red-500 transition-colors">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 6 6 18M6 6l12 12"/></svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="bg-white p-8 h-fit space-y-5">
            <h2 className="font-display text-xl font-light border-b border-dior-gray-200 pb-4">Summary</h2>
            <div className="flex justify-between">
              <span className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em]">{d.subtotal}</span>
              <span className="font-body text-sm">{formatLocalized(subtotal())}</span>
            </div>
            <p className="font-body text-[11px] text-dior-gray-400">{d.shippingNote}</p>
            <Link href={l('/checkout')} className="btn-dior w-full py-4 text-[11px] text-center block">{d.checkout}</Link>
            <Link href={l('/collections')} className="block text-center label-dior text-[10px] text-dior-gray-500 hover:text-dior-black">{d.continueShopping}</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
