import { requireAdmin } from '@/lib/require-admin'
import { AdminSidebar } from '@/components/admin/AdminSidebar'
import { SiteNameProvider } from '@/components/SiteNameProvider'
import { getSiteName } from '@/lib/site-name'

export const metadata = { title: 'Admin' }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  const siteName = await getSiteName()

  return (
    <SiteNameProvider siteName={siteName}>
      <div className="flex min-h-screen bg-[#f9f8f6]">
        <AdminSidebar />
        <main className="flex-1 min-w-0 pt-14 lg:pt-0">
          {children}
        </main>
      </div>
    </SiteNameProvider>
  )
}
