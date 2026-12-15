import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { prisma } from '@/lib/prisma'
import { getSiteName } from '@/lib/site-name'
import { getMobileUser } from '@/lib/mobile-auth'
import { pick4 } from '@/i18n/pick'

// Espejo de POST /api/newsletter del sitio (misma lógica, mismos mails vía
// Resend) pero autenticado con el Bearer token propio de mobile. Igual que
// el original: siempre usa el email de la cuenta autenticada, ignora
// cualquier otro email que venga en el body.

const FROM = process.env.FROM_DOMAIN ?? 'onboarding@resend.dev'
const TO = process.env.ADMIN_EMAIL ?? 'orespeche@hotmail.com'

export async function POST(req: NextRequest) {
  const siteName = await getSiteName()
  const auth = getMobileUser(req)
  if (!auth) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const user = await prisma.user.findUnique({ where: { id: auth.userId } })
  if (!user?.email) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const email = user.email

  const { lang } = await req.json().catch(() => ({}))

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'Resend no configurado' }, { status: 500 })

  const L = ['es', 'fr', 'it'].includes(lang) ? (lang as string) : 'en'

  let isNew = false
  try {
    const existing = await prisma.newsletterSubscription.findUnique({ where: { email } })
    if (existing) {
      if (!existing.active) {
        await prisma.newsletterSubscription.update({
          where: { email },
          data: { active: true, locale: L },
        })
        isNew = true
      }
    } else {
      await prisma.newsletterSubscription.create({
        data: { email, locale: L, active: true },
      })
      isNew = true
    }
  } catch (err: any) {
    console.error('[mobile/newsletter] DB error:', err.message)
  }

  const resend = new Resend(apiKey)

  try {
    await resend.emails.send({
      from: `${siteName} Newsletter <${FROM}>`,
      to: [TO],
      subject: pick4(L, `Nueva suscripcion al newsletter: ${email}`, `New newsletter subscription: ${email}`, `Nouvelle inscription à la newsletter : ${email}`, `Nuova iscrizione alla newsletter: ${email}`),
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;">
          <h1 style="font-size:22px;font-weight:300;letter-spacing:4px;">${siteName}</h1>
          <p style="font-size:13px;color:#555;margin:16px 0 8px;">
            ${pick4(L, 'Nueva suscripcion al newsletter (app mobile).', 'New newsletter subscription (mobile app).', 'Nouvelle inscription à la newsletter (appli mobile).', 'Nuova iscrizione alla newsletter (app mobile).')}
            ${!isNew ? pick4(L, ' (Ya estaba suscripto, reactivado)', ' (Was subscribed, reactivated)', ' (Déjà inscrit, réactivé)', ' (Già iscritto, riattivato)') : ''}
          </p>
          <p style="font-size:15px;font-weight:500;color:#000;">${email}</p>
          <p style="font-size:11px;color:#999;margin-top:16px;">
            ${pick4(L, 'Idioma: Espanol', 'Language: English', 'Langue : Français', 'Lingua: Italiano')} &nbsp;|&nbsp;
            ${new Date().toISOString()}
          </p>
        </div>
      `,
    })

    await resend.emails.send({
      from: `${siteName} Newsletter <${FROM}>`,
      to: [TO],
      subject: pick4(L, `Confirmacion de suscripcion - ${email}`, `Subscription confirmed - ${email}`, `Inscription confirmée - ${email}`, `Iscrizione confermata - ${email}`),
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:40px 24px;background:#fff;">
          <h1 style="font-size:28px;font-weight:300;letter-spacing:6px;text-align:center;">${siteName}</h1>
          <h2 style="font-size:16px;font-weight:300;letter-spacing:2px;text-align:center;margin:24px 0 16px;">
            ${pick4(L, 'Gracias por suscribirte', 'Thank you for subscribing', 'Merci de votre inscription', 'Grazie per l\'iscrizione')}
          </h2>
          <p style="font-size:13px;color:#555;text-align:center;line-height:1.7;">
            ${pick4(L,
              `Bienvenido al mundo ${siteName}. Recibirás nuestras últimas novedades.<br/>Suscripto: <strong>${email}</strong>`,
              `Welcome to the world of ${siteName}. You will receive our latest news.<br/>Subscribed: <strong>${email}</strong>`,
              `Bienvenue dans l'univers ${siteName}. Vous recevrez nos dernières nouveautés.<br/>Inscrit : <strong>${email}</strong>`,
              `Benvenuto nel mondo ${siteName}. Riceverai le nostre ultime novità.<br/>Iscritto: <strong>${email}</strong>`)}
          </p>
          <p style="text-align:center;margin:24px 0 8px;">
            <span style="font-size:12px;color:#999;">
              ${pick4(L, 'Ya podés volver a la app.', 'You can go back to the app.', 'Vous pouvez retourner dans l\'appli.', 'Puoi tornare all\'app.')}
            </span>
          </p>
          <hr style="border:none;border-top:1px solid #eee;margin:24px 0;"/>
          <p style="font-size:10px;color:#bbb;letter-spacing:2px;text-align:center;">${siteName.toUpperCase()}</p>
        </div>
      `,
    })
  } catch (err: any) {
    console.error('[mobile/newsletter] Resend error:', err.message)
    return NextResponse.json({ ok: true, emailError: err.message })
  }

  return NextResponse.json({ ok: true, isNew, email })
}
