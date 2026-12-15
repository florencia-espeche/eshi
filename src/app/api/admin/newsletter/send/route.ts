import { NextRequest, NextResponse } from 'next/server'
import { getAppUrl } from '@/lib/app-url'
import { Resend } from 'resend'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { TEMPLATES } from '@/lib/newsletter-templates'
import { getSiteName } from '@/lib/site-name'

const FROM = process.env.FROM_DOMAIN ?? 'onboarding@resend.dev'
const TO   = process.env.ADMIN_EMAIL  ?? 'orespeche@hotmail.com'

export async function POST(req: NextRequest) {
  const APP = await getAppUrl()
  const APP_URL = APP
  const siteName = await getSiteName()
  const guard = await requireAdminApi()
  if (guard) return guard

  const body = await req.json()
  const {
    bodyMode = 'template',
    customHtml,
    templateId = 'editorial',
    subjectEn, subjectEs,
    bodyEn, bodyEs,
    imageUrl1, imageUrl2, imageUrl3,
    ctaLabel, ctaUrl,
    lang = 'all',
  } = body

  if (!subjectEn) return NextResponse.json({ error: 'El asunto EN es obligatorio' }, { status: 400 })
  if (bodyMode === 'html'     && !customHtml?.trim()) return NextResponse.json({ error: 'Falta el contenido HTML' }, { status: 400 })
  if (bodyMode === 'template' && !bodyEn?.trim())     return NextResponse.json({ error: 'El texto EN es obligatorio' }, { status: 400 })

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'RESEND_API_KEY no configurado' }, { status: 500 })

  const template = TEMPLATES.find(t => t.id === templateId) ?? TEMPLATES[0]
  const where: any = { active: true }
  if (lang !== 'all') where.locale = lang

  const subscribers = await prisma.newsletterSubscription.findMany({ where }).catch(err => {
    console.error('[newsletter send] DB error:', err.message)
    return null
  })
  if (subscribers === null) return NextResponse.json({ error: 'Error accediendo a suscriptores. ¿Ejecutaste npx prisma db push?' }, { status: 500 })
  if (subscribers.length === 0) return NextResponse.json({ ok: true, sent: 0, total: 0, message: 'No hay suscriptores activos para este idioma' })

  const buildHtml = (locale: string, email: string): string => {
    if (bodyMode === 'html') {
      return (customHtml as string).replace(/\{\{EMAIL\}\}/g, encodeURIComponent(email))
    }
    const isEs = locale === 'es'
    // Use ES content if available, fallback to EN — but always pass locale so
    // template chrome (buttons, footer, labels) renders in subscriber's language
    return template.build({
      siteName,
      subject:   (isEs && subjectEs) ? subjectEs : subjectEn,
      body:      (isEs && bodyEs)    ? bodyEs    : bodyEn,
      imageUrl1, imageUrl2, imageUrl3, ctaLabel, ctaUrl,
      lang: locale,  // subscriber locale — always, even when body falls back to EN
      appUrl: APP,
    }).replace(/\{\{EMAIL\}\}/g, encodeURIComponent(email))
  }

  const resend = new Resend(apiKey)
  const isFree = FROM === 'onboarding@resend.dev'
  let sent = 0, failed = 0
  const errors: string[] = []

  if (isFree) {
    // Plan free: enviar al admin. Usar el idioma de la audiencia seleccionada.
    const previewLocale = ['es', 'fr', 'it'].includes(lang) ? lang : 'en'
    const previewSubject = previewLocale === 'es' && subjectEs ? subjectEs : subjectEn
    const note = `<div style="background:#fff8e7;border:1px solid #f0e0a0;padding:12px 16px;font-family:sans-serif;font-size:11px;color:#806000;margin-bottom:8px;"><strong>Plan free Resend — idioma: ${previewLocale.toUpperCase()}</strong><br>Destinatarios (${subscribers.length}): ${subscribers.map((s: any) => s.email).join(', ')}</div>`
    const html = bodyMode === 'html' ? note + customHtml : note + buildHtml(previewLocale, TO)
    try {
      await resend.emails.send({ from: `${siteName} Newsletter <${FROM}>`, to: [TO], subject: `[Newsletter ${previewLocale.toUpperCase()}] ${previewSubject} — ${subscribers.length} dest.`, html })
      sent = subscribers.length
    } catch (err: any) { return NextResponse.json({ error: err.message, sent: 0 }, { status: 502 }) }
  } else {
    for (const sub of subscribers) {
      const subj = (sub.locale === 'es' && subjectEs) ? subjectEs : subjectEn
      try {
        await resend.emails.send({ from: `${siteName} Newsletter <${FROM}>`, to: [sub.email], replyTo: TO, subject: subj, html: buildHtml(sub.locale, sub.email) })
        sent++
      } catch (err: any) { failed++; errors.push(`${sub.email}: ${err.message}`) }
      if (sent + failed < subscribers.length) await new Promise(r => setTimeout(r, 80))
    }
  }

  return NextResponse.json({ ok: true, sent, failed, total: subscribers.length, errors })
}
