import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowLeftRight,
  Bike,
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
  Repeat,
  Save,
  Target,
  Utensils,
  X,
  Zap,
  Bus,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Store } from '../../../lib'
import { money, signed, sum, totalMovimiento } from '../../../lib'
import { getPresupuestoMensual, savePresupuestoMensual, type PresupuestoMensual } from '../services/presupuestos'
import { getGastosRecurrentes, type GastoRecurrente } from '../services/gastosRecurrentes'
import { getComprasTarjeta, type CompraTarjeta } from '../services/comprasTarjeta'
import { formatBudgetCycle, getActiveBudgetMonth, getBudgetCycle, getBudgetCycleMovementRange, isWithinBudgetCycle } from '../utils/budgetCycle'

const EXTRA_CATEGORY = 'Ingresos extra'
const SALARY_CATEGORY = 'Salario'
const OTHER_CATEGORY = 'Otros'
const DEFAULT_CATEGORIES = ['Ocio', 'Comida', 'Hogar', 'Salud']
const surface = 'rounded-2xl border border-[#262c36] bg-[#161b22]'
const innerSurface = 'rounded-xl border border-[#262c36] bg-[#0d1117]'
const inputClass = 'w-full rounded-xl border border-[#262c36] bg-[#0d1117] px-3.5 py-2.5 text-sm font-semibold text-[#f0f6fc] outline-none transition-colors placeholder:text-[#8b949e] focus:border-[#10b981] disabled:opacity-40'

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

