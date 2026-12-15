'use client'

interface Props {
  rating:   number   // 0-5, supports decimals
  size?:    'sm' | 'md' | 'lg'
  showNum?: boolean
  count?:   number
}

const SIZES = { sm: 12, md: 16, lg: 20 }

export function StarRating({ rating, size = 'md', showNum = false, count }: Props) {
  const px      = SIZES[size]
  const isEmpty = rating === 0

  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center gap-0.5">
        {[1,2,3,4,5].map(i => {
          const filled = Math.min(1, Math.max(0, rating - (i - 1)))
          const id     = `star-${i}-${Math.round(rating * 10)}`
          return (
            <svg key={i} width={px} height={px} viewBox="0 0 24 24" className="shrink-0">
              {filled > 0 && filled < 1 && (
                <defs>
                  <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
                    <stop offset={`${filled * 100}%`} stopColor="#111"/>
                    <stop offset={`${filled * 100}%`} stopColor="transparent"/>
                  </linearGradient>
                </defs>
              )}
              <polygon
                points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
                fill={
                  isEmpty        ? 'none'
                  : filled >= 1  ? '#111'
                  : filled > 0   ? `url(#${id})`
                  : 'none'
                }
                stroke={isEmpty ? '#ccc' : '#111'}
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </svg>
          )
        })}
      </div>
      {showNum && count !== undefined && count > 0 && (
        <span className="font-body text-[11px] text-dior-gray-400 ml-0.5">
          ({count})
        </span>
      )}
      {isEmpty && (
        <span className="font-body text-[10px] text-dior-gray-300 ml-0.5">
          —
        </span>
      )}
    </div>
  )
}

// Interactive star picker for review form
export function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-1">
      {[1,2,3,4,5].map(i => (
        <button key={i} type="button" onClick={() => onChange(i)}
          className="p-0.5 hover:scale-110 transition-transform">
          <svg width="28" height="28" viewBox="0 0 24 24">
            <polygon
              points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
              fill={i <= value ? '#000' : 'none'}
              stroke="#000"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      ))}
    </div>
  )
}
