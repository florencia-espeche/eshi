import Link from 'next/link'
import { auth } from '@/auth'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { getDeletionStatus } from '@/lib/account-deletion'
import { DeleteAccountForm } from '@/components/account/DeleteAccountForm'

export const dynamic = 'force-dynamic'

// Página pública para eliminar la cuenta y los datos asociados. Google Play exige un enlace web de este tipo (Seguridad de los datos >
// eliminación de datos): https://<sitio>/es/delete-account  y  https://<sitio>/en/delete-account.
// Quien tiene la sesión abierta la elimina acá mismo; quien no puede iniciar sesión tiene el camino del formulario de contacto.

const TEXT = {
  es: {
    title: 'Eliminar mi cuenta', eyebrow: 'Cuenta',
    intro: 'Podés eliminar tu cuenta y tus datos personales en cualquier momento. La eliminación es inmediata y no se puede deshacer. Es la misma opción que tiene la app, en Mi cuenta > Eliminar mi cuenta.',
    deletesTitle: 'Qué se elimina',
    deletes: ['Tu nombre, correo, teléfono y foto de perfil.', 'Tu contraseña y el vínculo con tu cuenta de Google.', 'Tus direcciones guardadas, tus favoritos y las reseñas que escribiste.', 'Tu suscripción al newsletter y los mensajes de contacto enviados con tu correo.', 'Todas tus sesiones abiertas.'],
    keepsTitle: 'Qué se conserva',
    keeps: 'Los pedidos ya realizados se conservan sin ningún dato que te identifique (importes, productos, fechas y estado), por motivos contables y legales. Las direcciones de entrega de esos pedidos se reemplazan por «Eliminado». Los pagos procesados por Stripe o Mercado Pago quedan registrados en esos servicios, según sus propias políticas.',
    beforeTitle: 'Antes de eliminar',
    before: 'Si tenés un pedido pagado que todavía no se entregó, no podemos eliminar la cuenta hasta que se entregue o se cancele, porque necesitamos tu dirección para enviártelo. Los pedidos que no pagaste se cancelan automáticamente.',
    howTitle: 'Cómo eliminarla',
    signIn: 'Para eliminar tu cuenta, primero iniciá sesión. Después volvé a esta página.',
    signInBtn: 'Iniciar sesión',
    cant: '¿No podés iniciar sesión? Escribinos desde el correo de tu cuenta, con el asunto «Eliminar cuenta», por la página de contacto y la eliminamos.',
    contactBtn: 'Ir a contacto',
  },
  en: {
    title: 'Delete my account', eyebrow: 'Account',
    intro: 'You can delete your account and personal data at any time. Deletion is immediate and cannot be undone. The app has the same option, under My account > Delete my account.',
    deletesTitle: 'What is deleted',
    deletes: ['Your name, email, phone number and profile photo.', 'Your password and the link to your Google account.', 'Your saved addresses, your wishlist and the reviews you wrote.', 'Your newsletter subscription and any contact messages sent with your email.', 'All of your open sessions.'],
    keepsTitle: 'What is kept',
    keeps: 'Orders already placed are kept without any information that identifies you (amounts, products, dates and status), for accounting and legal reasons. The delivery addresses of those orders are replaced with "Eliminado". Payments processed by Stripe or Mercado Pago remain recorded with those services, under their own policies.',
    beforeTitle: 'Before you delete',
    before: 'If you have a paid order that has not been delivered yet, we cannot delete the account until it is delivered or cancelled, because we need your address to ship it. Orders you have not paid are cancelled automatically.',
    howTitle: 'How to delete it',
    signIn: 'To delete your account, sign in first. Then come back to this page.',
    signInBtn: 'Sign in',
    cant: "Can't sign in? Write to us from your account's email address, with the subject \"Delete account\", through the contact page and we will delete it.",
    contactBtn: 'Go to contact',
  },
  fr: {
    title: 'Supprimer mon compte', eyebrow: 'Compte',
    intro: 'Vous pouvez supprimer votre compte et vos données personnelles à tout moment. La suppression est immédiate et irréversible. L\'application propose la même option, dans Mon compte > Supprimer mon compte.',
    deletesTitle: 'Ce qui est supprimé',
    deletes: ['Votre nom, e-mail, numéro de téléphone et photo de profil.', 'Votre mot de passe et le lien avec votre compte Google.', 'Vos adresses enregistrées, votre liste de souhaits et les avis que vous avez écrits.', 'Votre abonnement à la newsletter et les messages de contact envoyés avec votre e-mail.', 'Toutes vos sessions ouvertes.'],
    keepsTitle: 'Ce qui est conservé',
    keeps: 'Les commandes déjà passées sont conservées sans aucune information permettant de vous identifier (montants, produits, dates et statut), pour des raisons comptables et légales. Les adresses de livraison de ces commandes sont remplacées par « Eliminado ». Les paiements traités par Stripe ou Mercado Pago restent enregistrés auprès de ces services, selon leurs propres politiques.',
    beforeTitle: 'Avant de supprimer',
    before: 'Si vous avez une commande payée qui n\'a pas encore été livrée, nous ne pouvons pas supprimer le compte tant qu\'elle n\'est pas livrée ou annulée, car nous avons besoin de votre adresse pour l\'expédier. Les commandes non payées sont annulées automatiquement.',
    howTitle: 'Comment le supprimer',
    signIn: 'Pour supprimer votre compte, connectez-vous d\'abord. Revenez ensuite sur cette page.',
    signInBtn: 'Se connecter',
    cant: 'Vous ne pouvez pas vous connecter ? Écrivez-nous depuis l\'adresse e-mail de votre compte, avec l\'objet « Supprimer le compte », via la page de contact et nous le supprimerons.',
    contactBtn: 'Aller au contact',
  },
  it: {
    title: 'Elimina il mio account', eyebrow: 'Account',
    intro: 'Puoi eliminare il tuo account e i tuoi dati personali in qualsiasi momento. L\'eliminazione è immediata e non può essere annullata. L\'app offre la stessa opzione, in Il mio account > Elimina il mio account.',
    deletesTitle: 'Cosa viene eliminato',
    deletes: ['Il tuo nome, email, numero di telefono e foto del profilo.', 'La tua password e il collegamento con il tuo account Google.', 'I tuoi indirizzi salvati, la lista dei desideri e le recensioni che hai scritto.', 'La tua iscrizione alla newsletter e i messaggi di contatto inviati con la tua email.', 'Tutte le tue sessioni aperte.'],
    keepsTitle: 'Cosa viene conservato',
    keeps: 'Gli ordini già effettuati vengono conservati senza alcuna informazione che ti identifichi (importi, prodotti, date e stato), per motivi contabili e legali. Gli indirizzi di consegna di questi ordini vengono sostituiti con "Eliminado". I pagamenti elaborati da Stripe o Mercado Pago restano registrati presso questi servizi, secondo le loro politiche.',
    beforeTitle: 'Prima di eliminare',
    before: 'Se hai un ordine pagato che non è ancora stato consegnato, non possiamo eliminare l\'account finché non viene consegnato o annullato, perché ci serve il tuo indirizzo per spedirlo. Gli ordini non pagati vengono annullati automaticamente.',
    howTitle: 'Come eliminarlo',
    signIn: 'Per eliminare il tuo account, accedi prima. Poi torna su questa pagina.',
    signInBtn: 'Accedi',
    cant: 'Non riesci ad accedere? Scrivici dall\'indirizzo email del tuo account, con l\'oggetto "Elimina account", tramite la pagina dei contatti e lo eliminiamo noi.',
    contactBtn: 'Vai ai contatti',
  },
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _l } = await params
  const lang = isValidLocale(_l) ? _l : defaultLocale
  return { title: TEXT[lang].title }
}

