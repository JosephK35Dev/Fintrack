import { useEffect, useMemo, useState } from 'react'
import { CalendarClock, Check, ChevronDown, CreditCard, Plus, Wallet } from 'lucide-react'
import type { Store } from '../../../lib'
import { money } from '../../../lib'
import { btn, btnGhost, Card, Empty, Field, inp, Modal } from '../../../shared/ui'
import { getMovimientos } from '../services/movimientos'
import { CONFIG_TARJETA_INICIAL, confirmCuotaTarjeta, createCompraTarjeta, estimarPrimerVencimiento, getComprasTarjeta, getConfigTarjeta, saveConfigTarjeta, type CompraTarjeta, type ConfigTarjeta, type CuotaTarjeta } from '../services/comprasTarjeta'
import type { CategoriaRecurrente } from '../services/gastosRecurrentes'

type PurchaseForm = {
  descripcion: string
  tarjeta: string
  montoTotal: number
  cantidadCuotas: number
  fechaCompra: string
  primeraFechaPago: string
  categoriaId: string
  carteraId: string
  gmfAplicado: boolean
}

const isoToday = () => {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
const prettyDate = (value: string) => new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' }).format(new Date(`${value.slice(0, 10)}T12:00:00`))

function PurchaseModal({ s, categories, config, onClose, onSave }: { s: Store; categories: CategoriaRecurrente[]; config: ConfigTarjeta; onClose: () => void; onSave: (form: PurchaseForm) => Promise<void> }) {
  const [form, setForm] = useState<PurchaseForm>({
    descripcion: '', tarjeta: 'Mi tarjeta', montoTotal: 0, cantidadCuotas: 1,
    fechaCompra: isoToday(), primeraFechaPago: estimarPrimerVencimiento(isoToday(), config), categoriaId: categories[0]?.id ?? '',
    carteraId: s.carts[0]?.id ?? '', gmfAplicado: Boolean(s.carts[0]?.aplicaGmf),
  })
  const [saving, setSaving] = useState(false)
  const installment = form.cantidadCuotas > 0 ? Math.floor(form.montoTotal / form.cantidadCuotas) : 0
  const wallet = s.carts.find(item => item.id === form.carteraId)
  const valid = form.descripcion.trim() && form.tarjeta.trim() && form.montoTotal >= form.cantidadCuotas && form.cantidadCuotas >= 1 && form.categoriaId && form.carteraId && form.fechaCompra && form.primeraFechaPago >= form.fechaCompra
  const submit = async () => {
    if (!valid || saving) return
    setSaving(true)
    try { await onSave(form) } finally { setSaving(false) }
  }
  return <Modal title="Nueva compra a cuotas" onClose={onClose} position="lower">
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="¿Qué compraste?"><input autoFocus className={inp} value={form.descripcion} onChange={event => setForm({ ...form, descripcion: event.target.value })} placeholder="Ej. Computador" /></Field>
        <Field label="Tarjeta (nombre para identificarla)"><input className={inp} value={form.tarjeta} onChange={event => setForm({ ...form, tarjeta: event.target.value })} placeholder="Ej. Visa Bancolombia" /></Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Valor total"><input className={inp} type="number" min="1" step="1000" inputMode="numeric" value={form.montoTotal || ''} onChange={event => setForm({ ...form, montoTotal: Math.max(0, Number(event.target.value)) })} placeholder="0" /></Field>
        <Field label="Número de cuotas"><input className={inp} type="number" min="1" max="120" step="1" inputMode="numeric" value={form.cantidadCuotas} onChange={event => setForm({ ...form, cantidadCuotas: Math.min(120, Math.max(1, Math.trunc(Number(event.target.value) || 1))) })} /></Field>
      </div>
      {form.montoTotal > 0 && <div className="rounded-xl border border-brand/15 bg-brand/[0.045] p-3 text-xs text-mute">Cuotas aproximadas de <b className="text-ink">{money(installment)}</b>{form.montoTotal % form.cantidadCuotas ? `; la última será de ${money(form.montoTotal - installment * (form.cantidadCuotas - 1))}` : ''}. El valor total se conserva exacto.</div>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Fecha de compra"><input className={inp} type="date" value={form.fechaCompra} onChange={event => { const fechaCompra = event.target.value; setForm({ ...form, fechaCompra, primeraFechaPago: estimarPrimerVencimiento(fechaCompra, config) }) }} /></Field>
        <Field label="Primer vencimiento estimado"><input className={inp} type="date" value={form.primeraFechaPago} onChange={event => setForm({ ...form, primeraFechaPago: event.target.value })} /></Field>
      </div>
      <p className="-mt-2 text-[10px] leading-relaxed text-mute">Se estima con tu fecha de corte y límite de pago. Confirma o ajusta la fecha si el banco muestra un vencimiento distinto.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Categoría del gasto"><select className={inp} value={form.categoriaId} onChange={event => setForm({ ...form, categoriaId: event.target.value })}><option value="" disabled>Selecciona una categoría</option>{categories.map(category => <option key={category.id} value={category.id}>{category.nombre}</option>)}</select></Field>
        <Field label="Cartera para registrar cada pago"><select className={inp} value={form.carteraId} onChange={event => { const carteraId = event.target.value; const selected = s.carts.find(item => item.id === carteraId); setForm({ ...form, carteraId, gmfAplicado: Boolean(selected?.aplicaGmf) }) }}>{s.carts.map(item => <option key={item.id} value={item.id}>{item.nombre}</option>)}</select></Field>
      </div>
      {wallet && <label className="flex items-start gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 text-sm text-mute"><input type="checkbox" className="mt-0.5 accent-[#70d6a5]" checked={form.gmfAplicado} onChange={event => setForm({ ...form, gmfAplicado: event.target.checked })} /><span>Aplicar 4×1000 a cada cuota al registrarla{wallet.aplicaGmf ? ' (activo por defecto)' : ''}</span></label>}
      <p className="text-xs leading-relaxed text-mute">La compra no entra completa como gasto al crearla. Cada cuota se registra como gasto y descuenta de la cartera cuando confirmes que la pagaste.</p>
      <button type="button" disabled={!valid || saving || !s.carts.length || !categories.length} className={`${btn} w-full justify-center`} onClick={() => void submit()}>{saving ? 'Guardando…' : 'Programar cuotas'}</button>
    </div>
  </Modal>
}

export function CardInstallments({ s, categories }: { s: Store; categories: CategoriaRecurrente[] }) {
  const [purchases, setPurchases] = useState<CompraTarjeta[]>([])
  const [config, setConfig] = useState<ConfigTarjeta>(CONFIG_TARJETA_INICIAL)
  const [configSaved, setConfigSaved] = useState(false)
  const [settingsSaving, setSettingsSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const today = isoToday()
  const refresh = async () => setPurchases(await getComprasTarjeta())

  useEffect(() => {
    let alive = true
    Promise.allSettled([getComprasTarjeta(), getConfigTarjeta()]).then(([purchasesResult, configResult]) => {
      if (!alive) return
      if (purchasesResult.status === 'fulfilled') { setPurchases(purchasesResult.value); setLoadError(false) }
      else { console.error('No se pudieron cargar las compras a cuotas:', purchasesResult.reason); setLoadError(true) }
      if (configResult.status === 'fulfilled' && configResult.value) { setConfig(configResult.value); setConfigSaved(true) }
      else if (configResult.status === 'rejected') console.error('No se pudo cargar la configuración de la tarjeta:', configResult.reason)
    }).finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  const pending = useMemo(() => purchases.flatMap(purchase => purchase.cuotas.filter(item => !item.pagadaEn).map(item => ({ purchase, installment: item }))), [purchases])
  const due = pending.filter(item => item.installment.fechaVencimiento <= today)
  const monthlyUnpaid = pending.filter(item => item.installment.fechaVencimiento.slice(0, 7) === today.slice(0, 7)).reduce((sum, item) => sum + item.installment.monto, 0)
  const categoryName = (id: string) => categories.find(item => item.id === id)?.nombre ?? 'Categoría eliminada'

  const saveSettings = async () => {
    setSettingsSaving(true)
    try {
      await saveConfigTarjeta(config)
      setConfigSaved(true)
      s.showAlert({ title: 'Fechas de tarjeta guardadas', message: `Corte el día ${config.diaCorte}, pago límite el día ${config.diaPago}. El aviso se generará desde las 12:00 p. m. con ${config.diasAviso} días de anticipación.`, variant: 'info', confirmText: 'Entendido' })
    } catch (error) {
      console.error('No se pudo guardar la configuración de la tarjeta:', error)
      s.showAlert({ title: 'No se guardó la configuración', message: 'Aplica supabase/compras_tarjeta.sql en Supabase y vuelve a intentarlo.', variant: 'danger', confirmText: 'Entendido' })
    } finally { setSettingsSaving(false) }
  }

  const savePurchase = async (form: PurchaseForm) => {
    try {
      await createCompraTarjeta({ ...form, descripcion: form.descripcion.trim(), tarjeta: form.tarjeta.trim(), cantidadCuotas: Math.trunc(form.cantidadCuotas) })
      await refresh()
      setFormOpen(false)
    } catch (error) {
      console.error('No se pudo crear la compra a cuotas:', error)
      s.showAlert({ title: 'No se pudo programar la compra', message: 'Revisa los datos y confirma que aplicaste supabase/compras_tarjeta.sql en Supabase.', variant: 'danger', confirmText: 'Entendido' })
    }
  }

  const confirmPayment = async (installment: CuotaTarjeta) => {
    setBusyId(installment.id)
    try {
      await confirmCuotaTarjeta(installment.id)
      await refresh()
      try { s.setMovs(await getMovimientos()) } catch (error) { console.error('La cuota se registró, pero no se actualizó la lista de movimientos:', error) }
    } catch (error) {
      console.error('No se pudo registrar la cuota:', error)
      s.showAlert({ title: 'No se pudo registrar la cuota', message: 'Verifica que la cuota esté vencida y siga pendiente.', variant: 'warning', confirmText: 'Entendido' })
    } finally { setBusyId(null) }
  }

  const requestConfirm = (purchase: CompraTarjeta, installment: CuotaTarjeta) => {
    const wallet = s.carts.find(item => item.id === purchase.carteraId)
    const gmf = purchase.gmfAplicado ? ` Se sumará el GMF estimado de ${money(Math.round(installment.monto * 4 / 1000))}.` : ''
    s.showAlert({
      title: 'Confirmar cuota pagada',
      message: `Se registrará la cuota ${installment.numero}/${purchase.cantidadCuotas} de “${purchase.descripcion}” por ${money(installment.monto)} como gasto de ${categoryName(purchase.categoriaId)} desde ${wallet?.nombre ?? 'la cartera elegida'}.${gmf}`,
      variant: 'info', confirmText: 'Registrar gasto', cancelText: 'Ahora no',
      onConfirm: () => { void confirmPayment(installment) },
    })
  }

  const installmentRow = (purchase: CompraTarjeta, installment: CuotaTarjeta) => {
    const isDue = !installment.pagadaEn && installment.fechaVencimiento <= today
    const isPending = !installment.pagadaEn
    return <div key={installment.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.055] bg-white/[0.02] px-3 py-2"><span className="min-w-0 text-xs"><b className="font-medium">Cuota {installment.numero}/{purchase.cantidadCuotas}</b><span className="ml-2 text-mute">{prettyDate(installment.fechaVencimiento)}</span>{installment.pagadaEn && <span className="ml-2 text-brand">Pagada</span>}{isDue && <span className="ml-2 text-[#f5b85c]">Por confirmar</span>}{isPending && !isDue && <span className="ml-2 text-mute">Programada</span>}</span><span className="ml-auto flex items-center gap-2"><b className="text-xs tabular-nums">{money(installment.monto)}</b>{isPending && <button type="button" disabled={busyId === installment.id} onClick={() => requestConfirm(purchase, installment)} className={`${btn} min-h-8 px-2.5 py-1.5 text-[10px]`}><Check size={12} />{busyId === installment.id ? 'Guardando…' : 'Registrar pago'}</button>}</span></div>
  }

  if (loadError) return <Card><Empty t="No se pudieron cargar las compras a cuotas. Aplica primero supabase/compras_tarjeta.sql en Supabase y vuelve a abrir esta sección." icon={<CreditCard size={20} />} /></Card>
  if (loading) return <Card><p className="text-sm text-mute">Cargando compras a cuotas…</p></Card>

  return <div className="space-y-4">
    <div className="flex justify-end"><button type="button" disabled={!s.carts.length || !categories.length} onClick={() => setFormOpen(true)} className={btn}><Plus size={16} />Nueva compra a cuotas</button></div>
    <Card className="p-4 sm:p-5">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0"><b className="block text-sm font-semibold">Fechas y avisos de la tarjeta</b><span className="mt-1 block truncate text-[11px] text-mute">Corte {config.diaCorte} · Pago {config.diaPago} · Aviso {config.diasAviso} días antes, 12:00 p. m.{!configSaved ? ' · Revisa y guarda' : ''}</span></span>
          <ChevronDown size={17} className="shrink-0 text-mute transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-4 border-t border-white/[0.07] pt-4">
          <p className="mb-3 text-xs text-mute">Edita los días del ciclo y la anticipación del aviso. FinTrack revisa las cuotas desde el mediodía cuando está abierto.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Día de corte"><input className={inp} type="number" min="1" max="31" value={config.diaCorte} onChange={event => { setConfigSaved(false); setConfig({ ...config, diaCorte: Math.min(31, Math.max(1, Number(event.target.value) || 1)) }) }} /></Field>
            <Field label="Día límite de pago"><input className={inp} type="number" min="1" max="31" value={config.diaPago} onChange={event => { setConfigSaved(false); setConfig({ ...config, diaPago: Math.min(31, Math.max(1, Number(event.target.value) || 1)) }) }} /></Field>
            <Field label="Avisar con cuántos días"><input className={inp} type="number" min="0" max="14" value={config.diasAviso} onChange={event => { setConfigSaved(false); setConfig({ ...config, diasAviso: Math.min(14, Math.max(0, Number(event.target.value) || 0)) }) }} /></Field>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className={`text-[10px] ${configSaved ? 'text-mute' : 'text-[#f5b85c]'}`}>{configSaved ? 'Configuración guardada. Aviso fijo a las 12:00 p. m.' : 'Valores iniciales: corte 13, pago 2 y aviso 2 días antes. Guarda para activarlos.'}</p><button type="button" disabled={settingsSaving} onClick={() => void saveSettings()} className={`${btnGhost} min-h-9 px-3 py-2 text-xs`}>{settingsSaving ? 'Guardando…' : 'Guardar fechas'}</button></div>
        </div>
      </details>
    </Card>
    <div className="grid gap-3 sm:grid-cols-2">
      <Card className="flex items-center gap-3 p-4"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#f5b85c]/10 text-[#f5b85c]"><CalendarClock size={17} /></span><div><p className="text-[11px] text-mute">Cuotas por confirmar</p><b className="text-lg tabular-nums">{due.length}</b></div></Card>
      <Card className="flex items-center gap-3 p-4"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand/10 text-brand"><Wallet size={17} /></span><div><p className="text-[11px] text-mute">Programado para este mes</p><b className="text-lg tabular-nums">{money(monthlyUnpaid)}</b></div></Card>
    </div>
    {due.length > 0 && <div className="flex items-start gap-3 rounded-2xl border border-[#f5b85c]/25 bg-[#362a16]/60 p-4"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#f5b85c]/10 text-[#f5b85c]"><CalendarClock size={17} /></span><div><h2 className="text-sm font-semibold text-[#f5b85c]">Hay {due.length} {due.length === 1 ? 'cuota por confirmar' : 'cuotas por confirmar'}</h2><p className="mt-1 text-xs leading-relaxed text-mute">Confirma cada una cuando hayas pagado la tarjeta. No se registran automáticamente.</p></div></div>}
    {purchases.length === 0 ? <Card><Empty t="Todavía no tienes compras a cuotas. Programa una para ver sus vencimientos y confirmar cada pago." icon={<CreditCard size={20} />} /></Card> : <div className="space-y-3">{purchases.map(purchase => {
      const paidCount = purchase.cuotas.filter(item => item.pagadaEn).length
      const remaining = purchase.cuotas.filter(item => !item.pagadaEn)
      const nextThree = remaining.slice(0, 3)
      const progress = purchase.cantidadCuotas ? paidCount / purchase.cantidadCuotas * 100 : 0
      return <Card key={purchase.id} className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{purchase.descripcion}</h3><span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] text-mute">{purchase.tarjeta}</span>{remaining.length === 0 && <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand">Completada</span>}</div><p className="mt-1 text-xs text-mute">{categoryName(purchase.categoriaId)} · Comprada {prettyDate(purchase.fechaCompra)}</p></div><div className="sm:text-right"><p className="text-xs text-mute">Total financiado</p><b className="text-lg tabular-nums">{money(purchase.montoTotal)}</b></div></div>
        <div className="mt-3 flex items-center justify-between text-[10px] text-mute"><span>{paidCount} de {purchase.cantidadCuotas} cuotas pagadas</span><span>{remaining.length ? `${remaining.length} pendientes` : 'Sin saldo pendiente'}</span></div><div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress}%` }} /></div>
        {nextThree.length > 0 && <div className="mt-3 space-y-2">{nextThree.map(installment => installmentRow(purchase, installment))}</div>}
        {purchase.cuotas.length > 3 && <details className="mt-3 border-t border-white/[0.06] pt-3"><summary className="cursor-pointer text-xs font-medium text-mute hover:text-ink">Ver historial y todas las cuotas</summary><div className="mt-3 space-y-2">{purchase.cuotas.map(installment => installmentRow(purchase, installment))}</div></details>}
      </Card>
    })}</div>}
    <p className="text-[11px] leading-relaxed text-mute">Cada cuota solo entra al presupuesto y a tus gastos cuando confirmas el pago. No registres además el valor total ni el pago de la tarjeta como otro gasto, para evitar duplicarlo.</p>
    {formOpen && <PurchaseModal s={s} categories={categories} config={config} onClose={() => setFormOpen(false)} onSave={savePurchase} />}
  </div>
}
