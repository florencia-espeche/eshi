'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { OrderTracker } from '@/components/account/OrderTracker'
import { buildTracking } from '@/lib/order-tracking'
import { adminErrorMessage } from '@/lib/admin-errors'
import { KIND_BADGE } from '@/lib/order-groups'
import {
  type StageKind, type StageLike, STAGE_KINDS, KIND_LABEL, KIND_HELP, MAX_STAGES, SUGGESTED_STAGES,
  initialStage, isMainPathKind, deletionTarget,
} from '@/lib/delivery-stages'

export interface StageRow extends StageLike { orderCount: number }

interface Form {
  nameEs: string; nameEn: string; descriptionEs: string; descriptionEn: string
  nameFr: string; nameIt: string; descriptionFr: string; descriptionIt: string; kind: StageKind
}
const EMPTY: Form = { nameEs: '', nameEn: '', descriptionEs: '', descriptionEn: '', nameFr: '', nameIt: '', descriptionFr: '', descriptionIt: '', kind: 'NORMAL' }

const INPUT = 'w-full border border-dior-gray-300 px-3 py-2 font-body text-sm outline-none focus:border-dior-black bg-white disabled:opacity-40'
const LABEL = 'label-dior text-[9px] text-dior-gray-500 tracking-[0.15em] mb-1 block'

