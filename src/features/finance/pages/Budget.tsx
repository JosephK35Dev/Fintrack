import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowLeftRight,
  Bike,
  Box,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Eye,
  EyeOff,
  Gamepad2,
  HeartPulse,
  House,
  Lightbulb,
  Landmark,
  Layers3,
  Repeat,
  Target,
  TrendingDown,
  TrendingUp,
  Utensils,
  WalletCards,
  Zap,
  Bus,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Store } from '../../../lib'
import { money, signed, sum, totalMovimiento } from '../../../lib'
import { getPresupuestoMensual, savePresupuestoMensual, type PresupuestoMensual } from '../services/presupuestos'
import { getGastosRecurrentes, type GastoRecurrente } from '../services/gastosRecurrentes'
import { getComprasTarjeta, type CompraTarjeta } from '../services/comprasTarjeta'

const EXTRA_CATEGORY = 'Ingresos extra'
const SALARY_CATEGORY = 'Salario'
const OTHER_CATEGORY = 'Otros'
const DEFAULT_CATEGORIES = ['Ocio', 'Comida', 'Hogar', 'Salud']
const surface = 'rounded-[18px] border border-[#1e262b] bg-[#111619]'
const innerSurface = 'rounded-xl border border-[#1e262b] bg-[#0a0d0f]'
const inputClass = 'w-full rounded-xl border border-[#1e262b] bg-[#0a0d0f] px-3.5 py-2.5 text-sm font-semibold text-[#f2f5f7] outline-none transition-colors placeholder:text-[#5c6970] focus:border-[#70d6a5] disabled:opacity-40'

const categoryIcon = (name: string) => {
  const value = name.toLocaleLowerCase('es-CO')
  if (value.includes('ocio') || value.includes('entreten')) return Gamepad2
  if (value.includes('comida') || value.includes('aliment')) return Utensils
  if (value.includes('hogar') || value.includes('vivienda')) return House
  if (value.includes('salud') || value.includes('médic')) return HeartPulse
  if (value.includes('moto')) return Bike
  if (value.includes('préstamo') || value.includes('credito') || value.includes('crédito')) return Landmark
  if (value.includes('suscrip')) return Repeat
  if (value.includes('servicio')) return Zap
  if (value.includes('transporte')) return Bus
  return CircleHelp
}

const normalizedCategory = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-CO')

function initialSavingsWallet(s: Store) {
  return s.carts.find(c => /ahorro/i.test(c.nombre))?.id ?? null
}

const emptyBudget = (mes: string, s: Store): PresupuestoMensual => {
  const limits: Record<string, number> = { [OTHER_CATEGORY]: 0 }
  for (const category of s.cats) {
    if (DEFAULT_CATEGORIES.includes(category)) limits[category] = 0
  }
  return {
    id: '',
    mes,
    salarioFijo: 0,
    ahorroObjetivo: 500000,
    carteraAhorroId: initialSavingsWallet(s),
    limitesCategoria: limits,
  }
}

function saldoDisponibleHasta(fin: string, s: Store, carteraAhorroId: string | null) {
  return s.carts
    .filter(c => c.incluirEnTotal && c.id !== carteraAhorroId)
    .reduce((total, cartera) => {
      const movimientos = s.movs
        .filter(m => m.cartera === cartera.id && m.fecha.slice(0, 10) < fin)
        .reduce((saldo, movimiento) => saldo + signed(movimiento), 0)
      const transferencias = s.transfers
        .filter(t => t.fecha.slice(0, 10) < fin)
        .reduce((saldo, transferencia) => {
          if (transferencia.desde === cartera.id) return saldo - transferencia.monto
          if (transferencia.hacia === cartera.id) return saldo + transferencia.monto
          return saldo
        }, 0)
      const prestamosEntregados = s.prestamos
        .filter(prestamo => prestamo.carteraId === cartera.id && prestamo.fecha.slice(0, 10) < fin)
        .reduce((saldo, prestamo) => saldo + prestamo.monto, 0)
      const abonosRecibidos = s.prestamos
        .flatMap(prestamo => prestamo.abonos)
        .filter(abono => abono.carteraId === cartera.id && abono.fecha.slice(0, 10) < fin)
        .reduce((saldo, abono) => saldo + abono.monto, 0)
      return total + cartera.saldoInicial + movimientos + transferencias - prestamosEntregados + abonosRecibidos
    }, 0)
}

