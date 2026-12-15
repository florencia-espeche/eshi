import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { ContactMessagesClient } from '@/components/admin/ContactMessagesClient'

export const dynamic = 'force-dynamic'

export default async function AdminContactPage() {
  await requireAdmin()
  const messages = await prisma.contactMessage.findMany({
    orderBy: { createdAt: 'desc' },
  }).catch(() => [])
  const unread = messages.filter(m => !m.read).length

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin</p>
        <h1 className="font-display text-3xl font-light">Mensajes de Contacto</h1>
        <p className="font-body text-sm text-dior-gray-500 mt-1">
          {messages.length} mensajes
          {unread > 0 && <span className="text-amber-600 ml-2">· {unread} sin leer</span>}
        </p>
      </div>
      <ContactMessagesClient initialMessages={messages as any}/>
    </div>
  )
}
