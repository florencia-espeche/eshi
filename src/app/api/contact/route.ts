import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { prisma } from '@/lib/prisma'
import { getSiteName } from '@/lib/site-name'
import { getAppUrl } from '@/lib/app-url'
import { pick4 } from '@/i18n/pick'

const FROM   = process.env.FROM_DOMAIN    ?? 'onboarding@resend.dev'
const ADMIN  = process.env.ADMIN_EMAIL    ?? 'admin@example.com'

export async function POST(req: NextRequest) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'Email not configured' }, { status: 500 })

  // Antes esto era una constante fija calculada al arrancar el servidor
  // (solo leía NEXT_PUBLIC_APP_URL, o localhost si no estaba seteada) — el
  // botón "VISITAR TIENDA" del mail de confirmación siempre apuntaba ahí,
  // sin importar desde dónde llegara la request. getAppUrl() sí lee el host
  // real de cada request, igual que el resto de los endpoints del sitio.
  const APP = await getAppUrl()

  const { name, email, subject, message, lang, source } = await req.json()

  if (!name?.trim() || !email?.trim() || !message?.trim()) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  // Basic email validation
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Invalid email address' }, { status: 400 })
  }

  const siteName = await getSiteName()
  const L        = typeof lang === 'string' ? lang : 'en'
  const resend   = new Resend(apiKey)

  // El mensaje pudo mandarse desde el sitio o desde la app — el botón del
  // mail de confirmación tiene que volver a donde realmente se originó,
  // no siempre al sitio web.
  const fromMobile = source === 'mobile'
  const ctaHref  = fromMobile ? 'nexttoreactnative://' : `${APP}/${lang}`
  const ctaLabel = fromMobile
    ? pick4(L, 'ABRIR LA APP', 'OPEN THE APP', 'OUVRIR L\'APPLI', 'APRI L\'APP')
    : pick4(L, 'VISITAR TIENDA', 'VISIT STORE', 'VISITER LA BOUTIQUE', 'VISITA IL NEGOZIO')

  // Save to DB first (don't fail if DB error)
  await prisma.contactMessage.create({
    data: { name, email, subject: subject || null, message, lang: lang || 'en' },
  }).catch(err => console.error('[contact] DB save failed:', err.message))

  try {
    // 1. Notify admin
    await resend.emails.send({
      from:    `${siteName} <${FROM}>`,
      to:      ADMIN,
      replyTo: email,
      subject: `[${siteName}] ${subject || pick4(L, 'Nuevo mensaje de contacto', 'New contact message', 'Nouveau message de contact', 'Nuovo messaggio di contatto')} — ${name}`,
      html: `
        <!DOCTYPE html>
        <html>
        <body style="margin:0;padding:0;background:#f8f5f0;font-family:Helvetica Neue,Arial,sans-serif">
          <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px">
            <tr><td align="center">
              <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border:1px solid #e8e4de">
                <tr><td style="padding:40px 48px 32px;border-bottom:1px solid #e8e4de;text-align:center">
                  <p style="font-size:11px;letter-spacing:4px;color:#999;margin:0 0 8px;text-transform:uppercase">${siteName}</p>
                  <h1 style="font-size:22px;font-weight:300;letter-spacing:2px;margin:0;color:#111">${pick4(L, 'Nuevo Mensaje', 'New Message', 'Nouveau message', 'Nuovo messaggio')}</h1>
                </td></tr>
                <tr><td style="padding:32px 48px">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding:8px 0;border-bottom:1px solid #f0ece6">
                        <p style="font-size:10px;letter-spacing:2px;color:#999;margin:0 0 4px;text-transform:uppercase">${pick4(L, 'De', 'From', 'De', 'Da')}</p>
                        <p style="font-size:14px;color:#111;margin:0">${name} &lt;${email}&gt;</p>
                      </td>
                    </tr>
                    ${subject ? `<tr><td style="padding:8px 0;border-bottom:1px solid #f0ece6">
                      <p style="font-size:10px;letter-spacing:2px;color:#999;margin:0 0 4px;text-transform:uppercase">${pick4(L, 'Asunto', 'Subject', 'Objet', 'Oggetto')}</p>
                      <p style="font-size:14px;color:#111;margin:0">${subject}</p>
                    </td></tr>` : ''}
                    <tr><td style="padding:16px 0">
                      <p style="font-size:10px;letter-spacing:2px;color:#999;margin:0 0 12px;text-transform:uppercase">${pick4(L, 'Mensaje', 'Message', 'Message', 'Messaggio')}</p>
                      <p style="font-size:14px;color:#333;line-height:1.7;margin:0;white-space:pre-wrap">${message.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</p>
                    </td></tr>
                  </table>
                </td></tr>
                <tr><td style="padding:24px 48px;background:#faf9f7;border-top:1px solid #e8e4de;text-align:center">
                  <p style="font-size:10px;color:#ccc;letter-spacing:2px;margin:0;text-transform:uppercase">&copy; ${new Date().getFullYear()} ${siteName}</p>
                </td></tr>
              </table>
            </td></tr>
          </table>
        </body>
        </html>
      `,
    })

    // 2. Auto-reply to user
    await resend.emails.send({
      from:    `${siteName} <${FROM}>`,
      to:      email,
      subject: pick4(L, `Recibimos tu mensaje — ${siteName}`, `We received your message — ${siteName}`, `Nous avons bien reçu votre message — ${siteName}`, `Abbiamo ricevuto il tuo messaggio — ${siteName}`),
      html: `
        <!DOCTYPE html>
        <html>
        <body style="margin:0;padding:0;background:#f8f5f0;font-family:Helvetica Neue,Arial,sans-serif">
          <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px">
            <tr><td align="center">
              <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border:1px solid #e8e4de">
                <tr><td style="padding:40px 48px 32px;border-bottom:1px solid #e8e4de;text-align:center">
                  <p style="font-size:11px;letter-spacing:4px;color:#999;margin:0 0 8px;text-transform:uppercase">${siteName}</p>
                  <h1 style="font-size:22px;font-weight:300;letter-spacing:2px;margin:0;color:#111">
                    ${pick4(L, 'Gracias por escribirnos', 'Thank you for reaching out', 'Merci de nous avoir écrit', 'Grazie per averci scritto')}
                  </h1>
                </td></tr>
                <tr><td style="padding:32px 48px">
                  <p style="font-size:14px;color:#333;line-height:1.8;margin:0 0 16px">
                    ${pick4(L, `Hola ${name},`, `Dear ${name},`, `Bonjour ${name},`, `Ciao ${name},`)}
                  </p>
                  <p style="font-size:14px;color:#333;line-height:1.8;margin:0 0 16px">
                    ${pick4(L,
                      'Hemos recibido tu mensaje y nos pondremos en contacto contigo a la brevedad posible.',
                      'We have received your message and will get back to you as soon as possible.',
                      'Nous avons bien reçu votre message et nous vous répondrons dans les plus brefs délais.',
                      'Abbiamo ricevuto il tuo messaggio e ti risponderemo il prima possibile.')}
                  </p>
                  <p style="font-size:14px;color:#333;line-height:1.8;margin:0">
                    ${pick4(L, `Gracias por tu interés en ${siteName}.`, `Thank you for your interest in ${siteName}.`, `Merci de l'intérêt que vous portez à ${siteName}.`, `Grazie per l'interesse verso ${siteName}.`)}
                  </p>
                </td></tr>
                <tr><td style="padding:24px 48px;background:#faf9f7;border-top:1px solid #e8e4de;text-align:center">
                  ${fromMobile
                    ? `<p style="font-size:12px;color:#666;margin:0 0 16px">
                        ${pick4(L, 'Ya podés volver a la app.', 'You can go back to the app.', 'Vous pouvez retourner dans l\'appli.', 'Puoi tornare all\'app.')}
                      </p>`
                    : `<a href="${ctaHref}" style="display:inline-block;padding:12px 40px;background:#111;color:#fff;font-size:10px;letter-spacing:3px;text-transform:uppercase;text-decoration:none;margin-bottom:16px">
                        ${ctaLabel}
                      </a>`}
                  <p style="font-size:10px;color:#ccc;letter-spacing:2px;margin:0;text-transform:uppercase">&copy; ${new Date().getFullYear()} ${siteName}</p>
                </td></tr>
              </table>
            </td></tr>
          </table>
        </body>
        </html>
      `,
    })

    return NextResponse.json({ ok: true })
  } catch (err: any) {
    console.error('[contact]', err.message)
    return NextResponse.json({ error: 'Failed to send' }, { status: 500 })
  }
}
