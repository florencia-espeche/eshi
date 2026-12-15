'use client'

import { useRouter, usePathname } from 'next/navigation'

interface Props {
  options: { label: string; value: string }[]
  current: string
  basePath: string
}

export function SortLinks({ options, current, basePath }: Props) {
  const router = useRouter()

  const handleSort = (value: string) => {
    const scrollY = window.scrollY
    const url = value ? `${basePath}?sort=${value}` : basePath
    router.push(url, { scroll: false })
    // Restore scroll position after navigation
    requestAnimationFrame(() => {
      setTimeout(() => window.scrollTo({ top: scrollY, behavior: 'instant' }), 50)
    })
  }

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {options.map(opt => (
        <button
          key={opt.value}
          onClick={() => handleSort(opt.value)}
          className={`label-dior text-[9px] transition-colors ${
            current === opt.value
              ? 'text-dior-black'
              : 'text-dior-gray-400 hover:text-dior-black'
          }`}>
          {opt.label}
        </button>
      ))}
    </div>
  )
}
