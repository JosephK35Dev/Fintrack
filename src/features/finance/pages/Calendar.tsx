import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, CircleArrowDown, CircleArrowUp, CircleDollarSign, CreditCard, HandCoins, Repeat, Target } from 'lucide-react'
import type { Store } from '../../../lib'
import { money } from '../../../lib'
import { Card, Empty, Title } from '../../../shared/ui'
import { getGastosRecurrentes, type GastoRecurrente } from '../services/gastosRecurrentes'
import { getPresupuestoMensual } from '../services/presupuestos'
import { getComprasTarjeta, type CompraTarjeta } from '../services/comprasTarjeta'

type EventKind = 'ingreso' | 'gasto' | 'transferencia' | 'recurrente' | 'meta' | 'prestamo' | 'abono' | 'cuota'
type CalendarEvent = { id: string; date: string; title: string; amount: number; kind: EventKind; detail?: string }

const isoDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const dateFromISO = (value: string) => new Date(`${value.slice(0, 10)}T12:00:00`)
const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
const monthName = (date: Date) => new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' }).format(date)
const fullDate = (date: Date) => new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }).format(date)

function occurrenceDates(item: GastoRecurrente, start: Date, end: Date) {
  const result: string[] = []
  let date = dateFromISO(item.proximaFecha)
  if (item.frecuencia === 'mensual') {
    const day = item.diaMes || date.getDate()
    while (date < start) {
      const nextMonth = new Date(date.getFullYear(), date.getMonth() + 1, 1, 12)
      date = new Date(nextMonth.getFullYear(), nextMonth.getMonth(), Math.min(day, new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate()), 12)
    }
    while (date <= end) {
      if (date >= start) result.push(isoDate(date))
      const nextMonth = new Date(date.getFullYear(), date.getMonth() + 1, 1, 12)
      date = new Date(nextMonth.getFullYear(), nextMonth.getMonth(), Math.min(day, new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate()), 12)
    }
    return result
  }
  const interval = item.frecuencia === 'semanal' ? 7 : 15
  while (date < start) date.setDate(date.getDate() + interval)
  while (date <= end) {
    result.push(isoDate(date))
    date.setDate(date.getDate() + interval)
  }
  return result
}

const kindStyle: Record<EventKind, { label: string; color: string; Icon: typeof CircleArrowDown }> = {
  ingreso: { label: 'Ingreso', color: 'text-brand', Icon: CircleArrowDown },
  gasto: { label: 'Gasto', color: 'text-[#ff7b7b]', Icon: CircleArrowUp },
  transferencia: { label: 'Transferencia', color: 'text-[#7bb6ff]', Icon: Repeat },
  recurrente: { label: 'Recurrente', color: 'text-[#f5b85c]', Icon: CalendarDays },
  meta: { label: 'Meta', color: 'text-[#c39bff]', Icon: Target },
  prestamo: { label: 'Préstamo', color: 'text-[#f5b85c]', Icon: HandCoins },
  abono: { label: 'Abono recibido', color: 'text-[#7bb6ff]', Icon: CircleDollarSign },
  cuota: { label: 'Cuota tarjeta', color: 'text-[#f5b85c]', Icon: CreditCard },
}
const kindDot: Record<EventKind, string> = {
  ingreso: 'bg-brand', gasto: 'bg-[#ff7b7b]', transferencia: 'bg-[#7bb6ff]',
  recurrente: 'bg-[#f5b85c]', meta: 'bg-[#c39bff]', prestamo: 'bg-[#f5b85c]', abono: 'bg-[#7bb6ff]', cuota: 'bg-[#f5b85c]',
}

