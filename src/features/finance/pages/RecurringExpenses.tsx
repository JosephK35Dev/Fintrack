import { useEffect, useMemo, useState } from 'react'
import { BellRing, CalendarClock, Check, CirclePause, CirclePlay, CreditCard, Pencil, Plus, Repeat, Wallet } from 'lucide-react'
import type { Cartera, Store } from '../../../lib'
import { money } from '../../../lib'
import { btn, btnGhost, Card, Empty, Field, inp, Modal, Title } from '../../../shared/ui'
import {
  confirmarGastoRecurrente,
  getCategoriasRecurrentes,
  getGastosRecurrentes,
  saveGastoRecurrente,
  setGastoRecurrenteActivo,
  type CategoriaRecurrente,
  type FrecuenciaRecurrente,
  type GastoRecurrente,
} from '../services/gastosRecurrentes'
import { getMovimientos } from '../services/movimientos'
import { CardInstallments } from './CardInstallments'

type FormState = {
  id?: string
  descripcion: string
  monto: number
  categoriaId: string
  carteraId: string
  frecuencia: FrecuenciaRecurrente
  proximaFecha: string
  gmfAplicado: boolean
  activo: boolean
}

const todayISO = () => {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
}
const notifyRecurrenceChange = () => window.dispatchEvent(new Event('fintrack:recurring-updated'))

const dateLabel = (value: string) => new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(new Date(`${value.slice(0, 10)}T12:00:00`))

const cadenceLabel: Record<FrecuenciaRecurrente, string> = {
  semanal: 'Cada semana',
  quincenal: 'Cada 15 días',
  mensual: 'Cada mes',
}

const makeForm = (categories: CategoriaRecurrente[]): FormState => ({
  descripcion: '',
  monto: 0,
  categoriaId: categories[0]?.id ?? '',
  carteraId: '',
  frecuencia: 'mensual',
  proximaFecha: todayISO(),
  gmfAplicado: false,
  activo: true,
})

