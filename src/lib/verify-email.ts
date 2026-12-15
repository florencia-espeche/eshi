import { parseLocale } from '@/i18n/config'
import { Resend } from 'resend'
import { prisma } from '@/lib/prisma'
import { getSiteName } from '@/lib/site-name'
import { getAppUrl } from '@/lib/app-url'
import crypto from 'crypto'
import { recipientFor } from '@/lib/mail-recipient'

const FROM  = process.env.FROM_DOMAIN ?? 'onboarding@resend.dev'
const TO    = process.env.ADMIN_EMAIL  ?? 'orespeche@hotmail.com'

// Generate a secure token and store it in VerificationToken table
export async function createVerificationToken(email: string): Promise<string> {
  const token   = crypto.randomBytes(32).toString('hex')
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

  // Delete any existing token for this email first
  await prisma.verificationToken.deleteMany({ where: { identifier: email } })

  await prisma.verificationToken.create({
    data: { identifier: email, token, expires },
  })
  return token
}

// Send verification email via Resend (free plan: always to ADMIN_EMAIL)
export async function sendVerificationEmail({ email, name, token, lang = 'en', source }: {
  email: string; name?: string; token: string; lang?: string; source?: string
}) {
  const apiKey   = process.env.RESEND_API_KEY
  if (!apiKey) { console.warn('[verify email] RESEND_API_KEY not set'); return }
  const APP_URL  = await getAppUrl()

  const siteName = await getSiteName()
  const resend   = new Resend(apiKey)
  const loc      = parseLocale(lang, 'en')
  const t = (es: string, en: string, fr: string, it: string) => ({ es, en, fr, it })[loc]
  // El source viaja en el link para que, del otro lado (la página de
  // verificación), sepamos si volver al sitio o abrir la app — el registro
  // pudo iniciarse desde cualquiera de los dos.
  const sourceParam = source ? `&source=${encodeURIComponent(source)}` : ''
  const verifyUrl = `${APP_URL}/api/auth/verify-email?token=${token}&email=${encodeURIComponent(email)}&lang=${lang}${sourceParam}`

  const subject = t(`Verifica tu direccion de email - ${siteName}`, `Verify your email address - ${siteName}`, `Vérifiez votre adresse e-mail - ${siteName}`, `Verifica il tuo indirizzo e-mail - ${siteName}`)

  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"/><meta name="viewport" content="width=device-width"/></head>
    <body style="margin:0;padding:0;background:#f9f8f6;font-family:Georgia,serif;">
      <div style="max-width:520px;margin:40px auto;background:#fff;padding:48px 40px;">
        <div style="text-align:center;margin-bottom:40px;border-bottom:1px solid #eee;padding-bottom:32px;">
          <h1 style="font-size:28px;font-weight:300;letter-spacing:8px;margin:0;">${siteName}</h1>
          <p style="font-size:10px;letter-spacing:3px;color:#999;margin:8px 0 0;">${siteName.toUpperCase()}</p>
        </div>

        <h2 style="font-size:18px;font-weight:300;letter-spacing:2px;color:#000;margin:0 0 16px;">
          ${t('Verifica tu email', 'Verify your email', 'Vérifiez votre e-mail', 'Verifica la tua e-mail')}
        </h2>
        <p style="font-size:13px;color:#555;line-height:1.7;margin:0 0 8px;">
          ${t('Hola', 'Hello', 'Bonjour', 'Ciao')}${name ? ` ${name}` : ''},
        </p>
        <p style="font-size:13px;color:#555;line-height:1.7;margin:0 0 32px;">
          ${t(
            'Por favor verifica tu direccion de email haciendo click en el boton de abajo. El link es valido por 24 horas.',
            'Please verify your email address by clicking the button below. The link is valid for 24 hours.',
            'Veuillez vérifier votre adresse e-mail en cliquant sur le bouton ci-dessous. Le lien est valable 24 heures.',
            'Verifica il tuo indirizzo e-mail cliccando sul pulsante qui sotto. Il link è valido per 24 ore.',
          )}
        </p>

        <!-- Free plan notice -->
        <div style="background:#fff8e7;border:1px solid #f0e0a0;padding:10px 14px;margin-bottom:24px;font-size:11px;color:#806000;">
          ${t('Email para verificar:', 'Email to verify:', 'E-mail à vérifier :', 'E-mail da verificare:')} <strong>${email}</strong>
        </div>

        <div style="text-align:center;margin-bottom:32px;">
          <a href="${verifyUrl}"
             style="display:inline-block;background:#000;color:#fff;font-size:10px;letter-spacing:3px;padding:16px 40px;text-decoration:none;">
            ${t('VERIFICAR EMAIL', 'VERIFY EMAIL', 'VÉRIFIER VOTRE E-MAIL', 'VERIFICA E-MAIL')}
          </a>
        </div>

        <p style="font-size:11px;color:#999;text-align:center;margin:0 0 8px;">
          ${t('O copia este link en tu navegador:', 'Or copy this link into your browser:', 'Ou copiez ce lien dans votre navigateur :', 'Oppure copia questo link nel tuo browser:')}
        </p>
        <p style="font-size:11px;color:#666;text-align:center;word-break:break-all;margin:0 0 32px;">
          ${verifyUrl}
        </p>

        <p style="font-size:11px;color:#bbb;text-align:center;">
          ${t(
            `Si no creaste una cuenta en ${siteName}, podes ignorar este email.`,
            `If you didn't create a ${siteName} account, you can ignore this email.`,
            `Si vous n'avez pas créé de compte ${siteName}, vous pouvez ignorer cet e-mail.`,
            `Se non hai creato un account ${siteName}, puoi ignorare questa e-mail.`,
          )}
        </p>

        <div style="border-top:1px solid #eee;padding-top:24px;text-align:center;margin-top:24px;">
          <p style="font-size:10px;color:#ccc;letter-spacing:2px;margin:0;">${siteName.toUpperCase()}</p>
        </div>
      </div>
    </body>
    </html>
  `

  await resend.emails.send({
    from:    `${siteName} <${FROM}>`,
    to:      [recipientFor(email, TO, FROM)], // con el remitente de prueba de Resend solo llega al administrador; con un dominio verificado, a la persona
    subject,
    html,
  })
}

// Verify token and mark email as verified
export async function verifyEmailToken(email: string, token: string): Promise<'ok' | 'invalid' | 'expired'> {
  const record = await prisma.verificationToken.findUnique({
    where: { identifier_token: { identifier: email, token } },
  })

  if (!record) return 'invalid'
  if (record.expires < new Date()) {
    await prisma.verificationToken.delete({ where: { identifier_token: { identifier: email, token } } })
    return 'expired'
  }

  // Mark user as verified
  await prisma.user.updateMany({
    where: { email },
    data:  { emailVerified: new Date() },
  })

  // Delete used token
  await prisma.verificationToken.delete({
    where: { identifier_token: { identifier: email, token } },
  })

  return 'ok'
}