async function api(path: string, method: string, body?: unknown) {
  const res = await fetch(path, {
    method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(adminErrorMessage(res.status, data.error))
  return data
}

function StageFields({ form, setForm, disabled, onlyNormal }: {
  form: Form; setForm: (f: Form) => void; disabled: boolean; onlyNormal: boolean
}) {
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value })
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className={LABEL}>NOMBRE (ESPAÑOL) *</label>
        <input className={INPUT} value={form.nameEs} onChange={set('nameEs')} maxLength={60} disabled={disabled} placeholder="Ej: En distribución" />
      </div>
      <div>
        <label className={LABEL}>NOMBRE (INGLÉS)</label>
        <input className={INPUT} value={form.nameEn} onChange={set('nameEn')} maxLength={60} disabled={disabled} placeholder="Ej: Out for delivery" />
      </div>
      <div>
        <label className={LABEL}>DESCRIPCIÓN (ESPAÑOL)</label>
        <input className={INPUT} value={form.descriptionEs} onChange={set('descriptionEs')} maxLength={160} disabled={disabled} placeholder="Lo que lee el comprador en esta etapa" />
      </div>
      <div>
        <label className={LABEL}>DESCRIPCIÓN (INGLÉS)</label>
        <input className={INPUT} value={form.descriptionEn} onChange={set('descriptionEn')} maxLength={160} disabled={disabled} placeholder="What the buyer reads at this stage" />
      </div>
      <div>
        <label className={LABEL}>NOMBRE (FRANCÉS)</label>
        <input className={INPUT} value={form.nameFr} onChange={set('nameFr')} maxLength={60} disabled={disabled} placeholder="Ej: En cours de livraison (vacío = traducción estándar o inglés)" />
      </div>
      <div>
        <label className={LABEL}>NOMBRE (ITALIANO)</label>
        <input className={INPUT} value={form.nameIt} onChange={set('nameIt')} maxLength={60} disabled={disabled} placeholder="Ej: In consegna (vacío = traducción estándar o inglés)" />
      </div>
      <div>
        <label className={LABEL}>DESCRIPCIÓN (FRANCÉS)</label>
        <input className={INPUT} value={form.descriptionFr} onChange={set('descriptionFr')} maxLength={160} disabled={disabled} placeholder="Ce que lit l'acheteur à cette étape" />
      </div>
      <div>
        <label className={LABEL}>DESCRIPCIÓN (ITALIANO)</label>
        <input className={INPUT} value={form.descriptionIt} onChange={set('descriptionIt')} maxLength={160} disabled={disabled} placeholder="Cosa legge l'acquirente in questa fase" />
      </div>
      <div className="md:col-span-2">
        <label className={LABEL}>TIPO</label>
        <select className={INPUT + ' md:max-w-xs'} value={onlyNormal ? 'NORMAL' : form.kind} onChange={set('kind')} disabled={disabled || onlyNormal}>
          {STAGE_KINDS.map(k => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
        </select>
        <p className="font-body text-[11px] text-dior-gray-500 mt-1.5">
          {onlyNormal ? 'La primera etapa es el punto de partida de todos los pedidos, por eso es de tipo Normal.' : KIND_HELP[onlyNormal ? 'NORMAL' : form.kind]}
        </p>
      </div>
    </div>
  )
}

export function DeliveryStagesManager({ initialStages }: { initialStages: StageRow[] }) {
  const router = useRouter()
  const [stages, setStages]       = useState<StageRow[]>(initialStages)
  const [form, setForm]           = useState<Form>(EMPTY)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm]   = useState<Form>(EMPTY)
  const [busy, setBusy]           = useState(false)
  const [error, setError]         = useState('')
  const [notice, setNotice]       = useState('')
  const [pvLang, setPvLang]       = useState<'es' | 'en'>('es')
  const [pvId, setPvId]           = useState('')

  const reload = async () => {
    const data = await api('/api/admin/delivery-stages', 'GET')
    setStages(data.stages)
    router.refresh()
  }
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError(''); setNotice('')
    try { await fn() } catch (e: any) { setError(e?.message || 'Error de red') } finally { setBusy(false) }
  }

  const create = () => run(async () => {
    await api('/api/admin/delivery-stages', 'POST', form)
    setForm(EMPTY)
    await reload()
  })
  const startEdit = (s: StageRow) => {
    setEditingId(s.id); setError(''); setNotice('')
    setEditForm({ nameEs: s.nameEs, nameEn: s.nameEn, descriptionEs: s.descriptionEs, descriptionEn: s.descriptionEn, nameFr: s.nameFr ?? '', nameIt: s.nameIt ?? '', descriptionFr: s.descriptionFr ?? '', descriptionIt: s.descriptionIt ?? '', kind: s.kind })
  }
  const saveEdit = () => run(async () => {
    await api(`/api/admin/delivery-stages/${editingId}`, 'PATCH', editForm)
    setEditingId(null)
    await reload()
  })
  const remove = (s: StageRow) => {
    const target = deletionTarget(s.id, stages)
    const msg = s.orderCount > 0
      ? `Hay ${s.orderCount} pedido${s.orderCount === 1 ? '' : 's'} en "${s.nameEs}". ` +
        (target ? `Si la borrás, pasan a "${target.nameEs}" (la etapa anterior del recorrido). ` : 'Si la borrás, quedan sin etapa. ') + '¿Borrar igual?'
      : `¿Borrar la etapa "${s.nameEs}"?`
    if (!window.confirm(msg)) return
    run(async () => {
      const data = await api(`/api/admin/delivery-stages/${s.id}`, 'DELETE')
      await reload()
      if (data.moved > 0) setNotice(`Se movieron ${data.moved} pedido${data.moved === 1 ? '' : 's'} a "${data.targetName}".`)
    })
  }
  const createSuggested = () => run(async () => {
    for (const s of SUGGESTED_STAGES) await api('/api/admin/delivery-stages', 'POST', s)
    await reload()
    setNotice('Se crearon las etapas sugeridas. Podés editarlas o borrarlas cuando quieras.')
  })

  // ── Vista previa: cómo lo ve el comprador, con el camioncito real ─────────
  const plain: StageLike[] = useMemo(
    () => stages.map(s => ({ id: s.id, seq: s.seq, nameEs: s.nameEs, nameEn: s.nameEn, descriptionEs: s.descriptionEs, descriptionEn: s.descriptionEn, nameFr: s.nameFr, nameIt: s.nameIt, descriptionFr: s.descriptionFr, descriptionIt: s.descriptionIt, kind: s.kind })),
    [stages],
  )
  const pvCurrent = plain.find(s => s.id === pvId) ?? initialStage(plain)
  const tracking = useMemo(() => {
    if (!pvCurrent) return null
    const main = plain.filter(s => isMainPathKind(s.kind))
    let reachedMain = main
    if (isMainPathKind(pvCurrent.kind)) reachedMain = main.slice(0, main.findIndex(s => s.id === pvCurrent.id) + 1)
    else if (pvCurrent.kind === 'CANCELLED') reachedMain = main.slice(0, Math.max(1, main.length - 1))   // se cancela antes de la entrega
    const stageEvents = reachedMain.map((s, i) => ({ stageId: s.id, createdAt: new Date(Date.UTC(2026, 0, 5 + i, 10, 0)) }))
    if (!isMainPathKind(pvCurrent.kind)) stageEvents.push({ stageId: pvCurrent.id, createdAt: new Date(Date.UTC(2026, 0, 20, 10, 0)) })
    return buildTracking({
      status: 'PAID', createdAt: '2026-01-04T10:00:00Z', updatedAt: '2026-01-21T10:00:00Z', events: [], lang: pvLang,
      stages: plain, currentStageId: pvCurrent.id, stageEvents,
    })
  }, [plain, pvCurrent, pvLang])

  const noStages = stages.length === 0

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="bg-white border border-dior-gray-200 px-5 py-4 space-y-1.5">
        <p className="font-body text-[13px] text-dior-black">Estas son las etapas del seguimiento de envío. Aparecen en el desplegable de cada pedido y en el recorrido que ve el comprador.</p>
        <ul className="font-body text-[12px] text-dior-gray-600 list-disc pl-5 space-y-1">
          <li>El orden es el de creación: la primera que creás es el punto de partida y cada nueva va al final.</li>
          <li>El tipo define el color y el efecto sobre el pedido. <strong>Entrega cancelada</strong> y <strong>Devolución</strong> solo se muestran al comprador cuando le tocan a su pedido.</li>
          <li>Si borrás una etapa con pedidos, pasan a la etapa anterior del recorrido.</li>
        </ul>
      </div>

      {error  && <p role="alert"  className="font-body text-sm text-red-600 bg-red-50 border border-red-200 px-4 py-3">{error}</p>}
      {notice && <p role="status" className="font-body text-sm text-green-700 bg-green-50 border border-green-200 px-4 py-3">{notice}</p>}

      {/* Lista */}
      <section>
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-3">ETAPAS ({stages.length}/{MAX_STAGES})</p>
        {noStages ? (
          <div className="bg-white border border-dior-gray-200 px-6 py-10 text-center space-y-4">
            <p className="font-body text-sm text-dior-gray-500">Todavía no hay etapas. Mientras no crees ninguna, el sitio usa el recorrido de siempre.</p>
            <button type="button" onClick={createSuggested} disabled={busy}
              className="btn-dior px-6 py-3 text-[10px] disabled:opacity-40">CREAR ETAPAS SUGERIDAS</button>
            <p className="font-body text-[11px] text-dior-gray-400">Crea En la tienda, Enviado, En distribución, Entregado, Entrega cancelada y Devolución, con textos en español e inglés.</p>
          </div>
        ) : (
          <ol className="space-y-2">
            {stages.map((s, i) => (
              <li key={s.id} data-testid="stage-row" className="bg-white border border-dior-gray-200 px-4 py-3">
                {editingId === s.id ? (
                  <div className="space-y-4" data-testid="edit-form">
                    <StageFields form={editForm} setForm={setEditForm} disabled={busy} onlyNormal={false} />
                    <div className="flex gap-2">
                      <button type="button" onClick={saveEdit} disabled={busy} className="btn-dior px-5 py-2.5 text-[10px] disabled:opacity-40">GUARDAR</button>
                      <button type="button" onClick={() => { setEditingId(null); setError('') }} disabled={busy} className="btn-dior-outline px-5 py-2.5 text-[10px] disabled:opacity-40">CANCELAR</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <span className="shrink-0 w-7 h-7 rounded-full bg-dior-black text-white font-body text-[12px] flex items-center justify-center mt-0.5">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-body text-sm font-medium text-dior-black break-words">{s.nameEs}</p>
                        <span className={`label-dior text-[8px] px-2 py-0.5 ${KIND_BADGE[s.kind]}`}>{KIND_LABEL[s.kind].toUpperCase()}</span>
                      </div>
                      <p className="font-body text-[12px] text-dior-gray-400 break-words">{[s.nameEn || '(sin nombre en inglés)', s.nameFr, s.nameIt].filter(Boolean).join(' · ')}</p>
                      {s.descriptionEs && <p className="font-body text-[12px] text-dior-gray-600 mt-1 break-words">{s.descriptionEs}</p>}
                      <p className="font-body text-[11px] text-dior-gray-400 mt-1">{s.orderCount} pedido{s.orderCount === 1 ? '' : 's'}{i === 0 ? ' · punto de partida' : ''}</p>
                    </div>
                    <div className="shrink-0 flex flex-col sm:flex-row gap-2">
                      <button type="button" onClick={() => startEdit(s)} disabled={busy} className="label-dior text-[9px] px-3 py-2 border border-dior-gray-300 hover:border-dior-black disabled:opacity-40">EDITAR</button>
                      <button type="button" onClick={() => remove(s)} disabled={busy} className="label-dior text-[9px] px-3 py-2 border border-red-200 text-red-600 hover:border-red-500 disabled:opacity-40">BORRAR</button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* Nueva etapa */}
      {stages.length < MAX_STAGES ? (
        <section className="bg-white border border-dior-gray-200 px-5 py-5 space-y-4" data-testid="new-form">
          <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em]">NUEVA ETAPA</p>
          <StageFields form={form} setForm={setForm} disabled={busy} onlyNormal={noStages} />
          <button type="button" onClick={create} disabled={busy || !form.nameEs.trim()} className="btn-dior px-6 py-3 text-[10px] disabled:opacity-40">
            {busy ? 'GUARDANDO...' : 'CREAR ETAPA'}
          </button>
        </section>
      ) : (
        <p className="font-body text-[12px] text-dior-gray-500">Llegaste al máximo de {MAX_STAGES} etapas. Borrá alguna para crear otra.</p>
      )}

      {/* Vista previa */}
      {tracking && pvCurrent && (
        <section className="bg-white border border-dior-gray-200 px-5 py-5 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em]">ASÍ LO VE EL COMPRADOR</p>
            <div className="flex flex-wrap items-center gap-3">
              <select aria-label="Pedido en la etapa" className="font-body text-[12px] border border-dior-gray-300 px-2 py-1.5 bg-white" value={pvCurrent.id} onChange={e => setPvId(e.target.value)}>
                {plain.map(s => <option key={s.id} value={s.id}>Pedido en: {s.nameEs}</option>)}
              </select>
              <div className="flex">
                {(['es', 'en'] as const).map(l => (
                  <button key={l} type="button" onClick={() => setPvLang(l)} aria-pressed={pvLang === l}
                    className={`label-dior text-[9px] px-3 py-1.5 border ${pvLang === l ? 'bg-dior-black text-white border-dior-black' : 'border-dior-gray-300 text-dior-gray-500'}`}>{l.toUpperCase()}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="pt-2">
            <OrderTracker key={`${pvCurrent.id}-${pvLang}-${plain.length}`} tracking={tracking} lang={pvLang} />
            <p className="font-body text-sm text-center mt-8 text-dior-black">{tracking.headline}</p>
            {tracking.detail && <p className="font-body text-[12px] text-center mt-1 text-dior-gray-500">{tracking.detail}</p>}
          </div>
          <p className="font-body text-[11px] text-dior-gray-400 text-center">Vista de ejemplo con fechas ficticias. Las paradas de cancelación y devolución se ven solo cuando le tocan al pedido.</p>
        </section>
      )}
    </div>
  )
}
