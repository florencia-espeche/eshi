'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { StageLike } from '@/lib/delivery-stages'
import { buildOrderGroups, selectOptions, selectValue, badgeFor, requestBody, patchAfterChange } from '@/lib/order-groups'
import { adminErrorMessage } from '@/lib/admin-errors'

type OrderStatus = 'PENDING'|'PAID'|'PROCESSING'|'SHIPPED'|'DELIVERED'|'CANCELLED'|'REFUNDED'

interface OrderItem { id: string; quantity: number; price: number; product: { name: string } | null; imageUrl?: string | null; color?: string | null; size?: string | null }
interface Order {
  id: string; status: OrderStatus; deliveryStageId?: string | null; total: number; subtotal: number; shipping: number
  createdAt: string
  user:    { name: string | null; email: string | null } | null
  address: { firstName: string; lastName: string; city: string; country: string } | null
  items:   OrderItem[]
}

// Fila de un producto del pedido: foto del color comprado, nombre, color, talle, cantidad y precio.
function ItemRow({ item }: { item: OrderItem }) {
  const name = item.product?.name ?? 'Eliminado'
  const meta = [item.color, item.size].filter(Boolean).join(' · ')
  return (
    <div className="flex items-center gap-3">
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.imageUrl} alt={name} loading="lazy" className="h-14 w-11 shrink-0 object-cover bg-dior-gray-100 border border-dior-gray-200" />
      ) : (
        <div className="h-14 w-11 shrink-0 bg-dior-gray-100 border border-dior-gray-200" aria-hidden="true" />
      )}
      <div className="min-w-0 flex-1">
        <p className="font-body text-[12px] text-dior-black">{name} <span className="text-dior-gray-400">×{item.quantity}</span></p>
        {meta && <p className="font-body text-[11px] text-dior-gray-500">{meta}</p>}
      </div>
      <span className="font-body text-[12px] text-dior-gray-600 shrink-0">${Number(item.price).toFixed(2)}</span>
    </div>
  )
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

type Patch = { status: OrderStatus; deliveryStageId: string | null }

// Envía el cambio de un pedido (una etapa, o Pendiente de pago / Cancelado) y devuelve lo que
// hay que reflejar en pantalla, o el error para mostrarlo.
async function sendChange(order: Order, value: string): Promise<{ ok: true; patch: Patch } | { ok: false; error: string }> {
  try {
    const res  = await fetch('/api/admin/orders', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody(order.id, value)),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: adminErrorMessage(res.status, data.error) }
    return { ok: true, patch: patchAfterChange(value, order, data) as Patch }
  } catch {
    return { ok: false, error: 'Error de red' }
  }
}

