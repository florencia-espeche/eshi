import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import Link from 'next/link'
import { getSiteName } from '@/lib/site-name'

async function getStats() {
  const [categories, products, orders, users, pages] = await Promise.all([
    safeQuery(() => prisma.category.count(), 0),
    safeQuery(() => prisma.product.count(), 0),
    safeQuery(() => prisma.order.count(), 0),
    safeQuery(() => prisma.user.count(), 0),
    safeQuery(() => prisma.page.count(), 0),
  ])
  return { categories, products, orders, users, pages }
}

export default async function AdminDashboard() {
  const [stats, siteName] = await Promise.all([
    getStats(),
    getSiteName(),
  ])

  const CARDS = [
    { label: 'Categorias',  value: stats.categories, href: '/admin/categories' },
    { label: 'Productos',   value: stats.products,   href: '/admin/products'   },
    { label: 'Pedidos',     value: stats.orders,     href: '/admin/orders'     },
    { label: 'Usuarios',    value: stats.users,      href: '/admin/users'      },
    { label: 'Paginas',     value: stats.pages,      href: '/admin/pages'      },
  ]

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <h1 className="font-display text-3xl font-light mb-1">Panel de Administracion</h1>
      <p className="font-body text-sm text-dior-gray-500 mb-10">Gestiona todo el contenido de {siteName}.</p>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-10">
        {CARDS.map(c => (
          <Link key={c.label} href={c.href}
            className="bg-white border border-dior-gray-200 rounded-sm p-6 hover:border-dior-black transition-colors">
            <p className="font-display text-3xl font-light mb-1">{c.value}</p>
            <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em]">{c.label}</p>
          </Link>
        ))}
      </div>

      <div className="bg-white border border-dior-gray-200 rounded-sm p-8">
        <h2 className="font-display text-xl font-light mb-4">Accesos rapidos</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {[
            { label: 'Nueva categoria', href: '/admin/categories/new' },
            { label: 'Nuevo producto',  href: '/admin/products/new'  },
            { label: 'Editar mega-menu',href: '/admin/menu'          },
            { label: 'Editar homepage', href: '/admin/homepage'      },
            { label: 'Editar footer',   href: '/admin/footer'        },
            { label: 'Configuracion',   href: '/admin/settings'      },
          ].map(item => (
            <Link key={item.href} href={item.href}
              className="label-dior text-[10px] text-dior-gray-600 hover:text-dior-black border border-dior-gray-200 rounded-sm px-4 py-3 text-center transition-colors hover:border-dior-black">
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
