'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

const NAV = [
  { label: 'Dashboard',        href: '/admin'               },
  { label: 'Pedidos',          href: '/admin/orders'        },
  { label: 'Delivery',         href: '/admin/delivery'      },
  { label: 'Usuarios',         href: '/admin/users'         },
  { label: 'Compradores',      href: '/admin/buyers'        },
  { label: 'Categorias',       href: '/admin/categories'    },
  { label: 'Mega-Menu',        href: '/admin/menu'          },
  { label: 'Productos',        href: '/admin/products'      },
  { label: 'Homepage',         href: '/admin/homepage'      },
  { label: 'Paginas',          href: '/admin/pages'         },
  { label: 'Textos del Sitio', href: '/admin/site-content'  },
  { label: 'Newsletter',       href: '/admin/newsletter'    },
  { label: 'Reseñas',          href: '/admin/reviews'       },
  { label: 'Contacto',         href: '/admin/contact'       },
  { label: 'Footer',           href: '/admin/footer'        },
  { label: 'Configuracion',    href: '/admin/settings'      },
]

export function AdminSidebar() {
  const pathname        = usePathname()
  const router          = useRouter()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  const isActive = (href: string) =>
    href === '/admin' ? pathname === '/admin' : pathname.startsWith(href)

  // Use router.push on mobile to guarantee navigation
  const handleNavClick = (e: React.MouseEvent, href: string) => {
    e.preventDefault()
    setOpen(false)
    router.push(href)
  }

  return (
    <>
      {/* ── Mobile top bar ── */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 h-14 bg-white border-b border-dior-gray-200 flex items-center justify-between px-5">
        <span className="font-display text-base tracking-[0.3em]">Admin</span>
        <button
          onClick={() => setOpen(o => !o)}
          className="p-2 text-dior-black"
          aria-label={open ? 'Cerrar menu' : 'Abrir menu'}>
          {open ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
          )}
        </button>
      </div>

      {/* ── Mobile backdrop ── */}
      {open && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50"
          onClick={() => setOpen(false)}
        />
      )}

      {/* ── Mobile drawer ── */}
      <aside className={`lg:hidden fixed top-14 left-0 bottom-0 z-50 w-72 bg-white border-r border-dior-gray-200 flex flex-col shadow-2xl transition-transform duration-300 ease-out ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <nav className="flex-1 overflow-y-auto py-3">
          {NAV.map(item => (
            <a
              key={item.href}
              href={item.href}
              onClick={e => handleNavClick(e, item.href)}
              className={`flex items-center px-6 py-3 font-body text-[14px] transition-colors cursor-pointer ${
                isActive(item.href)
                  ? 'bg-dior-black text-white'
                  : 'text-dior-gray-600 hover:bg-dior-gray-50 hover:text-dior-black'
              }`}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="px-6 py-4 border-t border-dior-gray-200">
          <a href="/" onClick={e => { e.preventDefault(); setOpen(false); router.push('/') }}
            className="label-dior text-[9px] text-dior-gray-400 hover:text-dior-black transition-colors">
            &larr; Volver al sitio
          </a>
        </div>
      </aside>

      {/* ── Desktop sidebar ── */}
      <aside className="hidden lg:flex w-60 xl:w-64 shrink-0 bg-white border-r border-dior-gray-200 h-screen sticky top-0 flex-col">
        <div className="px-6 py-5 border-b border-dior-gray-200 shrink-0">
          <Link href="/admin" className="font-display text-xl tracking-[0.3em]">Admin</Link>
          <p className="label-dior text-[8px] text-dior-gray-400 tracking-[0.25em] mt-1">Admin Panel</p>
        </div>
        <nav className="flex-1 overflow-y-auto py-3">
          {NAV.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center px-6 py-2.5 font-body text-[13px] transition-colors ${
                isActive(item.href)
                  ? 'bg-dior-black text-white'
                  : 'text-dior-gray-600 hover:bg-dior-gray-50 hover:text-dior-black'
              }`}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="px-6 py-4 border-t border-dior-gray-200 shrink-0">
          <Link href="/" className="label-dior text-[9px] text-dior-gray-400 hover:text-dior-black transition-colors">
            &larr; Volver al sitio
          </Link>
        </div>
      </aside>
    </>
  )
}
