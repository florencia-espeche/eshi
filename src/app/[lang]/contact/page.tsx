import { isValidLocale, defaultLocale } from '@/i18n/config'
import { getSiteName } from '@/lib/site-name'
import { prisma } from '@/lib/prisma'
import { ContactForm } from '@/components/pages/ContactForm'

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang     = isValidLocale(_pLang) ? _pLang : defaultLocale
  const siteName = await getSiteName()
  return { title: lang === 'es' ? `Contacto — ${siteName}` : `Contact — ${siteName}` }
}

export default async function ContactPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang     = isValidLocale(_pLang) ? _pLang : defaultLocale
  const siteName = await getSiteName()
  const isEs     = lang === 'es'

  const settings = await prisma.siteSettings.findUnique({
    where:  { id: 'singleton' },
    select: { supportEmail: true, supportPhone: true, whatsappNumber: true },
  }).catch(() => null)

  return (
    <div className="overflow-x-hidden w-full bg-white min-h-screen">

      {/* Hero */}
      <section className="border-b border-dior-gray-100 py-20 md:py-28 text-center px-6">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.4em] mb-4">
          {siteName.toUpperCase()}
        </p>
        <h1 className="font-display text-4xl md:text-5xl font-light mb-4">
          {isEs ? 'Contáctenos' : 'Contact Us'}
        </h1>
        <p className="font-body text-[14px] text-dior-gray-500 max-w-md mx-auto leading-relaxed">
          {isEs
            ? 'Estamos aquí para ayudarte. Completa el formulario y nos pondremos en contacto contigo.'
            : 'We are here to help. Fill out the form and we will be in touch with you shortly.'}
        </p>
      </section>

      {/* Form section */}
      <section className="px-6 md:px-10 lg:px-16 py-16 md:py-24 max-w-screen-lg mx-auto">
        <ContactForm
          lang={lang}
          supportEmail={(settings as any)?.supportEmail ?? ''}
          supportPhone={(settings as any)?.supportPhone ?? ''}
          whatsapp={(settings as any)?.whatsappNumber ?? ''}
        />
      </section>
    </div>
  )
}
