import { formatOrderNumber } from '@/lib/order-number'
import { orderItemImage } from '@/lib/order-item-image'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import Link from 'next/link'
import Image from 'next/image'
import { formatPrice } from '@/lib/utils'
import { AvatarUpload } from '@/components/account/AvatarUpload'
import { getDbDictionary } from '@/lib/site-content'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { getSiteName } from '@/lib/site-name'
import { verifyPendingMpOrders } from '@/lib/verify-mp-orders'
import { listStages } from '@/lib/delivery-stages-db'
import { stageLabelForOrder } from '@/lib/delivery-stages'
import { pick4 } from '@/i18n/pick'

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const siteName = await getSiteName()
  return { title: `${pick4(lang, 'Mi Cuenta', 'My Account', 'Mon compte', 'Il mio account')} - ${siteName}` }
}

const STATUS_COLOR: Record<string,string> = {
  PENDING:'text-amber-600', PAID:'text-green-700', PROCESSING:'text-blue-600',
  SHIPPED:'text-blue-800',  DELIVERED:'text-green-800', CANCELLED:'text-red-500',
}

export default async function AccountPage({ params }: { params: Promise<{ lang: string }> }) {
  const session = await auth()
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  const isEs = lang === 'es'
  if (!session?.user?.id) redirect(`/${lang}/auth/login?callbackUrl=/${lang}/account`)

  const dict = await getDbDictionary(lang as any)
  const d    = dict.account
  const l    = (p: string) => `/${lang}${p}`

  // Etapas del seguimiento (las crea el admin). Si no hay, se usan los nombres de siempre.
  const stages = await listStages()

  const STATUS_LABEL_ALL: Record<string, Record<string, string>> = {
    es: { PENDING:'Pendiente', PAID:'Confirmado', PROCESSING:'Procesando', SHIPPED:'Enviado', DELIVERED:'Entregado', CANCELLED:'Cancelado' },
    en: { PENDING:'Pending', PAID:'Confirmed', PROCESSING:'Processing', SHIPPED:'Shipped', DELIVERED:'Delivered', CANCELLED:'Cancelled' },
    fr: { PENDING:'En attente', PAID:'Confirmée', PROCESSING:'En traitement', SHIPPED:'Expédiée', DELIVERED:'Livrée', CANCELLED:'Annulée' },
    it: { PENDING:'In attesa', PAID:'Confermato', PROCESSING:'In elaborazione', SHIPPED:'Spedito', DELIVERED:'Consegnato', CANCELLED:'Annullato' },
  }
  const STATUS_LABEL: Record<string,string> = STATUS_LABEL_ALL[lang] ?? STATUS_LABEL_ALL.en

  const user = await safeQuery(() => prisma.user.findFirst({
    where: { OR: [{ id: session.user.id }, { email: session.user.email ?? '' }] },
    select: { id:true, name:true, email:true, image:true, createdAt:true },
  }), null)

  const orders = await safeQuery(() => prisma.order.findMany({
    where:   { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: {
      items: {
        take: 3,
        include: {
          variant: { select: { color: true } },
          product: { include: { images: { orderBy: { position: 'asc' } } } },
        },
      },
    },
  }), [])

  // Reconcile PENDING orders with MercadoPago (time-boxed, runs in parallel)
  await verifyPendingMpOrders(orders as any)

  // Si el "nombre" guardado es en realidad un email, se saluda con la parte anterior a la @
  // (el email completo ya figura a la derecha, en el bloque Account). Un nombre vacio tambien
  // cae en el valor por defecto.
  const rawName   = (user?.name ?? '').trim()
  const firstName = (rawName.includes('@') ? rawName.split('@')[0] : rawName.split(' ')[0]) || 'Valued Client'
  const hour      = new Date().getHours()
  const greeting  = hour < 12 ? d.greetingMorning : hour < 18 ? d.greetingAfternoon : d.greetingEvening

  return (
    <div className="overflow-x-hidden w-full min-h-screen bg-[#f9f8f6]">
      <div className="max-w-screen-lg mx-auto px-6 md:px-10 py-16 md:py-24">

        {/* WELCOME */}
        <div className="bg-white border border-dior-gray-200 rounded-sm p-10 md:p-14 mb-10 flex flex-col md:flex-row items-center md:items-start gap-10">
          <div className="shrink-0">
            <AvatarUpload currentImage={user?.image ?? null} userName={user?.name ?? null} dict={dict.account}/>
          </div>
          <div className="text-center md:text-left flex-1 min-w-0">
            <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.4em] mb-3">{greeting}</p>
            <h1 className="font-display text-3xl md:text-5xl font-light text-dior-black mb-4 leading-[1.15] md:leading-[1.15] [overflow-wrap:anywhere]">{firstName}</h1>
            <p className="font-body text-sm text-dior-gray-500 mb-8 leading-relaxed max-w-sm mx-auto md:mx-0">{d.welcome}</p>
            <div className="flex flex-wrap gap-3 justify-center md:justify-start">
              <Link href={l('/account/orders')}    className="btn-dior px-8 py-3 text-[10px]">{d.myOrders}</Link>
              <Link href={l('/collections')} className="btn-dior-outline px-8 py-3 text-[10px]">{d.shopNow}</Link>
            </div>
          </div>
          <div className="shrink-0 text-center md:text-right space-y-1.5 border-t md:border-t-0 md:border-l border-dior-gray-200 pt-6 md:pt-0 md:pl-10 md:max-w-xs">
            <p className="label-dior text-[8px] text-dior-gray-400 tracking-[0.3em] mb-2">{pick4(lang, 'Cuenta', 'Account', 'Compte', 'Account')}</p>
            <p className="font-display text-base font-light text-dior-black break-all leading-snug">{user?.email}</p>
            {user?.createdAt && (
              <p className="font-body text-[11px] text-dior-gray-400">
                {d.memberSince} {new Date(user.createdAt).toLocaleDateString(pick4(lang, 'es-AR', 'en-GB', 'fr-FR', 'it-IT'), { month:'long', year:'numeric' })}
              </p>
            )}
            <p className="font-body text-[11px] text-dior-gray-400">{orders.length} {orders.length === 1 ? 'order' : 'orders'}</p>
          </div>
        </div>

        {/* QUICK LINKS */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10">
          {[
            { label: d.orders,    sub: d.ordersDesc,    href: '/account/orders' },
            { label: dict.nav.wishlist, sub: d.wishlistDesc, href: '/account/wishlist' },
            { label: pick4(lang, 'Mis Reseñas', 'My Reviews', 'Mes avis', 'Le mie recensioni'), sub: pick4(lang, 'Gestiona tus reseñas de productos', 'Manage your product reviews', 'Gérez vos avis sur les produits', 'Gestisci le tue recensioni dei prodotti'), href: '/account/reviews' },
            { label: d.addresses, sub: d.addressesDesc, href: '/account/addresses' },
            { label: d.settings,  sub: d.settingsDesc,  href: '/account/profile' },
            { label: 'Newsletter', sub: pick4(lang, 'Suscribite o date de baja', 'Subscribe or unsubscribe', 'Abonnez-vous ou désabonnez-vous', 'Iscriviti o annulla l\'iscrizione'), href: '/account/profile#newsletter' },
          ].map(item => (
            <Link key={item.href} href={l(item.href)}
              className="bg-white border border-dior-gray-200 p-4 md:p-6 hover:border-dior-black transition-colors group">
              <p className="font-display text-[13px] md:text-[15px] font-light text-dior-black mb-1 leading-tight">{item.label}</p>
              <p className="font-body text-[10px] text-dior-gray-400 leading-tight hidden sm:block">{item.sub}</p>
            </Link>
          ))}
        </div>

        {/* RECENT ORDERS */}
        <div className="bg-white border border-dior-gray-200 rounded-sm p-5 sm:p-8 md:p-10">
          <div className="flex items-center justify-between mb-8 gap-3">
            <h2 className="font-display text-xl sm:text-2xl font-light">{d.recentOrders}</h2>
            <Link href={l('/account/orders')} className="label-dior text-[9px] text-dior-gray-400 hover:text-dior-black transition-colors shrink-0">{d.viewAll}</Link>
          </div>
          {orders.length === 0 ? (
            <div className="text-center py-12">
              <p className="font-display text-lg font-light text-dior-gray-400 mb-2">{d.noOrders}</p>
              <p className="font-body text-sm text-dior-gray-400 mb-6">{d.noOrdersDesc}</p>
              <Link href={l('/collections')} className="btn-dior px-10 py-3 text-[11px]">{d.discoverCollections}</Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map(order => (
                <Link key={order.id} href={l(`/account/orders/${order.id}`)}
                  className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 p-4 sm:p-5 border border-dior-gray-100 hover:border-dior-gray-300 transition-colors rounded-sm group">
                  <div className="flex gap-2 shrink-0">
                    {order.items.slice(0, 3).map(item => {
                      const img = orderItemImage((item as any).image, item.product.images, (item as any).variant?.color)
                      return (
                      <div key={item.id} className="relative w-12 h-14 sm:w-14 sm:h-16 bg-dior-cream overflow-hidden rounded-sm shrink-0">
                        {img
                          ? <Image src={img.url} alt={item.product.name} fill className="object-cover" sizes="56px"/>
                          : <div className="w-full h-full bg-dior-gray-100"/>}
                      </div>
                      )
                    })}
                  </div>
                  <div className="flex-1 min-w-0 flex items-start justify-between gap-3 sm:contents">
                    <div className="min-w-0 sm:flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <p className="label-dior text-[9px] text-dior-gray-400 truncate">{formatOrderNumber(order.id)}</p>
                        <span className={`label-dior text-[9px] shrink-0 ${STATUS_COLOR[order.status] ?? 'text-dior-gray-500'}`}>{stageLabelForOrder(order as any, stages, lang) ?? STATUS_LABEL[order.status] ?? order.status}</span>
                      </div>
                      <p className="font-body text-sm text-dior-black">
                        {order.items.length} {order.items.length === 1 ? pick4(lang, 'artículo', 'item', 'article', 'articolo') : pick4(lang, 'artículos', 'items', 'articles', 'articoli')}
                      </p>
                      <p className="font-body text-xs text-dior-gray-400 mt-1">
                        {new Date(order.createdAt).toLocaleDateString(pick4(lang, 'es-AR', 'en-GB', 'fr-FR', 'it-IT'), { day:'numeric', month:'short', year:'numeric' })}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-body text-sm text-dior-black font-medium">{formatPrice(order.total, lang)}</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* DELETE ACCOUNT: acceso visible (lo pide Google Play para las apps que permiten crear cuentas) */}
        <div className="mt-10 bg-white border border-red-200 p-5 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="min-w-0">
            <p className="font-display text-[17px] font-light text-dior-black mb-1">{pick4(lang, 'Eliminar mi cuenta', 'Delete my account', 'Supprimer mon compte', 'Elimina il mio account')}</p>
            <p className="font-body text-[12px] text-dior-gray-500 leading-relaxed max-w-xl">
              {pick4(lang, 'Borra tus datos personales de forma definitiva. Los pedidos ya realizados se conservan sin ningún dato que te identifique.', 'Permanently erases your personal data. Orders already placed are kept without any information that identifies you.', 'Supprime définitivement vos données personnelles. Les commandes déjà passées sont conservées sans aucune information permettant de vous identifier.', 'Elimina definitivamente i tuoi dati personali. Gli ordini già effettuati vengono conservati senza alcuna informazione che ti identifichi.')}
            </p>
          </div>
          <Link href={l('/delete-account')} className="shrink-0 inline-flex items-center justify-center px-6 py-3 border border-red-300 hover:border-red-600 hover:bg-red-50 label-dior text-[10px] text-red-600 transition-colors">
            {pick4(lang, 'Eliminar mi cuenta', 'Delete my account', 'Supprimer mon compte', 'Elimina il mio account')}
          </Link>
        </div>
      </div>
    </div>
  )
}