function shiftMonth(value: string, offset: number) {
  const [year, month] = value.split('-').map(Number)
  const date = new Date(year, month - 1 + offset, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function recurringPendingInMonth(item: GastoRecurrente, month: string) {
  if (!item.activo) return 0
  const [year, monthNumber] = month.split('-').map(Number)
  const first = new Date(year, monthNumber - 1, 1, 12)
  const last = new Date(year, monthNumber, 0, 12)
  let date = new Date(`${item.proximaFecha.slice(0, 10)}T12:00:00`)
  const dates: Date[] = []
  if (item.frecuencia === 'mensual') {
    const day = item.diaMes || date.getDate()
    while (date < first) {
      const next = new Date(date.getFullYear(), date.getMonth() + 1, 1, 12)
      date = new Date(next.getFullYear(), next.getMonth(), Math.min(day, new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()), 12)
    }
    while (date <= last) {
      if (date >= first) dates.push(date)
      const next = new Date(date.getFullYear(), date.getMonth() + 1, 1, 12)
      date = new Date(next.getFullYear(), next.getMonth(), Math.min(day, new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()), 12)
    }
  } else {
    const interval = item.frecuencia === 'semanal' ? 7 : 14
    while (date < first) date.setDate(date.getDate() + interval)
    while (date <= last) {
      dates.push(new Date(date))
      date.setDate(date.getDate() + interval)
    }
  }
  return dates.length * (item.monto + (item.gmfAplicado ? Math.round(item.monto * 4 / 1000) : 0))
}

function percentMeta(spent: number, limit: number) {
  if (limit <= 0) return { percent: 0, width: 0, color: 'bg-[#253036]', text: 'Sin límite', tone: 'border-[#1e262b] bg-[#0a0d0f] text-[#5c6970]', detail: 'Define un límite mensual' }
  const percent = Math.round(spent / limit * 100)
  const difference = limit - spent
  if (percent >= 100) return { percent, width: Math.min(percent, 100), color: 'bg-[#f26b6b]', text: `${percent}%`, tone: 'border-[#f26b6b]/30 bg-[#361b1b] text-[#f26b6b]', detail: `Excedido por ${money(Math.abs(difference))}` }
  if (percent >= 75) return { percent, width: percent, color: 'bg-[#f5b85c]', text: `${percent}%`, tone: 'border-[#f5b85c]/30 bg-[#362a16] text-[#f5b85c]', detail: `Quedan ${money(difference)}` }
  return { percent, width: percent, color: 'bg-[#70d6a5]', text: `${percent}%`, tone: 'border-[#70d6a5]/30 bg-[#1c3329] text-[#70d6a5]', detail: `Quedan ${money(difference)}` }
}

function Ring({ percent }: { percent: number }) {
  const width = Math.min(percent, 100)
  return (
    <div className="relative h-16 w-16 shrink-0">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36" aria-label={`${percent}% de la meta de ahorro`}>
        <path stroke="#1a2226" strokeWidth="3.5" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
        <path stroke="#70d6a5" strokeWidth="3.5" strokeDasharray={`${width}, 100`} strokeLinecap="round" fill="none" className="transition-all duration-500" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-xs font-bold tabular-nums">{percent}%</span>
    </div>
  )
}

function CategoryIcon({ icon: Icon, active }: { icon: LucideIcon; active: boolean }) {
  return <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${active ? 'border-[#1e262b] bg-[#111619] text-[#f2f5f7]' : 'border-transparent bg-[#111619]/50 text-[#5c6970]'}`}><Icon size={16} /></span>
}

export function Budget({ s }: { s: Store }) {
  const now = new Date()
  const [mes, setMes] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)
  const [budget, setBudget] = useState<PresupuestoMensual | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [soloActivas, setSoloActivas] = useState(true)
  const [savedMessage, setSavedMessage] = useState('')
  const [scheduledCommitments, setScheduledCommitments] = useState<number | null>(null)

  useEffect(() => {
    let alive = true
    setLoading(true)
    getPresupuestoMensual(mes)
      .then(data => {
        if (alive) {
          setBudget(data ?? emptyBudget(mes, s))
          setDirty(false)
        }
      })
      .catch(error => {
        console.error('Error cargando presupuesto:', error)
        if (alive) {
          setBudget(emptyBudget(mes, s))
          s.showAlert({ title: 'No se pudo cargar el presupuesto', message: 'No se pudo leer la configuración mensual en Supabase.', variant: 'warning', confirmText: 'Entendido' })
        }
      })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [mes, s])

  useEffect(() => {
    let alive = true
    setScheduledCommitments(null)
    Promise.allSettled([getGastosRecurrentes(), getComprasTarjeta()]).then(([recurringResult, cardResult]) => {
      if (!alive) return
      if (recurringResult.status !== 'fulfilled' || cardResult.status !== 'fulfilled') {
        setScheduledCommitments(null)
        return
      }
      const recurringTotal = recurringResult.value.reduce((total, item) => total + recurringPendingInMonth(item, mes), 0)
      const installmentTotal = cardResult.value.reduce((total, purchase) => total + purchase.cuotas
        .filter(installment => !installment.pagadaEn && installment.fechaVencimiento.slice(0, 7) === mes)
        .reduce((subtotal, installment) => subtotal + installment.monto + (purchase.gmfAplicado ? Math.round(installment.monto * 4 / 1000) : 0), 0), 0)
      setScheduledCommitments(recurringTotal + installmentTotal)
    }).catch(error => {
      console.error('No se pudieron calcular los compromisos del presupuesto:', error)
      if (alive) setScheduledCommitments(null)
    })
    return () => { alive = false }
  }, [mes])

  const monthMovs = useMemo(() => s.movs.filter(m => m.fecha.slice(0, 7) === mes), [mes, s.movs])
  const limits = budget?.limitesCategoria ?? { [OTHER_CATEGORY]: 0 }
  const selected = Object.keys(limits).filter(name => name !== OTHER_CATEGORY)
  const monthStartBalance = budget ? saldoDisponibleHasta(`${mes}-01`, s, budget.carteraAhorroId) : 0
  const income = sum(monthMovs, 'ingreso')
  const expenses = sum(monthMovs, 'gasto')
  const salaryActual = sum(monthMovs.filter(m => normalizedCategory(m.cat) === normalizedCategory(SALARY_CATEGORY)), 'ingreso')
  const extraIncome = sum(monthMovs.filter(m => normalizedCategory(m.cat) === normalizedCategory(EXTRA_CATEGORY)), 'ingreso')
  const otherIncome = income - salaryActual - extraIncome
  const savingTransfers = budget?.carteraAhorroId
    ? s.transfers
        .filter(t => t.fecha.slice(0, 7) === mes)
        .reduce((total, t) => total + (t.hacia === budget.carteraAhorroId ? t.monto : 0) - (t.desde === budget.carteraAhorroId ? t.monto : 0), 0)
    : 0
  const available = budget ? saldoDisponibleHasta(`${shiftMonth(mes, 1)}-01`, s, budget.carteraAhorroId) : 0
  const savingPercent = budget?.ahorroObjetivo ? Math.round(savingTransfers / budget.ahorroObjetivo * 100) : 0
  const current = new Date()
  const monthlySavingsGoal = budget?.ahorroObjetivo ?? 0
  const currentSavingsBalance = budget?.carteraAhorroId ? Math.max(0, s.saldo(budget.carteraAhorroId)) : 0
  const goalProjections = monthlySavingsGoal > 0
    ? s.metas.map(meta => {
        const saved = Math.max(0, meta.aporteManual + meta.carteras.reduce((total, id) => total + s.saldo(id), 0))
        const remaining = Math.max(0, meta.objetivo - saved)
        const months = Math.ceil(remaining / monthlySavingsGoal)
        const estimated = new Date(current.getFullYear(), current.getMonth() + months, 1)
        return { ...meta, saved, remaining, months, estimated }
      })
    : []

  const expensesByCategory = (category: string) => monthMovs
    .filter(m => m.tipo === 'gasto' && (category === OTHER_CATEGORY
      ? normalizedCategory(m.cat) === normalizedCategory(OTHER_CATEGORY) || !selected.some(name => normalizedCategory(name) === normalizedCategory(m.cat))
      : normalizedCategory(m.cat) === normalizedCategory(category)))
    .reduce((total, m) => total + totalMovimiento(m), 0)

  const categoryStats = Object.entries(limits)
    .filter(([category, limit]) => category !== OTHER_CATEGORY && limit > 0)
    .map(([category, limit]) => ({ category, limit, spent: expensesByCategory(category), remaining: limit - expensesByCategory(category) }))
  const exceededCategory = categoryStats
    .filter(item => item.remaining < 0)
    .sort((a, b) => a.remaining - b.remaining)[0]
  const nearLimitCategory = categoryStats
    .filter(item => item.remaining >= 0 && item.spent / item.limit >= 0.75)
    .sort((a, b) => b.spent / b.limit - a.spent / a.limit)[0]
  const savingsStillToSetAside = Math.max(0, (budget?.ahorroObjetivo ?? 0) - savingTransfers)
  const trulyAvailable = scheduledCommitments === null
    ? null
    : available - scheduledCommitments - savingsStillToSetAside
  const roomCategory = categoryStats
    .filter(item => item.remaining > 0 && item.spent / item.limit < 0.75)
    .sort((a, b) => Number(normalizedCategory(b.category) === 'ocio') - Number(normalizedCategory(a.category) === 'ocio') || b.remaining - a.remaining)[0]

  const advice = exceededCategory
    ? { tone: 'danger' as const, text: `Has superado el límite de ${exceededCategory.category} por ${money(Math.abs(exceededCategory.remaining))}. Revisa los próximos gastos de esta categoría.` }
    : nearLimitCategory
      ? { tone: 'warning' as const, text: `${nearLimitCategory.spent / nearLimitCategory.limit >= 0.9 ? 'Ojo' : 'Vas cerca'}: llevas ${money(nearLimitCategory.spent)} de ${money(nearLimitCategory.limit)} en ${nearLimitCategory.category}. Te quedan ${money(nearLimitCategory.remaining)} este mes.` }
      : trulyAvailable !== null && trulyAvailable > 0 && roomCategory
        ? { tone: 'positive' as const, text: `Después de separar ahorro y compromisos programados, te quedarían ${money(trulyAvailable)} disponibles. En ${roomCategory.category} podrías usar hasta ${money(Math.min(roomCategory.remaining, trulyAvailable))} sin superar su límite.` }
        : trulyAvailable !== null && trulyAvailable < 0
          ? { tone: 'warning' as const, text: `El saldo disponible no alcanza para cubrir el ahorro pendiente y los compromisos programados: faltan ${money(Math.abs(trulyAvailable))}.` }
          : roomCategory
            ? { tone: 'positive' as const, text: `Vas bien en ${roomCategory.category}: llevas ${money(roomCategory.spent)} de ${money(roomCategory.limit)}. Te quedan ${money(roomCategory.remaining)} dentro de ese límite.` }
            : { tone: 'info' as const, text: 'Registra límites por categoría para recibir consejos sobre tu ritmo de gasto.' }

  const updateBudget = (next: PresupuestoMensual) => {
    setBudget(next)
    setDirty(true)
    setSavedMessage('')
  }

  const toggleCategory = (category: string, enabled: boolean) => {
    if (!budget) return
    const next = { ...budget.limitesCategoria }
    if (enabled) next[category] = 0
    else delete next[category]
    if (!(OTHER_CATEGORY in next)) next[OTHER_CATEGORY] = 0
    updateBudget({ ...budget, limitesCategoria: next })
  }

  const save = async () => {
    if (!budget) return
    setSaving(true)
    try {
      const updated = await savePresupuestoMensual(budget)
      setBudget(updated)
      setDirty(false)
      setSavedMessage(`Presupuesto de ${monthLabel} guardado.`)
      window.setTimeout(() => setSavedMessage(''), 3200)
    } catch (error) {
      console.error('Error guardando presupuesto:', error)
      s.showAlert({ title: 'Error', message: 'No se pudo guardar el presupuesto en Supabase.', variant: 'danger', confirmText: 'Entendido' })
    } finally {
      setSaving(false)
    }
  }

  const monthLabel = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' }).format(new Date(`${mes}-01T12:00:00`))
  const categoryOptions = s.cats.filter(name => ![SALARY_CATEGORY, EXTRA_CATEGORY, OTHER_CATEGORY].some(skip => normalizedCategory(skip) === normalizedCategory(name)))
  const activeCount = categoryOptions.filter(name => name in limits).length
  const totalAssigned = Object.values(limits).reduce((total, value) => total + Number(value || 0), 0)
  const salaryPercent = budget?.salarioFijo ? Math.min(Math.round(salaryActual / budget.salarioFijo * 100), 100) : 0

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 font-sans text-[#f2f5f7]">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Presupuesto</h1>
            {dirty && <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f5b85c]/30 bg-[#362a16] px-2.5 py-0.5 text-[11px] font-medium text-[#f5b85c]"><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#f5b85c]" />Cambios sin guardar</span>}
          </div>
          <p className="mt-1 text-sm text-[#8b98a0]">Resumen ejecutivo y control de límites mensuales de gasto.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 rounded-full border border-[#1e262b] bg-[#111619] px-1.5 py-1">
            <button type="button" title="Mes anterior" aria-label="Mes anterior" onClick={() => setMes(shiftMonth(mes, -1))} className="grid h-7 w-7 place-items-center rounded-full text-[#8b98a0] transition-colors hover:bg-[#161d21] hover:text-[#f2f5f7]"><ChevronLeft size={16} /></button>
            <span className="min-w-[125px] px-2.5 text-center text-xs font-medium capitalize">{monthLabel}</span>
            <button type="button" title="Mes siguiente" aria-label="Mes siguiente" onClick={() => setMes(shiftMonth(mes, 1))} className="grid h-7 w-7 place-items-center rounded-full text-[#8b98a0] transition-colors hover:bg-[#161d21] hover:text-[#f2f5f7]"><ChevronRight size={16} /></button>
          </div>
          <button type="button" onClick={() => void save()} disabled={saving || loading || !budget} className="inline-flex min-h-9 items-center gap-2 rounded-xl bg-[#70d6a5] px-4 py-2 text-xs font-semibold text-[#0a0d0f] shadow-lg shadow-[#70d6a5]/10 transition-colors hover:bg-[#5ec996] disabled:cursor-wait disabled:opacity-60"><Check size={14} strokeWidth={2.5} />{saving ? 'Guardando…' : 'Guardar presupuesto'}</button>
        </div>
      </header>

      {savedMessage && <div role="status" className="fixed bottom-6 right-6 z-40 flex items-center gap-3 rounded-xl border border-[#70d6a5]/40 bg-[#161e22] px-4 py-3 shadow-2xl shadow-black/50"><span className="grid h-7 w-7 place-items-center rounded-lg bg-[#70d6a5]/15 text-[#70d6a5]"><Check size={16} /></span><div><p className="text-xs font-semibold">Presupuesto guardado</p><p className="text-[11px] text-[#8b98a0]">{savedMessage}</p></div></div>}

      {loading || !budget ? (
        <div className={`${surface} p-5 text-sm text-[#8b98a0]`}>Cargando presupuesto…</div>
      ) : <>
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative overflow-hidden rounded-[18px] border border-[#70d6a5]/35 bg-[#111619] p-5 shadow-[0_0_30px_-15px_rgba(112,214,165,0.22)]">
            <div className="pointer-events-none absolute -right-10 -top-10 h-24 w-24 rounded-full bg-[#70d6a5]/10 blur-2xl" />
            <div className="mb-3 flex items-center justify-between"><span className="text-xs font-medium text-[#70d6a5]">Disponible para gastar</span><span className="grid h-7 w-7 place-items-center rounded-lg bg-[#70d6a5]/10 text-[#70d6a5]"><WalletCards size={14} /></span></div>
            <div className="text-2xl font-bold tracking-tight tabular-nums">{money(available)}</div>
            <p className="mt-1.5 text-[11px] text-[#8b98a0]">Tras gastos y ahorro transferido</p>
          </div>
          <div className={`${surface} p-5 transition-colors hover:border-[#2e3b43]`}>
            <div className="mb-3 flex items-center justify-between"><span className="text-xs font-medium text-[#8b98a0]">Ingresos registrados</span><span className="grid h-7 w-7 place-items-center rounded-lg bg-[#1c3329] text-[#70d6a5]"><TrendingUp size={14} /></span></div>
            <div className="text-2xl font-bold tracking-tight text-[#70d6a5] tabular-nums">{money(income)}</div>
            <p className="mt-1.5 text-[11px] text-[#8b98a0]">Salario {money(salaryActual)} + Otros {money(income - salaryActual)}</p>
          </div>
          <div className={`${surface} p-5 transition-colors hover:border-[#2e3b43]`}>
            <div className="mb-3 flex items-center justify-between"><span className="text-xs font-medium text-[#8b98a0]">Gastos registrados</span><span className="grid h-7 w-7 place-items-center rounded-lg bg-[#361b1b] text-[#f26b6b]"><TrendingDown size={14} /></span></div>
            <div className="text-2xl font-bold tracking-tight text-[#f26b6b] tabular-nums">{money(expenses)}</div>
            <p className="mt-1.5 text-[11px] text-[#8b98a0]">Incluye GMF · Saldo ant: {money(monthStartBalance)}</p>
          </div>
          <div className={`${surface} flex flex-col justify-between p-5 transition-colors hover:border-[#2e3b43]`}>
            <div><div className="mb-3 flex items-center justify-between gap-2"><span className="truncate pr-2 text-xs font-medium text-[#8b98a0]">Meta de ahorro{budget.carteraAhorroId ? ` (${s.carts.find(c => c.id === budget.carteraAhorroId)?.nombre ?? 'cartera'})` : ''}</span><span className="shrink-0 rounded-full bg-[#1c3329] px-2 py-0.5 text-[10px] font-semibold text-[#70d6a5] tabular-nums">{savingPercent}%</span></div><div className="flex items-baseline gap-1.5"><span className="text-2xl font-bold tracking-tight tabular-nums">{money(savingTransfers)}</span><span className="text-xs text-[#8b98a0] tabular-nums">/ {money(budget.ahorroObjetivo)}</span></div></div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1a2226]"><div className="h-full rounded-full bg-[#70d6a5] transition-all duration-500" style={{ width: `${Math.min(Math.max(savingPercent, 0), 100)}%` }} /></div>
          </div>
        </section>

        <section role="status" className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 ${advice.tone === 'danger' ? 'border-[#f26b6b]/25 bg-[#361b1b]/60' : advice.tone === 'warning' ? 'border-[#f5b85c]/25 bg-[#362a16]/55' : advice.tone === 'positive' ? 'border-[#70d6a5]/20 bg-[#1c3329]/45' : 'border-[#1e262b] bg-[#111619]/70'}`}>
          <span className={`mt-0.5 shrink-0 ${advice.tone === 'danger' ? 'text-[#f26b6b]' : advice.tone === 'warning' ? 'text-[#f5b85c]' : advice.tone === 'positive' ? 'text-[#70d6a5]' : 'text-[#8b98a0]'}`}><Lightbulb size={16} /></span>
          <div className="min-w-0"><h2 className="text-[11px] font-semibold">Consejo del presupuesto</h2><p className="mt-0.5 text-[11px] leading-relaxed text-[#aab4b9]">{advice.text}</p></div>
        </section>

        <section className={`${surface} p-5 sm:p-6`}>
          <div className="mb-4 flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl border border-[#70d6a5]/20 bg-[#1c3329] text-[#70d6a5]"><TrendingUp size={16} /></span><div><h2 className="text-base font-semibold">Proyección de ahorro</h2><p className="text-xs text-[#8b98a0]">Estimaciones basadas en transferencias reales y en la meta mensual configurada.</p></div></div>
          <div className="grid gap-4">
            <div className="rounded-xl border border-[#1e262b] bg-[#0a0d0f] p-4">
              <p className="text-xs font-medium text-[#8b98a0]">Si mantienes tu meta mensual</p>
              {budget.ahorroObjetivo > 0 && budget.carteraAhorroId ? <><p className="mt-2 text-xs text-[#8b98a0]">Saldo actual en {s.carts.find(c => c.id === budget.carteraAhorroId)?.nombre ?? 'cartera de ahorro'}: <b className="text-[#f2f5f7]">{money(currentSavingsBalance)}</b></p><div className="mt-3 grid grid-cols-3 gap-2">{[3, 6, 12].map(months => <div key={months} className="rounded-lg border border-[#1e262b] bg-[#111619] p-2.5"><span className="block text-[10px] text-[#8b98a0]">En {months} meses</span><b className="mt-1 block text-xs tabular-nums">{money(currentSavingsBalance + budget.ahorroObjetivo * months)}</b></div>)}</div></> : <p className="mt-2 text-sm text-[#8b98a0]">Define una meta mensual y una cartera de ahorro en el plan mensual para ver esta proyección.</p>}
            </div>
          </div>
          {goalProjections.filter(goal => goal.remaining > 0).length > 0 && <div className="mt-4 border-t border-[#1e262b] pt-4"><h3 className="text-xs font-semibold text-[#8b98a0]">Metas pendientes · plazo estimado con tu meta mensual de ahorro</h3><p className="mt-1 text-[10px] text-[#8b98a0]">Cada plazo supone destinar la meta mensual completa a esa meta individual.</p><div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{goalProjections.filter(goal => goal.remaining > 0).map(goal => <div key={goal.id} className="rounded-lg border border-[#1e262b] bg-[#0a0d0f] p-3"><p className="truncate text-xs font-semibold">{goal.nombre}</p><p className="mt-1 text-[11px] text-[#8b98a0]">Faltan {money(goal.remaining)} · {goal.months} {goal.months === 1 ? 'mes' : 'meses'}</p><p className="mt-1 text-[10px] text-[#8b98a0]">Fecha estimada: {new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' }).format(goal.estimated)}</p></div>)}</div></div>}
          <p className="mt-3 text-[10px] text-[#5c6970]">Son estimaciones; el ahorro real puede cambiar por retiros, movimientos o aportes distintos.</p>
        </section>

        <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className={`${surface} p-5 sm:p-6 lg:col-span-8`}>
            <div className="flex flex-col justify-between gap-3 border-b border-[#1e262b] pb-5 sm:flex-row sm:items-center">
              <div><h2 className="text-base font-semibold">Límites de gasto</h2><p className="mt-0.5 text-xs text-[#8b98a0]">Controla tus categorías clave; las desactivadas se agrupan automáticamente en Otros.</p></div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" aria-pressed={soloActivas} onClick={() => setSoloActivas(value => !value)} className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${soloActivas ? 'border-[#70d6a5]/30 bg-[#1c3329] text-[#70d6a5]' : 'border-[#1e262b] bg-[#0a0d0f] text-[#8b98a0] hover:border-[#2e3b43] hover:text-[#f2f5f7]'}`}>
                {soloActivas ? <EyeOff size={14} /> : <Eye size={14} />}
                {soloActivas ? 'Mostrar todas' : 'Solo activas'}
              </button>
              <div className="flex shrink-0 items-center gap-2 rounded-lg border border-[#1e262b] bg-[#0a0d0f] px-3 py-1.5 text-xs text-[#8b98a0]"><Layers3 size={14} className="text-[#70d6a5]" /><span><strong className="text-[#f2f5f7]">{activeCount}</strong> activas</span><span className="text-[#2e3b43]">·</span><span>Total asignado: <strong className="text-[#f2f5f7] tabular-nums">{money(totalAssigned)}</strong></span></div>
            </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {categoryOptions.filter(category => !soloActivas || category in limits).map(category => {
                const active = category in limits
                const spent = expensesByCategory(category)
                const limit = limits[category] ?? 0
                const meta = percentMeta(spent, limit)
                const Icon = categoryIcon(category)
                return <article key={category} className={`rounded-xl border p-4 transition-all duration-200 ${active ? 'border-[#1e262b] bg-[#0a0d0f] hover:border-[#2e3b43]' : 'border-[#1e262b]/60 bg-[#0a0d0f]/45 opacity-70 hover:opacity-90'}`}>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5"><CategoryIcon icon={Icon} active={active} /><div className="min-w-0"><h3 className="truncate text-sm font-semibold">{category}</h3><p className="text-[11px] text-[#8b98a0] tabular-nums">{money(spent)} gastados</p></div></div>
                    <button type="button" role="switch" aria-checked={active} aria-label={`${active ? 'Desactivar' : 'Activar'} límite de ${category}`} onClick={() => toggleCategory(category, !active)} className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${active ? 'bg-[#70d6a5]' : 'bg-[#222c32]'}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full shadow-sm transition-all ${active ? 'left-[18px] bg-[#0a0d0f]' : 'left-0.5 bg-[#8b98a0]'}`} /></button>
                  </div>
                  <div className={active ? '' : 'pointer-events-none'}>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#5c6970]">$</span><input type="number" min="0" step="10000" inputMode="numeric" value={active && limit ? limit : ''} placeholder="Sin límite" disabled={!active} onChange={event => updateBudget({ ...budget, limitesCategoria: { ...limits, [category]: Math.max(0, Number(event.target.value)) } })} className="w-full rounded-lg border border-[#1e262b] bg-[#111619] py-1.5 pl-6 pr-2.5 text-xs font-semibold text-[#f2f5f7] outline-none transition-colors placeholder:font-normal placeholder:text-[#5c6970] focus:border-[#70d6a5] disabled:opacity-30" aria-label={`Límite mensual para ${category}`} /></div>
                      <span className={`shrink-0 rounded-md border px-2 py-1 text-[10px] font-semibold tabular-nums ${meta.tone}`}>{active ? meta.text : 'Otros'}</span>
                    </div>
                    <div className="mt-2.5"><div className="h-1.5 w-full overflow-hidden rounded-full bg-[#111619]"><div className={`h-full rounded-full transition-all duration-300 ${active ? meta.color : 'bg-[#253036]'}`} style={{ width: active ? `${meta.width}%` : '0%' }} /></div><p className="mt-1 text-[10px] text-[#8b98a0] tabular-nums">{active ? meta.detail : 'Agrupado en Otros'}</p></div>
                  </div>
                </article>
              })}
              {soloActivas && activeCount === 0 && <p className="col-span-full rounded-xl border border-dashed border-[#1e262b] px-4 py-6 text-center text-xs text-[#8b98a0]">No hay categorías activas. Pulsa “Mostrar todas” para elegir cuáles controlar.</p>}
            </div>

            <article className="mt-4 rounded-xl border border-[#1e262b] bg-[#0a0d0f] p-4 transition-colors hover:border-[#2e3b43]">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#1e262b] bg-[#111619] text-[#8b98a0]"><Box size={16} /></span><div><h3 className="text-sm font-semibold">Otros</h3><p className="text-[11px] text-[#8b98a0]">Categoría Otros y gastos de categorías desactivadas · <span className="font-medium text-[#f2f5f7] tabular-nums">{money(expensesByCategory(OTHER_CATEGORY))}</span> gastados</p></div></div>
                <div className="flex shrink-0 items-center gap-2 sm:w-56"><div className="relative flex-1"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#5c6970]">$</span><input type="number" min="0" step="10000" inputMode="numeric" value={limits[OTHER_CATEGORY] || ''} placeholder="Sin límite" onChange={event => updateBudget({ ...budget, limitesCategoria: { ...limits, [OTHER_CATEGORY]: Math.max(0, Number(event.target.value)) } })} className="w-full rounded-lg border border-[#1e262b] bg-[#111619] py-2 pl-6 pr-2.5 text-xs font-semibold text-[#f2f5f7] outline-none transition-colors placeholder:font-normal placeholder:text-[#5c6970] focus:border-[#70d6a5]" aria-label="Límite mensual de Otros" /><ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8b98a0] opacity-0" /></div><span className={`shrink-0 rounded-md border px-2 py-1.5 text-[10px] font-semibold tabular-nums ${percentMeta(expensesByCategory(OTHER_CATEGORY), limits[OTHER_CATEGORY] ?? 0).tone}`}>{percentMeta(expensesByCategory(OTHER_CATEGORY), limits[OTHER_CATEGORY] ?? 0).text}</span></div>
              </div>
              <div className="mt-3"><div className="h-1.5 w-full overflow-hidden rounded-full bg-[#111619]"><div className={`h-full rounded-full transition-all duration-300 ${percentMeta(expensesByCategory(OTHER_CATEGORY), limits[OTHER_CATEGORY] ?? 0).color}`} style={{ width: `${percentMeta(expensesByCategory(OTHER_CATEGORY), limits[OTHER_CATEGORY] ?? 0).width}%` }} /></div><p className="mt-1 text-[10px] text-[#8b98a0] tabular-nums">{percentMeta(expensesByCategory(OTHER_CATEGORY), limits[OTHER_CATEGORY] ?? 0).detail}</p></div>
            </article>
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <section className={`${surface} p-5 sm:p-6`}>
              <div className="mb-5 flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl border border-[#70d6a5]/20 bg-[#1c3329] text-[#70d6a5]"><Target size={16} /></span><div><h2 className="text-base font-semibold">Plan mensual</h2><p className="text-[11px] text-[#8b98a0]">El salario esperado no crea movimientos.</p></div></div>
              <div className="space-y-4">
                <label className="block"><span className="mb-1.5 block text-xs font-medium text-[#8b98a0]">Salario fijo esperado</span><div className="relative"><span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-[#5c6970]">$</span><input type="number" min="0" step="50000" inputMode="numeric" value={budget.salarioFijo || ''} onChange={event => updateBudget({ ...budget, salarioFijo: Math.max(0, Number(event.target.value)) })} placeholder="0" className={`${inputClass} pl-8`} /></div></label>
                <label className="block"><span className="mb-1.5 block text-xs font-medium text-[#8b98a0]">Meta mensual de ahorro</span><div className="relative"><span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-[#5c6970]">$</span><input type="number" min="0" step="50000" inputMode="numeric" value={budget.ahorroObjetivo || ''} onChange={event => updateBudget({ ...budget, ahorroObjetivo: Math.max(0, Number(event.target.value)) })} placeholder="500000" className={`${inputClass} pl-8`} /></div></label>
                <label className="block"><span className="mb-1.5 block text-xs font-medium text-[#8b98a0]">Cartera de ahorro</span><div className="relative"><select value={budget.carteraAhorroId ?? ''} onChange={event => updateBudget({ ...budget, carteraAhorroId: event.target.value || null })} className={`${inputClass} cursor-pointer appearance-none pr-10 font-medium`}><option value="">Seleccionar cartera para medir transferencias</option>{s.carts.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select><ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8b98a0]" /></div></label>
                <div className={`${innerSurface} mt-2 flex items-center gap-4 p-4`}><Ring percent={savingPercent} /><div className="min-w-0"><p className={`text-xs font-semibold ${savingPercent >= 100 ? 'text-[#70d6a5]' : 'text-[#f5b85c]'}`}>{budget.ahorroObjetivo === 0 ? 'Sin meta definida' : savingPercent >= 100 ? 'Meta completada' : `Faltan ${money(Math.max(0, budget.ahorroObjetivo - savingTransfers))}`}</p><p className="mt-0.5 text-xs font-medium tabular-nums">{money(savingTransfers)} <span className="font-normal text-[#8b98a0]">de {money(budget.ahorroObjetivo)}</span></p><p className="mt-1 text-[11px] leading-snug text-[#8b98a0]">Calculado con transferencias netas hacia <span className="text-[#f2f5f7]">{s.carts.find(c => c.id === budget.carteraAhorroId)?.nombre ?? 'la cartera elegida'}</span>.</p></div></div>
              </div>
            </section>

            <section className={`${surface} p-5 sm:p-6`}>
              <div className="mb-5 flex items-center justify-between"><h2 className="text-base font-semibold">Ingresos del mes</h2><span className="text-xs font-semibold text-[#70d6a5] tabular-nums">{money(income)}</span></div>
              <div className="space-y-4">
                <div><div className="mb-1.5 flex items-center justify-between gap-2 text-xs"><span className="font-medium text-[#8b98a0]">Salario</span><span className="tabular-nums"><strong className="text-[#f2f5f7]">{money(salaryActual)}</strong><span className="text-[#5c6970]"> / {money(budget.salarioFijo)}</span></span></div><div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0a0d0f]"><div className="h-full rounded-full bg-[#70d6a5] transition-all duration-500" style={{ width: `${salaryPercent}%` }} /></div></div>
                <div className={`${innerSurface} flex items-center justify-between px-3.5 py-2.5`}><span className="flex items-center gap-2.5 text-xs font-medium text-[#8b98a0]"><i className="h-2 w-2 rounded-full bg-[#5c6970]" />Ingresos extra</span><span className="text-xs font-semibold tabular-nums">{money(extraIncome)}</span></div>
                <div className={`${innerSurface} flex items-center justify-between px-3.5 py-2.5`}><span className="flex items-center gap-2.5 text-xs font-medium text-[#8b98a0]"><i className="h-2 w-2 rounded-full bg-[#70d6a5]" />Otras categorías</span><span className="text-xs font-semibold tabular-nums">{money(otherIncome)}</span></div>
              </div>
              <div className="mt-5 space-y-2 border-t border-[#1e262b] pt-4"><p className="flex items-start gap-2 text-[11px] text-[#8b98a0]"><ArrowDownLeft size={14} className="mt-0.5 shrink-0 text-[#70d6a5]" />Los ingresos se toman de movimientos registrados bajo sus categorías.</p><p className="flex items-start gap-2 text-[11px] text-[#8b98a0]"><ArrowLeftRight size={14} className="mt-0.5 shrink-0 text-[#f26b6b]" />Las transferencias no cuentan como ingreso ni gasto.</p></div>
            </section>
          </aside>
        </section>
      </>}
    </div>
  )
}
