'use client'

import { createContext, useContext, useState, useCallback } from 'react'

interface MenuContextType {
  menuOpen: boolean
  setMenuOpen: (v: boolean) => void
}

const MenuContext = createContext<MenuContextType>({ menuOpen: false, setMenuOpen: () => {} })

export function MenuProvider({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <MenuContext.Provider value={{ menuOpen, setMenuOpen }}>
      {children}
    </MenuContext.Provider>
  )
}

export function useMenuOpen() {
  return useContext(MenuContext)
}