export default async function DeleteAccountPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _l } = await params
  const lang = isValidLocale(_l) ? _l : defaultLocale
  const t = TEXT[lang]
  const session = await auth()
  const status = session?.user?.id ? await getDeletionStatus(session.user.id).catch(() => null) : null

  return (
    <div className="bg-white">
      <section className="py-20 md:py-28 px-6 md:px-10 lg:px-16 max-w-3xl mx-auto">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.4em] mb-5 text-center">{t.eyebrow}</p>
        <h1 className="font-display text-4xl md:text-5xl font-light text-dior-black mb-10 text-center leading-tight">{t.title}</h1>
        <p className="font-body text-sm text-dior-gray-600 leading-relaxed mb-10">{t.intro}</p>

        <h2 className="font-display text-xl font-light text-dior-black mb-3">{t.deletesTitle}</h2>
        <ul className="list-disc pl-5 mb-10 space-y-1.5">
          {t.deletes.map(x => <li key={x} className="font-body text-sm text-dior-gray-600 leading-relaxed">{x}</li>)}
        </ul>

        <h2 className="font-display text-xl font-light text-dior-black mb-3">{t.keepsTitle}</h2>
        <p className="font-body text-sm text-dior-gray-600 leading-relaxed mb-10">{t.keeps}</p>

        <h2 className="font-display text-xl font-light text-dior-black mb-3">{t.beforeTitle}</h2>
        <p className="font-body text-sm text-dior-gray-600 leading-relaxed mb-10">{t.before}</p>

        <h2 id="eliminar" className="font-display text-xl font-light text-dior-black mb-5">{t.howTitle}</h2>
        {status ? (
          <div className="bg-dior-cream p-6 md:p-8">
            <DeleteAccountForm lang={lang} hasPassword={status.hasPassword} ordersInProgress={status.ordersInProgress} isAdmin={status.isAdmin} />
          </div>
        ) : (
          <div className="bg-dior-cream p-6 md:p-8 space-y-5">
            <p className="font-body text-sm text-dior-gray-600 leading-relaxed">{t.signIn}</p>
            <Link href={`/${lang}/auth/login`} className="btn-dior px-8 py-3 text-[10px] inline-block">{t.signInBtn}</Link>
          </div>
        )}
        <div className="mt-8 space-y-3">
          <p className="font-body text-sm text-dior-gray-600 leading-relaxed">{t.cant}</p>
          <Link href={`/${lang}/contact`} className="btn-dior-outline px-8 py-3 text-[10px] inline-block">{t.contactBtn}</Link>
        </div>
      </section>
    </div>
  )
}
