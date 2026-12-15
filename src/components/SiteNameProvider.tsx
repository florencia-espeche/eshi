'use client'

import { createContext, useContext } from 'react'
import { DEFAULT_SITE_NAME } from '@/lib/site-name'

const SiteNameContext = createContext(DEFAULT_SITE_NAME)

export function SiteNameProvider({ siteName, children }: { siteName: string; children: React.ReactNode }) {
  return <SiteNameContext.Provider value={siteName}>{children}</SiteNameContext.Provider>
}

export function useSiteName() {
  return useContext(SiteNameContext)
}