function recurringPendingInPeriod(item: GastoRecurrente, startDate: string, endExclusive: string) {
  if (!item.activo) return 0
  const first = new Date(`${startDate}T12:00:00`)
  const last = new Date(`${endExclusive}T12:00:00`)
  last.setDate(last.getDate() - 1)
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
  if (percent > 100) return { percent, width: 100, color: 'bg-[#f26b6b]', text: `${percent}%`, tone: 'border-[#ef4444]/30 bg-[#ef4444]/10 text-[#ef4444]', detail: `Excedido por ${money(Math.abs(difference))}` }
  if (percent === 100) return { percent, width: 100, color: 'bg-[#70d6a5]', text: `${percent}%`, tone: 'border-[#10b981]/20 bg-[#10b981]/10 text-[#10b981]', detail: 'Límite cubierto' }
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

export function Budget({ s, onViewCategory }: { s: Store; onViewCategory: (startDate: string, endDate: string, categories: string[], excludeCategories?: boolean) => void }) {
  const now = new Date()
  const [mes, setMes] = useState(() => getActiveBudgetMonth(now, s.movs))
  const monthSelectedByUser = useRef(false)
  const [budget, setBudget] = useState<PresupuestoMensual | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [soloActivas, setSoloActivas] = useState(true)
  const [editingCategory, setEditingCategory] = useState<string | null>(null)
  const [adviceVisible, setAdviceVisible] = useState(true)
  const [savedMessage, setSavedMessage] = useState('')
  const [scheduledCommitments, setScheduledCommitments] = useState<number | null>(null)

  useEffect(() => {
    if (!monthSelectedByUser.current) setMes(getActiveBudgetMonth(new Date(), s.movs))
  }, [s.movs])

  const cycle = useMemo(() => getBudgetCycle(mes, s.movs), [mes, s.movs])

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
      const recurringTotal = recurringResult.value.reduce((total, item) => total + recurringPendingInPeriod(item, cycle.start, cycle.endExclusive), 0)
      const installmentTotal = cardResult.value.reduce((total, purchase) => total + purchase.cuotas
        .filter(installment => !installment.pagadaEn && isWithinBudgetCycle(installment.fechaVencimiento, cycle))
        .reduce((subtotal, installment) => subtotal + installment.monto + (purchase.gmfAplicado ? Math.round(installment.monto * 4 / 1000) : 0), 0), 0)
      setScheduledCommitments(recurringTotal + installmentTotal)
    }).catch(error => {
      console.error('No se pudieron calcular los compromisos del presupuesto:', error)
      if (alive) setScheduledCommitments(null)
    })
    return () => { alive = false }
  }, [mes, cycle.start, cycle.endExclusive])

  const monthMovs = useMemo(() => s.movs.filter(m => isWithinBudgetCycle(m.fecha, cycle)), [cycle, s.movs])
  const limits = budget?.limitesCategoria ?? { [OTHER_CATEGORY]: 0 }
  const selected = Object.keys(limits).filter(name => name !== OTHER_CATEGORY)
  const income = sum(monthMovs, 'ingreso')
  const expenses = sum(monthMovs, 'gasto')
  const salaryActual = sum(monthMovs.filter(m => normalizedCategory(m.cat) === normalizedCategory(SALARY_CATEGORY)), 'ingreso')
  const extraIncome = sum(monthMovs.filter(m => normalizedCategory(m.cat) === normalizedCategory(EXTRA_CATEGORY)), 'ingreso')
  const otherIncome = income - salaryActual - extraIncome
  const savingTransfers = budget?.carteraAhorroId
    ? s.transfers
        .filter(t => isWithinBudgetCycle(t.fecha, cycle))
        .reduce((total, t) => total + (t.hacia === budget.carteraAhorroId ? t.monto : 0) - (t.desde === budget.carteraAhorroId ? t.monto : 0), 0)
    : 0
  const available = budget ? saldoDisponibleHasta(cycle.endExclusive, s, budget.carteraAhorroId) : 0
  const savingPercent = budget?.ahorroObjetivo ? Math.round(savingTransfers / budget.ahorroObjetivo * 100) : 0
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
      ? { tone: 'warning' as const, text: `${nearLimitCategory.spent / nearLimitCategory.limit >= 0.9 ? 'Ojo' : 'Vas cerca'}: llevas ${money(nearLimitCategory.spent)} de ${money(nearLimitCategory.limit)} en ${nearLimitCategory.category}. Te quedan ${money(nearLimitCategory.remaining)} en este periodo.` }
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
  const cycleLabel = formatBudgetCycle(cycle)
  const movementRange = getBudgetCycleMovementRange(cycle)
  const categoryOptions = s.cats.filter(name => ![SALARY_CATEGORY, EXTRA_CATEGORY, OTHER_CATEGORY].some(skip => normalizedCategory(skip) === normalizedCategory(name)))
  const activeCount = categoryOptions.filter(name => name in limits).length
  const totalAssigned = Object.values(limits).reduce((total, value) => total + Number(value || 0), 0)
  const salaryPercent = budget?.salarioFijo ? Math.min(Math.round(salaryActual / budget.salarioFijo * 100), 100) : 0
  const totalSpentPercent = totalAssigned > 0 ? Math.round(expenses / totalAssigned * 100) : 0
  const clampedSpentPercent = Math.min(Math.max(totalSpentPercent, 0), 100)
  const circumference = 2 * Math.PI * 48
  const today = new Date()
  const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const cycleStartDate = new Date(`${cycle.start}T12:00:00`)
  const cycleEndDate = new Date(`${cycle.endExclusive}T12:00:00`)
  const cycleDays = Math.max(1, Math.round((cycleEndDate.getTime() - cycleStartDate.getTime()) / 86_400_000))
  const daysRemaining = todayISO < cycle.start
    ? cycleDays
    : todayISO >= cycle.endExclusive
      ? 0
      : Math.max(1, Math.round((cycleEndDate.getTime() - new Date(`${todayISO}T12:00:00`).getTime()) / 86_400_000))
  const dailyPace = daysRemaining > 0 ? available / daysRemaining : null
  const spentStatus = totalAssigned <= 0 ? 'Sin límites' : totalSpentPercent > 100 ? 'Excedido' : totalSpentPercent >= 100 ? 'Límite cubierto' : totalSpentPercent >= 75 ? 'Cerca del límite' : 'En orden'
  const spentTone = totalAssigned > 0 && totalSpentPercent > 100
    ? { text: 'text-[#ef4444]', border: 'border-[#ef4444]/30', badge: 'border-[#ef4444]/20 bg-[#ef4444]/10 text-[#ef4444]', ring: '#ef4444' }
    : totalAssigned > 0 && totalSpentPercent >= 75
      ? { text: 'text-[#f59e0b]', border: 'border-[#f59e0b]/30', badge: 'border-[#f59e0b]/20 bg-[#f59e0b]/10 text-[#f59e0b]', ring: '#f59e0b' }
      : { text: 'text-[#10b981]', border: 'border-[#10b981]/30', badge: 'border-[#10b981]/20 bg-[#10b981]/10 text-[#10b981]', ring: '#10b981' }
  const categoriesToRender = [
    ...categoryOptions.filter(category => !soloActivas || category in limits),
    OTHER_CATEGORY,
  ]

  return (
    <div className="mx-auto w-full max-w-[760px] space-y-4 font-sans text-[#f0f6fc] sm:space-y-5">
      <header className="flex items-center justify-between gap-3 border-b border-[#262c36]/70 bg-[#0d1117]/95 px-1 pb-3 pt-1">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#10b981]">JinTrack</p>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight">Presupuesto</h1>
            {dirty && <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f59e0b]/30 bg-[#f59e0b]/10 px-2 py-0.5 text-[10px] font-medium text-[#f59e0b]"><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#f59e0b]" />Sin guardar</span>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-full border border-[#262c36] bg-[#161b22] px-1 py-1">
            <button type="button" title="Mes anterior" aria-label="Mes anterior" onClick={() => { monthSelectedByUser.current = true; setMes(shiftMonth(mes, -1)) }} className="grid h-7 w-7 place-items-center rounded-full text-[#8b949e] transition-colors hover:bg-white/5 hover:text-white"><ChevronLeft size={16} /></button>
            <span className="min-w-[75px] px-1 text-center text-[11px] font-semibold capitalize text-[#f0f6fc] sm:min-w-[90px]">{monthLabel}</span>
            <button type="button" title="Mes siguiente" aria-label="Mes siguiente" onClick={() => { monthSelectedByUser.current = true; setMes(shiftMonth(mes, 1)) }} className="grid h-7 w-7 place-items-center rounded-full text-[#8b949e] transition-colors hover:bg-white/5 hover:text-white"><ChevronRight size={16} /></button>
          </div>
          <button type="button" title={saving ? 'Guardando presupuesto' : 'Guardar presupuesto'} aria-label={saving ? 'Guardando presupuesto' : 'Guardar presupuesto'} onClick={() => void save()} disabled={saving || loading || !budget} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#10b981] text-[#07130d] shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-400 active:scale-95 disabled:cursor-wait disabled:opacity-50"><Save size={17} strokeWidth={2.2} /></button>
        </div>
      </header>
      <div className="-mt-2 space-y-1 px-1 text-[10px] leading-relaxed text-[#8b949e]">
        <p>Periodo: <span className="font-medium text-[#c9d1d9]">{cycleLabel}</span>, definido por tus movimientos de Salario.</p>
        {!loading && budget?.heredadoDe && <p>Configuración heredada de <span className="font-medium capitalize text-[#c9d1d9]">{new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' }).format(new Date(`${budget.heredadoDe}-01T12:00:00`))}</span>; guardar crea una configuración propia para {monthLabel}.</p>}
      </div>

      {savedMessage && <div role="status" className="fixed bottom-24 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center gap-3 rounded-xl border border-[#10b981]/40 bg-[#161b22] px-4 py-3 shadow-2xl shadow-black/50 sm:bottom-6 sm:left-auto sm:right-6 sm:translate-x-0"><span className="grid h-7 w-7 place-items-center rounded-lg bg-[#10b981]/15 text-[#10b981]"><Check size={16} /></span><div><p className="text-xs font-semibold">Presupuesto guardado</p><p className="text-[11px] text-[#8b949e]">{savedMessage}</p></div></div>}

      {loading || !budget ? (
        <div className={`${surface} p-5 text-sm text-[#8b949e]`}>Cargando presupuesto…</div>
      ) : <>
        <section className={`${surface} relative overflow-hidden p-4 shadow-xl shadow-black/20`}>
          <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[#10b981]/10 blur-2xl" />
          <div className="relative flex items-center gap-3 sm:gap-5">
            <div className="relative h-24 w-24 shrink-0 sm:h-28 sm:w-28">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120" aria-label={`${totalSpentPercent}% del presupuesto consumido`}>
                <circle cx="60" cy="60" r="48" fill="none" stroke="#262c36" strokeWidth="11" />
                <circle cx="60" cy="60" r="48" fill="none" stroke={spentTone.ring} strokeWidth="11" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - clampedSpentPercent / 100)} className="transition-all duration-700" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-lg font-bold leading-none tabular-nums">{totalSpentPercent}%</span>
                <span className="mt-1 text-[9px] font-medium text-[#8b949e]">consumido</span>
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="mb-0.5 text-[11px] font-medium text-[#8b949e]">Total gastado</p>
              <p className="truncate font-mono text-lg font-bold tracking-tight tabular-nums sm:text-xl">{money(expenses)}</p>
              <p className="mt-0.5 text-[10px] text-[#8b949e]">de <span className="font-mono font-semibold tabular-nums text-[#c9d1d9]">{money(totalAssigned)}</span></p>
              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#262c36]/80 pt-2">
                <div className="min-w-0">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-[#8b949e]">Disponible</p>
                  <p className={`truncate font-mono text-sm font-bold tabular-nums ${available < 0 ? 'text-[#ef4444]' : 'text-[#10b981]'}`}>{money(available)}</p>
                </div>
                <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-semibold ${spentTone.badge}`}>{spentStatus}</span>
              </div>
            </div>
          </div>
          <div className="relative mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#262c36]/80 bg-[#0d1117]/80 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#10b981]/10 text-[#10b981]"><span className="text-sm">◷</span></span>
              <div className="min-w-0"><p className="text-[10px] leading-tight text-[#8b949e]">Ritmo diario disponible</p><p className="text-[9px] leading-tight text-[#6e7681]">{daysRemaining > 0 ? `${daysRemaining} días en el periodo` : 'Periodo finalizado'}</p></div>
            </div>
            <p className="shrink-0 font-mono text-xs font-bold tabular-nums">{dailyPace === null ? '—' : money(dailyPace)}<span className="font-sans text-[9px] font-normal text-[#8b949e]">/día</span></p>
          </div>
        </section>

        {adviceVisible && <section role="status" className={`relative flex items-start gap-2.5 rounded-xl border px-3.5 py-3 pr-9 ${advice.tone === 'danger' ? 'border-[#ef4444]/30 bg-[#ef4444]/10' : advice.tone === 'warning' ? 'border-[#f59e0b]/30 bg-[#f59e0b]/10' : advice.tone === 'positive' ? 'border-[#10b981]/25 bg-[#10b981]/10' : 'border-[#262c36] bg-[#161b22]'}`}>
          <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg ${advice.tone === 'danger' ? 'bg-[#ef4444]/15 text-[#ef4444]' : advice.tone === 'warning' ? 'bg-[#f59e0b]/15 text-[#f59e0b]' : advice.tone === 'positive' ? 'bg-[#10b981]/15 text-[#10b981]' : 'bg-[#8b949e]/10 text-[#8b949e]'}`}><Lightbulb size={13} /></span>
          <div className="min-w-0"><h2 className="text-[10px] font-semibold">Consejo del presupuesto</h2><p className="mt-0.5 text-[10px] leading-relaxed text-[#c9d1d9]">{advice.text}</p></div>
          <button type="button" aria-label="Ocultar consejo" title="Ocultar consejo" onClick={() => setAdviceVisible(false)} className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-md text-[#8b949e] transition-colors hover:bg-black/10 hover:text-[#f0f6fc]"><X size={14} /></button>
        </section>}

        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div><h2 className="text-sm font-semibold">Categorías</h2><p className="mt-0.5 text-[10px] text-[#8b949e]">Toca una para editar su límite.</p></div>
            <button type="button" aria-pressed={!soloActivas} onClick={() => setSoloActivas(value => !value)} className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#262c36] bg-[#161b22] px-2.5 py-1.5 text-[10px] font-medium text-[#8b949e] transition-colors hover:text-[#f0f6fc]">
              {soloActivas ? <Eye size={13} /> : <EyeOff size={13} />}
              {soloActivas ? 'Mostrar todas' : 'Solo activas'}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {categoriesToRender.map(category => {
              const other = category === OTHER_CATEGORY
              const active = other || category in limits
              const spent = expensesByCategory(category)
              const limit = limits[category] ?? 0
              const meta = percentMeta(spent, limit)
              const Icon = categoryIcon(category)
              const editing = editingCategory === category
              return <article key={category} className={`rounded-2xl border bg-[#161b22] p-3.5 transition-colors ${editing ? 'border-[#10b981]/50' : 'border-[#262c36] hover:border-[#3b4552]'}`}>
                <div className="flex items-start gap-2">
                  <button type="button" aria-expanded={editing} onClick={() => setEditingCategory(editing ? null : category)} className="min-w-0 flex-1 text-left">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border ${active ? 'border-[#262c36] bg-[#0d1117] text-[#c9d1d9]' : 'border-[#262c36]/60 bg-[#0d1117]/50 text-[#6e7681]'}`}><Icon size={16} /></span>
                        <div className="min-w-0"><h3 className="truncate text-xs font-semibold">{category}</h3><p className="mt-0.5 truncate font-mono text-[10px] tabular-nums text-[#c9d1d9]">{money(spent)} <span className="font-sans text-[#8b949e]">/ {limit > 0 ? money(limit) : 'Sin límite'}</span></p></div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className={`font-mono text-[10px] font-bold tabular-nums ${meta.percent > 100 ? 'text-[#ef4444]' : meta.percent >= 100 ? 'text-[#10b981]' : meta.percent >= 75 ? 'text-[#f59e0b]' : 'text-[#8b949e]'}`}>{limit > 0 ? `${meta.percent}%` : '—'}</span>
                        {limit > 0 && <span className={`rounded-full border px-1.5 py-0.5 text-[8px] font-semibold ${meta.tone}`}>{meta.percent > 100 ? 'Excedido' : meta.percent >= 100 ? 'Límite cubierto' : meta.percent >= 75 ? 'Cerca del límite' : 'En orden'}</span>}
                      </div>
                    </div>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#0d1117]"><div className={`h-full rounded-full transition-all duration-500 ${limit <= 0 ? 'bg-[#262c36]' : meta.percent > 100 ? 'bg-[#ef4444]' : meta.percent >= 75 ? 'bg-[#f59e0b]' : 'bg-[#10b981]'}`} style={{ width: `${limit > 0 ? Math.min(meta.percent, 100) : 0}%` }} /></div>
                  </button>
                  <button type="button" onClick={() => onViewCategory(movementRange.start, movementRange.end, other ? selected : [category], other)} className="mt-0.5 shrink-0 rounded-md px-1.5 py-1 text-[10px] font-semibold text-[#10b981] transition-colors hover:bg-[#10b981]/10" aria-label={other ? 'Ver Otros y movimientos de categorías sin límite activo' : `Ver movimientos de ${category}`}>Ver</button>
                </div>
                {editing && <div className="mt-3 border-t border-[#262c36] pt-3">
                  {other || active ? <label className="block"><span className="mb-1.5 block text-[10px] font-medium text-[#8b949e]">Límite de gasto</span><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#8b949e]">$</span><input type="number" min="0" step="10000" inputMode="numeric" value={limit || ''} placeholder="Sin límite" onChange={event => updateBudget({ ...budget, limitesCategoria: { ...limits, [category]: Math.max(0, Number(event.target.value)) } })} className="w-full rounded-lg border border-[#262c36] bg-[#0d1117] py-2 pl-7 pr-3 text-xs font-semibold text-[#f0f6fc] outline-none focus:border-[#10b981]" aria-label={`Límite de ${category}`} /></div></label>
                    : <p className="text-[10px] text-[#8b949e]">Esta categoría está agrupada en Otros.</p>}
                  {!other && <button type="button" role="switch" aria-checked={active} onClick={() => { toggleCategory(category, !active); if (!active) setEditingCategory(category) }} className="mt-2 inline-flex items-center gap-2 text-[10px] font-medium text-[#8b949e]">
                    <span className={`relative h-5 w-9 rounded-full transition-colors ${active ? 'bg-[#10b981]' : 'bg-[#30363d]'}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${active ? 'left-[18px]' : 'left-0.5'}`} /></span>
                    {active ? 'Categoría activa' : 'Activar categoría'}
                  </button>}
                </div>}
              </article>
            })}
          </div>
          {soloActivas && activeCount === 0 && <p className="mt-2 rounded-xl border border-dashed border-[#262c36] px-4 py-5 text-center text-xs text-[#8b949e]">No hay categorías activas. Pulsa “Mostrar todas” para elegir cuáles controlar.</p>}
        </section>

        <section className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <section className={`${surface} p-4 sm:p-5`}>
            <div className="mb-4 flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl border border-[#10b981]/20 bg-[#10b981]/10 text-[#10b981]"><Target size={16} /></span><div><h2 className="text-sm font-semibold">Plan mensual</h2><p className="text-[10px] text-[#8b949e]">El salario esperado no crea movimientos.</p></div></div>
            <div className="space-y-3.5">
              <label className="block"><span className="mb-1.5 block text-[10px] font-medium text-[#8b949e]">Salario fijo esperado</span><div className="relative"><span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-[#8b949e]">$</span><input type="number" min="0" step="50000" inputMode="numeric" value={budget.salarioFijo || ''} onChange={event => updateBudget({ ...budget, salarioFijo: Math.max(0, Number(event.target.value)) })} placeholder="0" className={`${inputClass} pl-8`} /></div></label>
              <label className="block"><span className="mb-1.5 block text-[10px] font-medium text-[#8b949e]">Meta mensual de ahorro</span><div className="relative"><span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-[#8b949e]">$</span><input type="number" min="0" step="50000" inputMode="numeric" value={budget.ahorroObjetivo || ''} onChange={event => updateBudget({ ...budget, ahorroObjetivo: Math.max(0, Number(event.target.value)) })} placeholder="500000" className={`${inputClass} pl-8`} /></div></label>
              <label className="block"><span className="mb-1.5 block text-[10px] font-medium text-[#8b949e]">Cartera de ahorro</span><div className="relative"><select value={budget.carteraAhorroId ?? ''} onChange={event => updateBudget({ ...budget, carteraAhorroId: event.target.value || null })} className={`${inputClass} cursor-pointer appearance-none pr-10 font-medium`}><option value="">Seleccionar cartera para medir transferencias</option>{s.carts.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select><ChevronDown size={15} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8b949e]" /></div></label>
              <div className={`${innerSurface} flex items-center gap-3 p-3`}><Ring percent={savingPercent} /><div className="min-w-0"><p className={`text-[10px] font-semibold ${savingPercent >= 100 ? 'text-[#10b981]' : 'text-[#f59e0b]'}`}>{budget.ahorroObjetivo === 0 ? 'Sin meta definida' : savingPercent >= 100 ? 'Meta completada' : `Faltan ${money(Math.max(0, budget.ahorroObjetivo - savingTransfers))}`}</p><p className="mt-0.5 font-mono text-[10px] font-medium tabular-nums">{money(savingTransfers)} <span className="font-sans font-normal text-[#8b949e]">de {money(budget.ahorroObjetivo)}</span></p><p className="mt-1 text-[9px] leading-snug text-[#8b949e]">Transferencias netas hacia {s.carts.find(c => c.id === budget.carteraAhorroId)?.nombre ?? 'la cartera elegida'}.</p></div></div>
            </div>
          </section>

          <section className={`${surface} p-4 sm:p-5`}>
            <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold">Ingresos del mes</h2><span className="font-mono text-xs font-semibold tabular-nums text-[#10b981]">{money(income)}</span></div>
            <div className="space-y-3.5">
              <div><div className="mb-1.5 flex items-center justify-between gap-2 text-[10px]"><span className="font-medium text-[#8b949e]">Salario</span><span className="font-mono tabular-nums"><strong className="text-[#f0f6fc]">{money(salaryActual)}</strong><span className="font-sans text-[#6e7681]"> / {money(budget.salarioFijo)}</span></span></div><div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0d1117]"><div className="h-full rounded-full bg-[#10b981] transition-all duration-500" style={{ width: `${salaryPercent}%` }} /></div></div>
              <div className={`${innerSurface} flex items-center justify-between px-3.5 py-2.5`}><span className="flex items-center gap-2.5 text-[10px] font-medium text-[#8b949e]"><i className="h-2 w-2 rounded-full bg-[#6e7681]" />Ingresos extra</span><span className="font-mono text-[10px] font-semibold tabular-nums">{money(extraIncome)}</span></div>
              <div className={`${innerSurface} flex items-center justify-between px-3.5 py-2.5`}><span className="flex items-center gap-2.5 text-[10px] font-medium text-[#8b949e]"><i className="h-2 w-2 rounded-full bg-[#10b981]" />Otras categorías</span><span className="font-mono text-[10px] font-semibold tabular-nums">{money(otherIncome)}</span></div>
            </div>
            <div className="mt-4 space-y-2 border-t border-[#262c36] pt-3"><p className="flex items-start gap-2 text-[9px] text-[#8b949e]"><ArrowDownLeft size={13} className="mt-0.5 shrink-0 text-[#10b981]" />Los ingresos se toman de movimientos registrados bajo sus categorías.</p><p className="flex items-start gap-2 text-[9px] text-[#8b949e]"><ArrowLeftRight size={13} className="mt-0.5 shrink-0 text-[#ef4444]" />Las transferencias no cuentan como ingreso ni gasto.</p></div>
          </section>
        </section>
      </>}
    </div>
  )
}
