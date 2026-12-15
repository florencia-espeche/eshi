"use client"

import { useState } from 'react'
import { pick4 } from '@/i18n/pick'

// Preferencia de newsletter de la cuenta: suscribirse o darse de baja con un boton.
export function NewsletterPreference({ initialActive, lang }: { initialActive: boolean; lang: string }) {
  const es = lang === 'es'
  const [active, setActive] = useState(initialActive)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const toggle = async () => {
    setBusy(true); setError('')
    try {
      const res = await fetch('/api/account/newsletter', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !active, lang }),
      })
      if (!res.ok) throw new Error('fail')
      setActive(!active)
    } catch {
      setError(pick4(lang, 'No se pudo guardar. Intentá de nuevo.', 'Could not save. Please try again.', 'Impossible d\'enregistrer. Veuillez réessayer.', 'Impossibile salvare. Riprova.'))
    } finally { setBusy(false) }
  }

  return (
    <div className="bg-white p-6 md:p-8">
      <h2 className="text-[18px] font-bold">Newsletter</h2>
      <p className="mt-2 text-[14px] text-dior-gray-600">
        {active
          ? (pick4(lang, 'Estás suscripto: recibís nuestras novedades y ofertas por correo.', 'You are subscribed: you receive our news and offers by email.', 'Vous êtes abonné : vous recevez nos nouveautés et offres par e-mail.', 'Sei iscritto: ricevi le nostre novità e offerte via email.'))
          : (pick4(lang, 'No estás suscripto. Suscribite para recibir novedades y ofertas por correo.', 'You are not subscribed. Subscribe to receive news and offers by email.', 'Vous n\'êtes pas abonné. Abonnez-vous pour recevoir nos nouveautés et offres par e-mail.', 'Non sei iscritto. Iscriviti per ricevere novità e offerte via email.'))}
      </p>
      <button type="button" onClick={toggle} disabled={busy}
        className={`mt-4 px-8 py-3 text-[13px] font-bold uppercase ${active ? 'border border-dior-black bg-white text-dior-black hover:bg-dior-gray-100' : 'bg-dior-black text-white hover:bg-dior-gray-800'} disabled:opacity-50`}>
        {busy ? (pick4(lang, 'Guardando', 'Saving', 'Enregistrement', 'Salvataggio')) : active ? (pick4(lang, 'Darme de baja', 'Unsubscribe', 'Me désabonner', 'Annulla iscrizione')) : (pick4(lang, 'Suscribirme', 'Subscribe', 'M\'abonner', 'Iscrivimi'))}
      </button>
      {error && <p className="mt-3 text-[13px] text-red-500">{error}</p>}
    </div>
  )
}
