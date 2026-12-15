import type { Dictionary } from '@/i18n/dictionaries'

// Franja fina superior: avisos de envio, devoluciones y novedades (estructura de tienda de moda rapida).
export function AnnouncementBar({ dict }: { dict: Dictionary['footer'] }) {
  const items = [dict.delivery, dict.returns, dict.giftwrap, dict.newArrivals].filter(Boolean)
  return (
    <div className="bg-dior-black text-white">
      <div className="mx-auto flex h-8 max-w-[1600px] items-center justify-center gap-6 overflow-hidden px-4 text-[12px] font-medium">
        {items.map((item, i) => (
          <span key={i} className={`whitespace-nowrap ${i > 1 ? 'hidden md:inline' : i > 0 ? 'hidden sm:inline' : ''}`}>
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}