function RecurringModal({
  item,
  categories,
  carts,
  onSave,
  onClose,
}: {
  item?: GastoRecurrente
  categories: CategoriaRecurrente[]
  carts: Cartera[]
  onSave: (form: FormState) => Promise<void>
  onClose: () => void
}) {
  const [form, setForm] = useState<FormState>(() => item ? {
    id: item.id,
    descripcion: item.descripcion,
    monto: item.monto,
    categoriaId: item.categoriaId,
    carteraId: item.carteraId ?? '',
    frecuencia: item.frecuencia,
    proximaFecha: item.proximaFecha.slice(0, 10),
    gmfAplicado: item.gmfAplicado,
    activo: item.activo,
  } : makeForm(categories))
  const [saving, setSaving] = useState(false)
  const ok = form.descripcion.trim() && form.monto > 0 && form.categoriaId && form.proximaFecha

  const submit = async () => {
    if (!ok || saving) return
    setSaving(true)
    try {
      await onSave(form)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={item ? 'Editar gasto recurrente' : 'Nuevo gasto recurrente'} onClose={onClose} position="lower">
      <div className="space-y-4">
        <Field label="Descripción"><input className={inp} value={form.descripcion} onChange={event => setForm({ ...form, descripcion: event.target.value })} placeholder="Ej. Plan de celular" autoFocus /></Field>
        <Field label="Monto"><input className={inp} type="number" min="1" step="1000" inputMode="numeric" value={form.monto || ''} onChange={event => setForm({ ...form, monto: Math.max(0, Number(event.target.value)) })} placeholder="0" /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Categoría"><select className={inp} value={form.categoriaId} onChange={event => setForm({ ...form, categoriaId: event.target.value })}><option value="" disabled>Selecciona una categoría</option>{categories.map(category => <option key={category.id} value={category.id}>{category.nombre}</option>)}</select></Field>
          <Field label="Cartera"><select className={inp} value={form.carteraId} onChange={event => { const carteraId = event.target.value; const cartera = carts.find(c => c.id === carteraId); setForm({ ...form, carteraId, gmfAplicado: Boolean(cartera?.aplicaGmf) }) }}><option value="">Sin cartera</option>{carts.map(cartera => <option key={cartera.id} value={cartera.id}>{cartera.nombre}</option>)}</select></Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Frecuencia"><select className={inp} value={form.frecuencia} onChange={event => setForm({ ...form, frecuencia: event.target.value as FrecuenciaRecurrente })}><option value="semanal">Cada semana</option><option value="quincenal">Cada 15 días</option><option value="mensual">Cada mes</option></select></Field>
          <Field label="Próxima fecha"><input className={inp} type="date" value={form.proximaFecha} onChange={event => setForm({ ...form, proximaFecha: event.target.value })} /></Field>
        </div>
        {form.carteraId && <label className="flex items-start gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 text-sm text-mute"><input type="checkbox" className="mt-0.5 accent-[#70d6a5]" checked={form.gmfAplicado} onChange={event => setForm({ ...form, gmfAplicado: event.target.checked })} /><span>Aplicar 4×1000 cuando confirme este gasto{carts.find(c => c.id === form.carteraId)?.aplicaGmf ? ' (activo por defecto)' : ''}</span></label>}
        <p className="text-xs leading-relaxed text-mute">La app te avisará cuando llegue la fecha. El movimiento solo se registra después de que lo confirmes.</p>
        <button type="button" disabled={!ok || saving} className={`${btn} w-full justify-center`} onClick={() => void submit()}>{saving ? 'Guardando…' : item ? 'Guardar cambios' : 'Crear gasto recurrente'}</button>
      </div>
    </Modal>
  )
}

export function RecurringExpenses({ s }: { s: Store }) {
  const [section, setSection] = useState<'recurrentes' | 'cuotas'>('recurrentes')
  const [items, setItems] = useState<GastoRecurrente[]>([])
  const [categories, setCategories] = useState<CategoriaRecurrente[]>([])
  const [loading, setLoading] = useState(true)
  const [formItem, setFormItem] = useState<GastoRecurrente | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  const refreshItems = async () => setItems(await getGastosRecurrentes())

  useEffect(() => {
    let alive = true
    setLoading(true)
    Promise.all([getGastosRecurrentes(), getCategoriasRecurrentes()])
      .then(([recurrentes, cats]) => {
        if (!alive) return
        setItems(recurrentes)
        setCategories(cats)
      })
      .catch(error => {
        console.error('Error cargando gastos recurrentes:', error)
        if (alive) s.showAlert({ title: 'No se pudieron cargar los gastos recurrentes', message: 'Aplica primero supabase/gastos_recurrentes.sql en Supabase y vuelve a abrir esta pantalla.', variant: 'warning', confirmText: 'Entendido' })
      })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [s])

  const today = todayISO()
  const due = useMemo(() => items.filter(item => item.activo && item.proximaFecha.slice(0, 10) <= today), [items, today])
  const activeItems = items.filter(item => item.activo)
  const pausedItems = items.filter(item => !item.activo)
  const categoryName = (id: string) => categories.find(category => category.id === id)?.nombre ?? 'Categoría eliminada'
  const cart = (id: string | null) => s.carts.find(cartera => cartera.id === id)

  const save = async (form: FormState) => {
    try {
      const saved = await saveGastoRecurrente({
        id: form.id,
        descripcion: form.descripcion,
        monto: form.monto,
        categoriaId: form.categoriaId,
        carteraId: form.carteraId || null,
        frecuencia: form.frecuencia,
        proximaFecha: form.proximaFecha,
        diaMes: Number(form.proximaFecha.slice(8, 10)),
        gmfAplicado: form.gmfAplicado,
        activo: form.activo,
      })
      setItems(current => [saved, ...current.filter(item => item.id !== saved.id)].sort((a, b) => a.proximaFecha.localeCompare(b.proximaFecha)))
      notifyRecurrenceChange()
      setFormOpen(false)
      setFormItem(null)
    } catch (error) {
      console.error('Error guardando gasto recurrente:', error)
      s.showAlert({ title: 'No se pudo guardar', message: 'Revisa la conexión e inténtalo de nuevo.', variant: 'danger', confirmText: 'Entendido' })
    }
  }

  const toggleActive = async (item: GastoRecurrente) => {
    setBusyId(item.id)
    try {
      await setGastoRecurrenteActivo(item.id, !item.activo)
      await refreshItems()
      notifyRecurrenceChange()
    } catch (error) {
      console.error('Error actualizando gasto recurrente:', error)
      s.showAlert({ title: 'No se pudo actualizar', message: 'Inténtalo de nuevo.', variant: 'danger', confirmText: 'Entendido' })
    } finally {
      setBusyId(null)
    }
  }

  const register = async (item: GastoRecurrente) => {
    setBusyId(item.id)
    try {
      await confirmarGastoRecurrente(item.id)
      const recurrentes = await getGastosRecurrentes()
      setItems(recurrentes)
      notifyRecurrenceChange()
      try {
        s.setMovs(await getMovimientos())
      } catch (refreshError) {
        console.error('El gasto se registró, pero no se pudo actualizar la lista de movimientos:', refreshError)
      }
    } catch (error) {
      console.error('Error confirmando gasto recurrente:', error)
      s.showAlert({ title: 'No se pudo registrar', message: 'El gasto no se registró. Revisa tu conexión e inténtalo de nuevo.', variant: 'danger', confirmText: 'Entendido' })
    } finally {
      setBusyId(null)
    }
  }

  const requestRegister = (item: GastoRecurrente) => {
    const wallet = cart(item.carteraId)
    const gmf = item.gmfAplicado ? ` Se incluirá el 4×1000 estimado (${money(Math.round(item.monto * 4 / 1000))}) en el mismo movimiento.` : ''
    s.showAlert({
      title: 'Confirmar gasto recurrente',
      message: `Se registrará “${item.descripcion}” por ${money(item.monto)} con fecha ${dateLabel(item.proximaFecha)}${wallet ? ` desde ${wallet.nombre}` : ''}.${gmf}`,
      variant: 'info',
      confirmText: 'Registrar gasto',
      cancelText: 'Ahora no',
      onConfirm: () => { void register(item) },
    })
  }

  const openNew = () => {
    setFormItem(null)
    setFormOpen(true)
  }

  const openEdit = (item: GastoRecurrente) => {
    setFormItem(item)
    setFormOpen(true)
  }

  const renderItem = (item: GastoRecurrente, isDue: boolean) => (
    <Card key={item.id} className={isDue ? 'border-[#f5b85c]/30' : ''}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${isDue ? 'bg-[#f5b85c]/10 text-[#f5b85c]' : 'bg-brand/[0.08] text-brand'}`}><Repeat size={18} /></span>
          <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="truncate font-semibold">{item.descripcion}</h3>{isDue && <span className="rounded-full border border-[#f5b85c]/30 bg-[#362a16] px-2 py-0.5 text-[10px] font-semibold text-[#f5b85c]">Pendiente</span>}</div><p className="mt-1 text-sm font-semibold tabular-nums">{money(item.monto)}<span className="ml-2 text-xs font-normal text-mute">{cadenceLabel[item.frecuencia]}</span></p><div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-mute"><span>{categoryName(item.categoriaId)}</span><span>{cart(item.carteraId)?.nombre ?? 'Sin cartera'}</span><span className="inline-flex items-center gap-1"><CalendarClock size={12} />{isDue ? `Venció ${dateLabel(item.proximaFecha)}` : `Próximo ${dateLabel(item.proximaFecha)}`}</span>{item.gmfAplicado && <span>Incluye 4×1000</span>}</div></div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
          {isDue && <button type="button" disabled={busyId === item.id} onClick={() => requestRegister(item)} className={`${btn} min-h-9 px-3 py-2 text-xs`}><Check size={14} />{busyId === item.id ? 'Registrando…' : 'Confirmar y registrar'}</button>}
          <button type="button" title="Editar" aria-label={`Editar ${item.descripcion}`} onClick={() => openEdit(item)} className={btnGhost + ' min-h-9 px-3 py-2'}><Pencil size={15} /></button>
          <button type="button" disabled={busyId === item.id} title={item.activo ? 'Pausar' : 'Reactivar'} aria-label={`${item.activo ? 'Pausar' : 'Reactivar'} ${item.descripcion}`} onClick={() => void toggleActive(item)} className={btnGhost + ' min-h-9 px-3 py-2'}>{item.activo ? <CirclePause size={16} /> : <CirclePlay size={16} />}</button>
        </div>
      </div>
    </Card>
  )

  return (
    <div className="ui-screen app-view space-y-5">
      <Title right={section === 'recurrentes' ? <button type="button" onClick={openNew} className={btn}><Plus size={16} />Nuevo gasto</button> : undefined}>Gastos recurrentes</Title>
      <div className="-mt-4 flex w-fit gap-1 rounded-xl border border-white/[0.07] bg-white/[0.025] p-1">
        <button type="button" onClick={() => setSection('recurrentes')} className={`rounded-lg px-3 py-2 text-xs font-medium transition ${section === 'recurrentes' ? 'bg-white/[0.08] text-ink' : 'text-mute hover:text-ink'}`}><Repeat size={13} className="mr-1.5 inline" />Recurrentes</button>
        <button type="button" onClick={() => setSection('cuotas')} className={`rounded-lg px-3 py-2 text-xs font-medium transition ${section === 'cuotas' ? 'bg-white/[0.08] text-ink' : 'text-mute hover:text-ink'}`}><CreditCard size={13} className="mr-1.5 inline" />Compras a cuotas</button>
      </div>
      {section === 'recurrentes' ? <>
      <p className="-mt-5 text-sm text-mute">Programa gastos y confirma cada registro cuando llegue su fecha.</p>

      {due.length > 0 && <div className="flex items-start gap-3 rounded-2xl border border-[#f5b85c]/25 bg-[#362a16]/60 p-4"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#f5b85c]/10 text-[#f5b85c]"><BellRing size={17} /></span><div><h2 className="text-sm font-semibold text-[#f5b85c]">{due.length === 1 ? 'Tienes un gasto por confirmar' : `Tienes ${due.length} gastos por confirmar`}</h2><p className="mt-1 text-xs leading-relaxed text-mute">No se registrará ningún movimiento hasta que confirmes cada gasto.</p></div></div>}

      {loading ? <Card><p className="text-sm text-mute">Cargando gastos recurrentes…</p></Card> : items.length === 0 ? <Card><Empty t="Todavía no tienes gastos recurrentes. Crea uno para recibir un aviso en su próxima fecha." icon={<CalendarClock size={20} />} /></Card> : <>
        {due.length > 0 && <section className="space-y-3"><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#f5b85c]"><BellRing size={14} />Por confirmar</div>{due.map(item => renderItem(item, true))}</section>}
        {activeItems.filter(item => !due.some(dueItem => dueItem.id === item.id)).length > 0 && <section className="space-y-3"><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-mute"><Wallet size={14} />Próximos</div>{activeItems.filter(item => !due.some(dueItem => dueItem.id === item.id)).map(item => renderItem(item, false))}</section>}
        {pausedItems.length > 0 && <section className="space-y-3"><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-mute"><CirclePause size={14} />Pausados</div>{pausedItems.map(item => renderItem(item, false))}</section>}
      </>}

      {formOpen && <RecurringModal key={formItem?.id ?? 'new'} item={formItem ?? undefined} categories={categories} carts={s.carts} onClose={() => { setFormOpen(false); setFormItem(null) }} onSave={save} />}
      </> : <CardInstallments s={s} categories={categories} />}
    </div>
  )
}
