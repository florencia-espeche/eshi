import { parseLocale } from '@/i18n/config'
import { Resend } from 'resend'
import { prisma } from '@/lib/prisma'
import { getSiteName } from '@/lib/site-name'
import { getAppUrl } from '@/lib/app-url'
import crypto from 'crypto'
import { recipientFor } from '@/lib/mail-recipient'

const FROM = process.env.FROM_DOMAIN ?? 'onboarding@resend.dev'
const TO   = process.env.ADMIN_EMAIL  ?? 'orespeche@hotmail.com'

export async function createPasswordResetToken(email: string): Promise<string | null> {
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } })
  if (!user) return null
  await prisma.passwordResetToken.deleteMany({ where: { email } })
  const token   = crypto.randomBytes(32).toString('hex')
  const expires = new Date(Date.now() + 60 * 60 * 1000) // 1 hour
  await prisma.passwordResetToken.create({ data: { email, token, expires } })
  return token
}

export async function sendPasswordResetEmail({ email, token, lang = 'en', source }: {
  email: string; token: string; lang?: string; source?: string
}) {
  const siteName = await getSiteName()
  const APP_URL  = await getAppUrl()
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.error('[reset-email] ERROR: RESEND_API_KEY is not set in .env')
    return
  }

  const resend    = new Resend(apiKey)
  const loc       = parseLocale(lang, 'en')
  const t = (es: string, en: string, fr: string, it: string) => ({ es, en, fr, it })[loc]
  const sourceParam = source ? `&source=${encodeURIComponent(source)}` : ''
  const resetUrl  = `${APP_URL}/${lang}/auth/reset-password?token=${token}&email=${encodeURIComponent(email)}${sourceParam}`
  const subject   = t(`Restablecer contrasena - ${siteName}`, `Reset your password - ${siteName}`, `Réinitialiser votre mot de passe - ${siteName}`, `Reimposta la tua password - ${siteName}`)

  const recipient = recipientFor(email, TO, FROM)
  console.log('[reset-email] Sending to:', recipient)
  console.log('[reset-email] From:', FROM)
  // (no se registra el enlace: lleva el código de recuperación y quedaría a la vista en los logs)

  const html = `
    <!DOCTYPE html><html><head><meta charset="utf-8"/></head>
    <body style="margin:0;padding:0;background:#f9f8f6;font-family:Georgia,serif;">
      <div style="max-width:520px;margin:40px auto;background:#fff;padding:48px 40px;">
        <div style="text-align:center;margin-bottom:40px;border-bottom:1px solid #eee;padding-bottom:32px;">
          <h1 style="font-size:28px;font-weight:300;letter-spacing:8px;margin:0;">${siteName}</h1>
          <p style="font-size:10px;letter-spacing:3px;color:#999;margin:8px 0 0;">${siteName.toUpperCase()}</p>
        </div>
        <h2 style="font-size:18px;font-weight:300;letter-spacing:2px;color:#000;margin:0 0 16px;">
          ${t('Restablecer contrasena', 'Reset your password', 'Réinitialiser votre mot de passe', 'Reimposta la tua password')}
        </h2>
        <p style="font-size:13px;color:#555;line-height:1.7;margin:0 0 24px;">
          ${t(
            'Recibimos una solicitud para restablecer tu contrasena. El link es valido por 1 hora.',
            'We received a request to reset your password. The link is valid for 1 hour.',
            'Nous avons reçu une demande de réinitialisation de votre mot de passe. Le lien est valable 1 heure.',
            'Abbiamo ricevuto una richiesta di reimpostazione della password. Il link è valido per 1 ora.',
          )}
        </p>
        <p style="font-size:12px;color:#666;margin:0 0 8px;">
          ${t('Email solicitante:', 'Requesting email:', 'E-mail du demandeur :', 'E-mail richiedente:')} <strong>${email}</strong>
        </p>
        <div style="text-align:center;margin:32px 0;">
          <a href="${resetUrl}"
             style="display:inline-block;background:#000;color:#fff;font-size:10px;letter-spacing:3px;padding:16px 40px;text-decoration:none;">
            ${t('RESTABLECER CONTRASENA', 'RESET PASSWORD', 'RÉINITIALISER LE MOT DE PASSE', 'REIMPOSTA PASSWORD')}
          </a>
        </div>
        <p style="font-size:11px;color:#999;margin:0 0 8px;">
          ${t('O copia este link:', 'Or copy this link:', 'Ou copiez ce lien :', 'Oppure copia questo link:')}
        </p>
        <p style="font-size:11px;color:#3b82f6;word-break:break-all;margin:0 0 32px;">${resetUrl}</p>
        <p style="font-size:11px;color:#bbb;text-align:center;">
          ${t(
            'Si no solicitaste este cambio, ignora este email.',
            "If you didn't request this, you can safely ignore this email.",
            "Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet e-mail.",
            'Se non hai richiesto questa modifica, ignora questa e-mail.',
          )}
        </p>
        <div style="border-top:1px solid #eee;padding-top:24px;text-align:center;margin-top:24px;">
          <p style="font-size:10px;color:#ccc;letter-spacing:2px;margin:0;">${siteName.toUpperCase()}</p>
        </div>
      </div>
    </body></html>
  `

  try {
    const result = await resend.emails.send({
      from:    `${siteName} <${FROM}>`,
      to:      [recipient],
      subject,
      html,
    })
    console.log('[reset-email] Resend response:', JSON.stringify(result))
  } catch (err: any) {
    console.error('[reset-email] Resend error:', err?.message ?? err)
    throw err
  }
}

export async function validateResetToken(email: string, token: string): Promise<'ok' | 'invalid' | 'expired'> {
  const record = await prisma.passwordResetToken.findFirst({ where: { email, token } })
  if (!record) return 'invalid'
  if (record.expires < new Date()) {
    await prisma.passwordResetToken.deleteMany({ where: { email } })
    return 'expired'
  }
  return 'ok'
}

export async function resetPassword(email: string, token: string, newPassword: string): Promise<boolean> {
  const status = await validateResetToken(email, token)
  if (status !== 'ok') return false
  const bcrypt = await import('bcryptjs')
  const hashed = await bcrypt.hash(newPassword, 12)
  await prisma.user.updateMany({
    where: { email },
    data:  {
      password:      hashed,
      emailVerified: new Date(), // reset proves email ownership - mark as verified
    },
  })
  await prisma.passwordResetToken.deleteMany({ where: { email } })
  return true
}