function OrderRow({ order, stages, onChanged }: { order: Order; stages: StageLike[]; onChanged: (id: string, p: Patch) => void }) {
  const [saving,  setSaving]  = useState(false)
  const [errMsg,  setErrMsg]  = useState('')
  const [open,    setOpen]    = useState(false)

  const change = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSaving(true); setErrMsg('')
    const r = await sendChange(order, e.target.value)
    setSaving(false)
    if (!r.ok) { setErrMsg(r.error); return }
    onChanged(order.id, r.patch)
  }
  const badge = badgeFor(order, stages)

  return (
    <>
      <tr className="border-b border-dior-gray-100 hover:bg-dior-gray-50 transition-colors cursor-pointer"
        onClick={() => setOpen(o => !o)}>
        <td className="py-3 px-4">
          <p className="font-mono text-[11px] text-dior-gray-500">{order.id.slice(-8).toUpperCase()}</p>
        </td>
        <td className="py-3 px-4">
          <p className="font-body text-sm text-dior-black">{order.user?.name ?? '—'}</p>
          <p className="font-body text-[11px] text-dior-gray-400">{order.user?.email ?? ''}</p>
        </td>
        <td className="py-3 px-4 font-body text-[12px] text-dior-gray-600 whitespace-nowrap">{fmt(order.createdAt)}</td>
        <td className="py-3 px-4">
          <p className="font-body text-sm font-medium text-dior-black">${Number(order.total).toFixed(2)}</p>
          <p className="font-body text-[10px] text-dior-gray-400">{order.items.length} items</p>
        </td>
        <td className="py-3 px-4">
          <span className={`label-dior text-[8px] px-2 py-1 ${badge.className}`}>
            {badge.label}
          </span>
        </td>
        <td className="py-3 px-4" onClick={e => e.stopPropagation()}>
          <div className="flex items-center gap-2 flex-wrap">
            <select value={selectValue(order, stages)} onChange={change} disabled={saving}
              className="font-body text-[12px] border border-dior-gray-300 px-2 py-1.5 outline-none focus:border-dior-black bg-white disabled:opacity-40 cursor-pointer min-w-[140px]">
              {selectOptions(order, stages).map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            {saving && <span className="label-dior text-[9px] text-dior-gray-400 animate-pulse">guardando...</span>}
            {errMsg && <span className="label-dior text-[9px] text-red-500">{errMsg}</span>}
          </div>
        </td>
        <td className="py-3 px-4">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
            className="text-dior-gray-400 transition-transform" style={{ transform: open ? 'rotate(180deg)' : 'none' }}>
            <path d="m6 9 6 6 6-6"/>
          </svg>
        </td>
      </tr>

      {/* Expanded */}
      {open && (
        <tr className="bg-dior-gray-50 border-b border-dior-gray-200">
          <td colSpan={7} className="px-6 py-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Products */}
              <div>
                <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] mb-2">PRODUCTOS</p>
                <div className="space-y-1.5">
                  {order.items.map(item => (
                    <ItemRow key={item.id} item={item} />
                  ))}
                </div>
                <div className="border-t border-dior-gray-200 mt-3 pt-2 space-y-1">
                  <div className="flex justify-between font-body text-[11px] text-dior-gray-500"><span>Subtotal</span><span>${Number(order.subtotal).toFixed(2)}</span></div>
                  <div className="flex justify-between font-body text-[11px] text-dior-gray-500"><span>Envio</span><span>${Number(order.shipping).toFixed(2)}</span></div>
                  <div className="flex justify-between font-body text-sm font-medium text-dior-black"><span>Total</span><span>${Number(order.total).toFixed(2)}</span></div>
                </div>
              </div>
              {/* Address */}
              <div>
                <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] mb-2">DIRECCION DE ENTREGA</p>
                {order.address ? (
                  <div className="font-body text-[13px] text-dior-black space-y-0.5">
                    <p className="font-medium">{order.address.firstName} {order.address.lastName}</p>
                    <p className="text-dior-gray-500">{order.address.city}, {order.address.country}</p>
                  </div>
                ) : <p className="font-body text-[12px] text-dior-gray-400">Sin direccion</p>}
              </div>
              {/* Meta */}
              <div>
                <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] mb-2">DATOS</p>
                <div className="space-y-1.5">
                  <div>
                    <p className="label-dior text-[8px] text-dior-gray-400">FECHA</p>
                    <p className="font-body text-[12px] text-dior-black">{fmt(order.createdAt)}</p>
                  </div>
                  <div>
                    <p className="label-dior text-[8px] text-dior-gray-400">ID PEDIDO</p>
                    <p className="font-mono text-[10px] text-dior-gray-500 break-all">{order.id}</p>
                  </div>
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

export function OrdersTable({ initialOrders, stages = [] }: {
  initialOrders: Order[]
  stages?:       StageLike[]
  statMap?:      Record<string, { count: number; total: number }>   // ya no se usa; se acepta para no romper llamadas anteriores
}) {
  const [orders,      setOrders] = useState<Order[]>(initialOrders)
  const [activeGroup, setGroup]  = useState<string>('all')
  const [openMobileId, setOpenMobileId] = useState<string | null>(null)
  const [savingId,  setSavingId]  = useState<string | null>(null)
  const [cardError, setCardError] = useState<{ id: string; msg: string } | null>(null)
  const router = useRouter()

  const handleChanged = (id: string, patch: Patch) => {
    setOrders(prev => prev.map(o => o.id === id ? { ...o, ...patch } : o))
    router.refresh()
  }

  const groups = useMemo(() => buildOrderGroups(stages, orders), [stages, orders])
  const activeFn = groups.find(g => g.key === activeGroup)?.match
  const filtered = activeGroup === 'all' || !activeFn ? orders : orders.filter(activeFn)

  const filteredTotal = filtered.reduce((a, o) => a + Number(o.total), 0)
  const filteredAvg   = filtered.length ? filteredTotal / filtered.length : 0

  return (
    <div className="space-y-4">

      {/* Tabs */}
      <div className="flex items-center gap-0 border-b border-dior-gray-200 overflow-x-auto">
        <button onClick={() => setGroup('all')}
          className={`label-dior text-[9px] px-5 py-3 border-b-2 transition-colors whitespace-nowrap tracking-[0.15em] ${activeGroup==='all'?'border-dior-black text-dior-black':'border-transparent text-dior-gray-400 hover:text-dior-black'}`}>
          TODOS ({orders.length})
        </button>
        {groups.map(grp => {
          const count = orders.filter(grp.match).length
          return (
            <button key={grp.key} onClick={() => setGroup(grp.key)}
              className={`label-dior text-[9px] px-5 py-3 border-b-2 transition-colors whitespace-nowrap tracking-[0.15em] ${activeGroup===grp.key?'border-dior-black text-dior-black':'border-transparent text-dior-gray-400 hover:text-dior-black'}`}>
              {grp.label.toUpperCase()} ({count})
            </button>
          )
        })}
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white border border-dior-gray-200">
          <p className="font-body text-sm text-dior-gray-400">Sin pedidos en esta categoria.</p>
        </div>
      ) : (
        <>
          {/* Mobile: cards */}
          <div className="sm:hidden space-y-3">
            {filtered.map(order => {
              const isOpen = openMobileId === order.id
              const badge  = badgeFor(order, stages)
              return (
              <div key={order.id} className="bg-white border border-dior-gray-200 px-4 py-3 space-y-2">
                <div
                  className="flex items-start justify-between gap-2 cursor-pointer"
                  onClick={() => setOpenMobileId(isOpen ? null : order.id)}
                >
                  <div>
                    <p className="font-mono text-[11px] text-dior-gray-500">{order.id.slice(-8).toUpperCase()}</p>
                    <p className="font-body text-sm text-dior-black">{order.user?.name ?? '—'}</p>
                    <p className="font-body text-[11px] text-dior-gray-400">{order.user?.email ?? ''}</p>
                  </div>
                  <div className="text-right shrink-0 flex items-start gap-2">
                    <div>
                      <p className="font-body text-sm font-medium">${Number(order.total).toFixed(2)}</p>
                      <span className={`label-dior text-[8px] px-2 py-0.5 ${badge.className}`}>{badge.label}</span>
                    </div>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
                      className="text-dior-gray-400 transition-transform mt-1" style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}>
                      <path d="m6 9 6 6 6-6"/>
                    </svg>
                  </div>
                </div>
                <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                  <select value={selectValue(order, stages)} disabled={savingId === order.id} onChange={async e => {
                    setSavingId(order.id); setCardError(null)
                    const r = await sendChange(order, e.target.value)
                    setSavingId(null)
                    if (r.ok) handleChanged(order.id, r.patch)
                    else setCardError({ id: order.id, msg: r.error })
                  }} className="font-body text-[12px] border border-dior-gray-300 px-2 py-1.5 outline-none bg-white flex-1 disabled:opacity-40">
                    {selectOptions(order, stages).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                {savingId === order.id && (
                  <p className="label-dior text-[9px] text-dior-gray-400 animate-pulse">guardando...</p>
                )}
                {cardError?.id === order.id && (
                  <p role="alert" className="label-dior text-[9px] text-red-500 leading-snug">{cardError.msg}</p>
                )}

                {isOpen && (
                  <div className="border-t border-dior-gray-200 pt-3 mt-2 space-y-4">
                    {/* Productos */}
                    <div>
                      <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] mb-2">PRODUCTOS</p>
                      <div className="space-y-1.5">
                        {order.items.map(item => (
                          <ItemRow key={item.id} item={item} />
                        ))}
                      </div>
                      <div className="border-t border-dior-gray-200 mt-3 pt-2 space-y-1">
                        <div className="flex justify-between font-body text-[11px] text-dior-gray-500"><span>Subtotal</span><span>${Number(order.subtotal).toFixed(2)}</span></div>
                        <div className="flex justify-between font-body text-[11px] text-dior-gray-500"><span>Envio</span><span>${Number(order.shipping).toFixed(2)}</span></div>
                        <div className="flex justify-between font-body text-sm font-medium text-dior-black"><span>Total</span><span>${Number(order.total).toFixed(2)}</span></div>
                      </div>
                    </div>
                    {/* Direccion */}
                    <div>
                      <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] mb-2">DIRECCION DE ENTREGA</p>
                      {order.address ? (
                        <div className="font-body text-[13px] text-dior-black space-y-0.5">
                          <p className="font-medium">{order.address.firstName} {order.address.lastName}</p>
                          <p className="text-dior-gray-500">{order.address.city}, {order.address.country}</p>
                        </div>
                      ) : <p className="font-body text-[12px] text-dior-gray-400">Sin direccion</p>}
                    </div>
                    {/* Meta */}
                    <div>
                      <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] mb-2">DATOS</p>
                      <div className="space-y-1.5">
                        <div>
                          <p className="label-dior text-[8px] text-dior-gray-400">FECHA</p>
                          <p className="font-body text-[12px] text-dior-black">{fmt(order.createdAt)}</p>
                        </div>
                        <div>
                          <p className="label-dior text-[8px] text-dior-gray-400">ID PEDIDO</p>
                          <p className="font-mono text-[10px] text-dior-gray-500 break-all">{order.id}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              )
            })}
          </div>
          {/* Desktop: table */}
          <div className="hidden sm:block bg-white border border-dior-gray-200 overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead>
              <tr className="border-b border-dior-gray-200 bg-dior-gray-50">
                {['#','Cliente','Fecha','Monto','Estado','Cambiar Etapa',''].map((h,i) => (
                  <th key={i} className="text-left py-3 px-4 label-dior text-[9px] text-dior-gray-400 tracking-[0.1em]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(order => (
                <OrderRow key={order.id} order={order} stages={stages} onChanged={handleChanged}/>
              ))}
            </tbody>
          </table>
          </div>
        </>
      )}

      {/* Summary footer */}
      <div className="border border-dior-gray-200 bg-white px-6 py-5">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.2em] mb-4">RESUMEN</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="font-body text-[11px] text-dior-gray-500 mb-1">Mostrando</p>
            <p className="font-display text-2xl font-light">{filtered.length}</p>
            <p className="font-body text-[11px] text-dior-gray-400">pedidos</p>
          </div>
          <div>
            <p className="font-body text-[11px] text-dior-gray-500 mb-1">Total</p>
            <p className="font-display text-2xl font-light">${filteredTotal.toFixed(2)}</p>
            <p className="font-body text-[11px] text-dior-gray-400">USD</p>
          </div>
          <div>
            <p className="font-body text-[11px] text-dior-gray-500 mb-1">Promedio</p>
            <p className="font-display text-2xl font-light">${filteredAvg.toFixed(2)}</p>
            <p className="font-body text-[11px] text-dior-gray-400">por pedido</p>
          </div>
          <div>
            <p className="font-body text-[11px] text-dior-gray-500 mb-3">Por estado</p>
            <div className="space-y-1.5">
              {groups.map(g => {
                const rows = orders.filter(g.match)
                const cnt  = rows.length
                const amt  = rows.reduce((a, o) => a + Number(o.total), 0)
                return (
                  <div key={g.key} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`label-dior text-[8px] px-1.5 py-0.5 ${g.bg} ${g.color}`}>{g.label}</span>
                    </div>
                    <span className="font-body text-[11px] text-dior-gray-600">{cnt} · ${amt.toFixed(0)}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
