import { NextRequest, NextResponse } from 'next/server'
import { getAppUrl } from '@/lib/app-url'
import { Resend } from 'resend'
import { requireAdminApi } from '@/lib/require-admin'
import { getSiteName } from '@/lib/site-name'
import { pick4 } from '@/i18n/pick'

const FROM  = process.env.FROM_DOMAIN ?? 'onboarding@resend.dev'

export async function POST(req: NextRequest) {
  const APP = await getAppUrl()
  const APP_URL = APP
  const guard = await requireAdminApi()
  if (guard) return guard

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'RESEND_API_KEY not set' }, { status: 500 })

  const { to, toName, subject, body, lang = 'en' } = await req.json()
  if (!to || !subject || !body) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

  const siteName = await getSiteName()
  const resend   = new Resend(apiKey)

  try {
    await resend.emails.send({
      from:    `${siteName} <${FROM}>`,
      to,
      replyTo: process.env.ADMIN_EMAIL || undefined,   // no-reply@ no recibe correo: las respuestas del comprador llegan al administrador
      subject,
      html: `
        <!DOCTYPE html>
        <html>
        <body style="margin:0;padding:0;background:#f8f5f0;font-family:Helvetica Neue,Arial,sans-serif">
          <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px">
            <tr><td align="center">
              <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border:1px solid #e8e4de">
                <tr><td style="padding:40px 48px 28px;border-bottom:1px solid #e8e4de;text-align:center">
                  <p style="font-size:11px;letter-spacing:4px;color:#999;margin:0;text-transform:uppercase">${siteName}</p>
                </td></tr>
                <tr><td style="padding:40px 48px">
                  ${toName ? `<p style="font-size:15px;color:#111;margin:0 0 20px">
                    ${pick4(lang, `Estimado/a ${toName},`, `Dear ${toName},`, `Cher/Chère ${toName},`, `Gentile ${toName},`)}
                  </p>` : ''}
                  <div style="font-size:14px;color:#333;line-height:1.8">
                    ${body.replace(/\n/g, '<br>')}
                  </div>
                </td></tr>
                <tr><td style="padding:24px 48px;border-top:1px solid #e8e4de;text-align:center">
                  <a href="${APP}/${lang}" style="display:inline-block;padding:12px 40px;background:#111;color:#fff;font-size:10px;letter-spacing:3px;text-transform:uppercase;text-decoration:none;margin-bottom:16px">
                    ${pick4(lang, 'VISITAR TIENDA', 'VISIT STORE', 'VISITER LA BOUTIQUE', 'VISITA IL NEGOZIO')}
                  </a>
                  <p style="font-size:10px;color:#ccc;letter-spacing:2px;margin:8px 0 0;text-transform:uppercase">
                    &copy; ${new Date().getFullYear()} ${siteName}
                  </p>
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
    console.error('[buyer-email]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