export function Calendar({ s }: { s: Store }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1, 12))
  const [selectedDate, setSelectedDate] = useState(() => isoDate(new Date()))
  const [recurring, setRecurring] = useState<GastoRecurrente[]>([])
  const [cardPurchases, setCardPurchases] = useState<CompraTarjeta[]>([])
  const [monthlyGoal, setMonthlyGoal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let alive = true
    setLoading(true)
    Promise.allSettled([getGastosRecurrentes(), getPresupuestoMensual(monthKey(month)), getComprasTarjeta()])
      .then(([recurringResult, budgetResult, cardResult]) => {
        if (!alive) return
        if (recurringResult.status === 'fulfilled') setRecurring(recurringResult.value)
        else setRecurring([])
        if (budgetResult.status === 'fulfilled') setMonthlyGoal(budgetResult.value?.ahorroObjetivo ?? 0)
        else setMonthlyGoal(0)
        setCardPurchases(cardResult.status === 'fulfilled' ? cardResult.value : [])
        setLoadError(recurringResult.status === 'rejected' || budgetResult.status === 'rejected')
      })
      .catch(error => {
        console.error('No se pudieron cargar los eventos del calendario:', error)
        if (alive) setLoadError(true)
      })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [month])

  const events = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1, 12)
    const last = new Date(month.getFullYear(), month.getMonth() + 1, 0, 12)
    const items: CalendarEvent[] = []
    for (const movement of s.movs) {
      const date = movement.fecha.slice(0, 10)
      if (!date.startsWith(monthKey(month))) continue
      items.push({ id: `movement:${movement.id}`, date, title: movement.desc, amount: movement.monto + (movement.tipo === 'gasto' ? movement.gmfMonto ?? 0 : 0), kind: movement.tipo, detail: movement.cat })
    }
    for (const transfer of s.transfers) {
      const date = transfer.fecha.slice(0, 10)
      if (!date.startsWith(monthKey(month))) continue
      const from = s.carts.find(cart => cart.id === transfer.desde)?.nombre ?? 'Cartera'
      const to = s.carts.find(cart => cart.id === transfer.hacia)?.nombre ?? 'Cartera'
      items.push({ id: `transfer:${transfer.id}`, date, title: `${from} → ${to}`, amount: transfer.monto, kind: 'transferencia' })
    }
    for (const loan of s.prestamos) {
      const loanDate = loan.fecha.slice(0, 10)
      if (loanDate.startsWith(monthKey(month))) items.push({ id: `loan:${loan.id}`, date: loanDate, title: `Préstamo a ${loan.persona}`, amount: loan.monto, kind: 'prestamo' })
      for (const payment of loan.abonos) {
        const paymentDate = payment.fecha.slice(0, 10)
        if (paymentDate.startsWith(monthKey(month))) items.push({ id: `loan-payment:${payment.id}`, date: paymentDate, title: `Abono de ${loan.persona}`, amount: payment.monto, kind: 'abono' })
      }
    }
    recurring.filter(item => item.activo).forEach(item => {
      occurrenceDates(item, first, last).forEach(date => items.push({ id: `recurring:${item.id}:${date}`, date, title: item.descripcion, amount: item.monto + (item.gmfAplicado ? Math.ceil(item.monto * 0.004) : 0), kind: 'recurrente', detail: 'Pendiente de confirmar' }))
    })
    cardPurchases.forEach(purchase => {
      purchase.cuotas.filter(installment => !installment.pagadaEn && installment.fechaVencimiento.startsWith(monthKey(month))).forEach(installment => {
        items.push({ id: `card-installment:${installment.id}`, date: installment.fechaVencimiento, title: `Cuota ${installment.numero}/${purchase.cantidadCuotas} · ${purchase.descripcion}`, amount: installment.monto, kind: 'cuota', detail: `${purchase.tarjeta} · Pendiente de confirmar` })
      })
    })
    if (monthlyGoal > 0) {
      s.metas.forEach(goal => {
        const saved = Math.max(0, goal.aporteManual + goal.carteras.reduce((sum, id) => sum + s.saldo(id), 0))
        const remaining = Math.max(0, goal.objetivo - saved)
        if (!remaining) return
        const completion = new Date(month.getFullYear(), month.getMonth() + Math.ceil(remaining / monthlyGoal), 1, 12)
        if (completion.getFullYear() === month.getFullYear() && completion.getMonth() === month.getMonth()) {
          items.push({ id: `goal:${goal.id}`, date: isoDate(completion), title: `Meta: ${goal.nombre}`, amount: goal.objetivo, kind: 'meta', detail: 'Fecha estimada con la meta mensual de ahorro' })
        }
      })
    }
    return items.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title))
  }, [cardPurchases, month, monthlyGoal, recurring, s])

  const selectedEvents = events.filter(event => event.date === selectedDate)
  const offset = (new Date(month.getFullYear(), month.getMonth(), 1, 12).getDay() + 6) % 7
  const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = [...Array(offset).fill(null), ...Array.from({ length: dayCount }, (_, index) => index + 1)]
  const today = isoDate(new Date())

  const changeMonth = (delta: number) => {
    const next = new Date(month.getFullYear(), month.getMonth() + delta, 1, 12)
    setMonth(next)
    setSelectedDate(isoDate(new Date(next.getFullYear(), next.getMonth(), 1, 12)))
  }

  return <div className="ui-screen app-view space-y-5">
    <Title>Calendario financiero</Title>
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.8fr)]">
      <Card className="p-4 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <button type="button" aria-label="Mes anterior" onClick={() => changeMonth(-1)} className="grid h-10 w-10 place-items-center rounded-xl border border-white/[0.08] text-mute transition hover:bg-white/[0.05] hover:text-ink"><ArrowLeft size={17} /></button>
          <h3 className="text-lg font-semibold capitalize">{monthName(month)}</h3>
          <button type="button" aria-label="Mes siguiente" onClick={() => changeMonth(1)} className="grid h-10 w-10 place-items-center rounded-xl border border-white/[0.08] text-mute transition hover:bg-white/[0.05] hover:text-ink"><ArrowRight size={17} /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center sm:gap-2">
          {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(day => <div key={day} className="pb-2 text-[10px] font-semibold uppercase tracking-wide text-mute sm:text-xs">{day}</div>)}
          {cells.map((day, index) => {
            if (!day) return <div key={`empty:${index}`} />
            const date = isoDate(new Date(month.getFullYear(), month.getMonth(), day, 12))
            const dayEvents = events.filter(event => event.date === date)
            const kinds = [...new Set(dayEvents.map(event => event.kind))]
            return <button key={date} type="button" onClick={() => setSelectedDate(date)} aria-label={`${day} de ${monthName(month)}${dayEvents.length ? `, ${dayEvents.length} eventos` : ''}`} aria-pressed={selectedDate === date} className={`min-h-[58px] rounded-xl border p-1.5 text-left transition sm:min-h-[78px] sm:p-2 ${selectedDate === date ? 'border-brand/50 bg-brand/[0.09]' : 'border-transparent hover:border-white/[0.08] hover:bg-white/[0.035]'} ${today === date ? 'ring-1 ring-inset ring-brand/40' : ''}`}>
              <span className={`text-xs tabular-nums sm:text-sm ${selectedDate === date ? 'font-semibold text-brand' : 'text-ink'}`}>{day}</span>
              {dayEvents.length > 0 && <span className="mt-1 flex min-h-2 flex-wrap gap-1">{kinds.slice(0, 3).map(kind => <i key={kind} className={`h-1.5 w-1.5 rounded-full ${kindDot[kind]}`} />)}</span>}
              {dayEvents.length > 1 && <span className="mt-0.5 hidden text-[9px] text-mute sm:block">{dayEvents.length} eventos</span>}
            </button>
          })}
        </div>
        <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-white/[0.07] pt-4">{(['ingreso', 'gasto', 'transferencia', 'recurrente', 'meta', 'prestamo', 'abono', 'cuota'] as const).map(kind => <span key={kind} className="inline-flex items-center gap-1.5 text-[10px] text-mute"><i className={`h-2 w-2 rounded-full ${kindDot[kind]}`} />{kindStyle[kind].label}</span>)}</div>
      </Card>

      <Card className="p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl border border-brand/20 bg-brand/[0.08] text-brand"><CalendarDays size={17} /></span><div><h3 className="text-sm font-semibold capitalize">{fullDate(dateFromISO(selectedDate))}</h3><p className="text-xs text-mute">Eventos del día</p></div></div>
        {loading ? <p className="py-8 text-center text-sm text-mute">Cargando eventos…</p> : loadError ? <p className="py-8 text-center text-sm text-[#f5b85c]">No se pudieron cargar los gastos recurrentes y el plan de ahorro.</p> : selectedEvents.length ? <div className="space-y-2">{selectedEvents.map(event => {
          const { Icon, color, label } = kindStyle[event.kind]
          return <div key={event.id} className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3"><span className={`mt-0.5 ${color}`}><Icon size={16} /></span><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><p className="truncate text-xs font-semibold">{event.title}</p><span className={`shrink-0 text-xs font-semibold tabular-nums ${color}`}>{money(event.amount)}</span></div><p className="mt-1 text-[10px] text-mute">{label}{event.detail ? ` · ${event.detail}` : ''}</p></div></div>
        })}</div> : <Empty t="No hay eventos para este día." icon={<CalendarDays size={19} />} />}
        <p className="mt-4 border-t border-white/[0.07] pt-3 text-[10px] leading-relaxed text-mute">Los gastos recurrentes son fechas previstas y no se registran hasta que los confirmes. Las metas muestran una fecha estimada; el salario solo aparece cuando registras el ingreso.</p>
      </Card>
    </div>
  </div>
}
