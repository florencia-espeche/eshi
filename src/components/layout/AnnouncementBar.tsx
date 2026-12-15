import type { Dictionary } from '@/i18n/dictionaries'

export function AnnouncementBar({ dict }: { dict: Dictionary['footer'] }) {
  const items = [
    dict.delivery,
    dict.returns,
    dict.giftwrap,
    dict.newArrivals,
  ]
  return (
    <div className="border-b border-dior-gray-200 py-[14px] overflow-hidden bg-white">
      <div className="flex whitespace-nowrap animate-marquee">
        {[0, 1, 2].map(i => (
          <span key={i} className="label-dior text-[9px] text-dior-gray-500 tracking-[0.35em] px-10 shrink-0">
            {items.map((item, j) => (
              <span key={j}>
                {item}
                {j < items.length - 1 && <span className="mx-6">&#xB7;</span>}
              </span>
            ))}
            <span className="mx-6">&#xB7;</span>
          </span>
        ))}
      </div>
    </div>
  )
}
