import { getSiteName } from '@/lib/site-name'
import { getAppUrl } from '@/lib/app-url'
import { Resend } from 'resend'
import { pick4 } from '@/i18n/pick'

export const resend = new Resend(process.env.RESEND_API_KEY)

const FROM    = process.env.FROM_DOMAIN    ?? 'onboarding@resend.dev'

export async function sendWelcomeEmail(opts: { to: string; name: string; lang?: string }) {
  const siteName = await getSiteName()
  const APP_URL  = await getAppUrl()
  const lang     = opts.lang ?? 'en'

  await resend.emails.send({
    from:    `${siteName} <${FROM}>`,
    to:      opts.to,
    subject: pick4(lang, `Bienvenido a ${siteName}`, `Welcome to ${siteName}`, `Bienvenue chez ${siteName}`, `Benvenuto su ${siteName}`),
    html: `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#f8f5f0;font-family:Helvetica Neue,Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border:1px solid #e8e4de">
        <tr>
          <td style="padding:40px 48px 28px;border-bottom:1px solid #e8e4de;text-align:center">
            <p style="font-size:11px;letter-spacing:4px;color:#999;margin:0 0 4px;text-transform:uppercase">${siteName}</p>
          </td>
        </tr>
        <tr>
          <td style="padding:40px 48px;text-align:center">
            <p style="font-size:11px;letter-spacing:3px;color:#999;margin:0 0 12px;text-transform:uppercase">
              ${pick4(lang, 'BIENVENIDO/A', 'WELCOME', 'BIENVENUE', 'BENVENUTO/A')}
            </p>
            <h1 style="font-size:22px;font-weight:300;letter-spacing:2px;color:#111;margin:0 0 24px">
              ${pick4(lang, `Estimado/a ${opts.name},`, `Dear ${opts.name},`, `Cher/Chère ${opts.name},`, `Gentile ${opts.name},`)}
            </h1>
            <p style="font-size:14px;line-height:1.8;color:#444;margin:0 0 32px;max-width:380px;display:block">
              ${pick4(lang,
                `Tu cuenta en ${siteName} ha sido creada. Descubrí nuestras últimas colecciones.`,
                `Your ${siteName} account has been created. Discover our latest collections.`,
                `Votre compte ${siteName} a été créé. Découvrez nos dernières collections.`,
                `Il tuo account ${siteName} è stato creato. Scopri le nostre ultime collezioni.`)}
            </p>
            <a href="${APP_URL}"
              style="display:inline-block;padding:14px 48px;background:#111;color:#fff;font-size:10px;letter-spacing:3px;text-transform:uppercase;text-decoration:none;margin-bottom:32px">
              ${pick4(lang, 'VISITAR TIENDA', 'DISCOVER NOW', 'DÉCOUVRIR', 'SCOPRI ORA')}
            </a>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 48px;border-top:1px solid #e8e4de;text-align:center">
            <p style="font-size:10px;color:#ccc;letter-spacing:2px;margin:0;text-transform:uppercase">
              &copy; ${new Date().getFullYear()} ${siteName}
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
  })
}
