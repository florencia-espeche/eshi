'use client'

import { useEffect, useState, useRef } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

/**
 * Hairline progress bar pinned to the top of the viewport during navigation.
 * Gives instant feedback on click — loading.tsx only appears once the new
 * route starts streaming, which can feel like a frozen page on slower queries.
 */
export function NavProgress() {
  const pathname     = usePathname()
  const searchParams = useSearchParams()
  const [visible, setVisible]   = useState(false)
  const [progress, setProgress] = useState(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  const clearTimers = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }

  // Start the bar as soon as an internal link is clicked
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement)?.closest?.('a')
      if (!anchor) return
      const href = anchor.getAttribute('href')
      if (!href || !href.startsWith('/')) return
      if (anchor.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return
      // Ignore clicks that lead to the current URL
      if (href === pathname) return

      clearTimers()
      setVisible(true)
      setProgress(12)
      // Ease toward 90% while the server works; never reach 100 until done
      timers.current.push(setTimeout(() => setProgress(45), 120))
      timers.current.push(setTimeout(() => setProgress(68), 380))
      timers.current.push(setTimeout(() => setProgress(82), 900))
      timers.current.push(setTimeout(() => setProgress(90), 1800))
    }

    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      clearTimers()
    }
  }, [pathname])

  // Complete and hide when the route actually changes
  useEffect(() => {
    if (!visible) return
    clearTimers()
    setProgress(100)
    const t1 = setTimeout(() => setVisible(false), 260)
    const t2 = setTimeout(() => setProgress(0), 520)
    return () => { clearTimeout(t1); clearTimeout(t2) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams])

  if (!visible) return null

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[70] pointer-events-none"
      style={{ height: '2px' }}
      aria-hidden="true"
    >
      <div
        className="h-full bg-dior-black"
        style={{
          width: `${progress}%`,
          transition: progress === 100
            ? 'width 200ms ease-out, opacity 220ms ease-out 180ms'
            : 'width 420ms cubic-bezier(0.22,1,0.36,1)',
          opacity: progress === 100 ? 0 : 1,
        }}
      />
    </div>
  )
}
