import { useEffect, useState } from 'react'

/** Returns true only after the component has mounted on the client.
 *  Use this to suppress hydration mismatches for values that differ
 *  between server (no localStorage) and client (Zustand persisted state).
 */
export function useMounted() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return mounted
}
