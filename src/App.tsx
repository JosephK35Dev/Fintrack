import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeftRight, LayoutDashboard, Plus, Settings, Target, Wallet } from 'lucide-react'
import { useMediaQuery } from './hooks/useMediaQuery'
import { supabase } from './supabase'
import { useJinTrackStore } from './app/useJinTrackStore'
import { NAV, TABS } from './app/navigation'
import { Mov, Transferencia, money, totalMovimiento } from './lib'
import { Analisis, AlertModal, Carteras, Dashboard, DashboardMobile, Metas, MotoPage, MovModal, Movimientos, TransferModal } from './Pages'
import { createMovimiento, updateMovimiento } from './features/finance/services/movimientos'
import { createTransferencia } from './features/finance/services/transferencias'
import { Config } from './features/finance/pages/ConfigCategories'
import { Budget } from './features/finance/pages/Budget'
import { RecurringExpenses } from './features/finance/pages/RecurringExpenses'
import { Calendar } from './features/finance/pages/Calendar'
import { Loans } from './features/finance/pages/Loans'
import { getGastosRecurrentes } from './features/finance/services/gastosRecurrentes'
import { getPresupuestoMensual } from './features/finance/services/presupuestos'
import { createNotifications } from './features/finance/services/notificaciones'
import { getComprasTarjeta, getConfigTarjeta } from './features/finance/services/comprasTarjeta'
import { getActiveBudgetMonth, getBudgetCycle, isWithinBudgetCycle } from './features/finance/utils/budgetCycle'

type BudgetCategoryFilter = { startDate: string; endDate: string; categories: string[]; excludeCategories: boolean; requestId: number }

const localISODate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const localMidday = (isoDate: string) => new Date(`${isoDate.slice(0, 10)}T12:00:00`)
const daysBetween = (from: string, to: string) => Math.round((localMidday(to).getTime() - localMidday(from).getTime()) / 86_400_000)

function nextCardDeadline(today: Date, paymentDay: number) {
  const currentLastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  let target = new Date(today.getFullYear(), today.getMonth(), Math.min(paymentDay, currentLastDay), 12)
  if (localISODate(target) < localISODate(today)) {
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1, 12)
    const lastDay = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate()
    target = new Date(nextMonth.getFullYear(), nextMonth.getMonth(), Math.min(paymentDay, lastDay), 12)
  }
  return localISODate(target)
}
export default function App() {

  const [displayName, setDisplayName] = useState('')

  useEffect(() => {
    let alive = true
    void supabase.auth.getSession().then(({ data }) => {
      if (!alive) return
      const metadata = data.session?.user.user_metadata ?? {}
      const name = [metadata.given_name, metadata.name, metadata.full_name]
        .find(value => typeof value === 'string' && value.trim())
      setDisplayName(typeof name === 'string' ? name.trim().split(/\s+/)[0] : '')
    })
    return () => { alive = false }
  }, [])

  const [showMore, setShowMore] =
    useState(false)
  const moreMenuRef = useRef<HTMLDivElement>(null)
  const moreButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!showMore) return
    const closeOutsideMenu = (event: PointerEvent) => {
      const target = event.target as Node
      if (moreMenuRef.current?.contains(target) || moreButtonRef.current?.contains(target)) return
      setShowMore(false)
    }
    const closeOnScroll = () => setShowMore(false)
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowMore(false)
    }

    document.addEventListener('pointerdown', closeOutsideMenu)
    window.addEventListener('scroll', closeOnScroll, { capture: true, passive: true })
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutsideMenu)
      window.removeEventListener('scroll', closeOnScroll, true)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [showMore])

  const [showFinance, setShowFinance] =
    useState(false)
  const [budgetCategoryFilter, setBudgetCategoryFilter] = useState<BudgetCategoryFilter | null>(null)
  const budgetCategoryFilterId = useRef(0)

  const isMobile = useMediaQuery('(max-width: 767px)')
  const [page, setPage] =
    useState<string>('dash')

  useLayoutEffect(() => {
    const previousRestoration = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => { window.history.scrollRestoration = previousRestoration }
  }, [])

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    const frame = window.requestAnimationFrame(() => window.scrollTo(0, 0))
    return () => window.cancelAnimationFrame(frame)
  }, [page])

  // ─────────────────────────────────────
  // MOVIMIENTOS
  // ─────────────────────────────────────

  const { s, movs, setMovs, transfers, setTransfers, alert, setAlert, modal, setModal, transferModalOpen, setTransferModalOpen } = useJinTrackStore()
  const [recurringDueCount, setRecurringDueCount] = useState(0)

  useEffect(() => {
    let alive = true
    const refreshDueCount = async () => {
      try {
        const today = new Date()
        const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
        const recurrentes = await getGastosRecurrentes()
        if (alive) setRecurringDueCount(recurrentes.filter(item => item.activo && item.proximaFecha.slice(0, 10) <= todayISO).length)
      } catch {
        if (alive) setRecurringDueCount(0)
      }
    }
    void refreshDueCount()
    const timer = window.setInterval(() => { void refreshDueCount() }, 60_000)
    window.addEventListener('jintrack:recurring-updated', refreshDueCount)
    return () => {
      alive = false
      window.clearInterval(timer)
      window.removeEventListener('jintrack:recurring-updated', refreshDueCount)
    }
  }, [])

  useEffect(() => {
    let alive = true
    const checkAlerts = async () => {
      const today = new Date()
      const month = getActiveBudgetMonth(today, s.movs)
      const cycle = getBudgetCycle(month, s.movs)
      const notices: Array<{ clave: string; tipo: 'presupuesto' | 'ahorro' | 'recurrente' | 'tarjeta'; titulo: string; mensaje: string }> = []
      const [budgetResult, recurrenceResult, cardResult, cardConfigResult] = await Promise.allSettled([
        getPresupuestoMensual(month),
        getGastosRecurrentes(),
        getComprasTarjeta(),
        getConfigTarjeta(),
      ])
      const budget = budgetResult.status === 'fulfilled' ? budgetResult.value : null
      const recurrentes = recurrenceResult.status === 'fulfilled' ? recurrenceResult.value : []
      const cardPurchases = cardResult.status === 'fulfilled' ? cardResult.value : []
      const cardConfig = cardConfigResult.status === 'fulfilled' ? cardConfigResult.value : null

      for (const item of recurrentes) {
        if (item.activo && item.proximaFecha.slice(0, 10) <= `${month}-${String(today.getDate()).padStart(2, '0')}`) {
          notices.push({ clave: `recurrente:${item.id}:${item.proximaFecha.slice(0, 10)}`, tipo: 'recurrente', titulo: 'Gasto recurrente por confirmar', mensaje: `${item.descripcion} · ${money(item.monto)} · vencía ${item.proximaFecha.slice(0, 10)}` })
        }
      }

      if (cardConfig && cardResult.status === 'fulfilled') {
        const timeParts = cardConfig.horaAviso.split(':').map(Number)
        const afterAlertTime = today.getHours() > (timeParts[0] ?? 9)
          || (today.getHours() === (timeParts[0] ?? 9) && today.getMinutes() >= (timeParts[1] ?? 0))
        if (afterAlertTime) {
          for (const purchase of cardPurchases) {
            for (const installment of purchase.cuotas) {
              if (installment.pagadaEn) continue
              const daysRemaining = daysBetween(localISODate(today), installment.fechaVencimiento)
              if (daysRemaining > cardConfig.diasAviso) continue
              const when = daysRemaining > 0 ? `vence en ${daysRemaining} ${daysRemaining === 1 ? 'día' : 'días'}` : daysRemaining === 0 ? 'vence hoy' : `venció hace ${Math.abs(daysRemaining)} ${Math.abs(daysRemaining) === 1 ? 'día' : 'días'}`
              notices.push({
                clave: `cuota_tarjeta:${installment.id}:recordatorio`,
                tipo: 'tarjeta',
                titulo: 'Pago de tarjeta pendiente',
                mensaje: `Cuota ${installment.numero}/${purchase.cantidadCuotas} de “${purchase.descripcion}” por ${money(installment.monto)}; ${when} (${installment.fechaVencimiento}).`,
              })
            }
          }
        }
      }

      if (budget) {
        const selected = Object.keys(budget.limitesCategoria).filter(name => name !== 'Otros')
        const monthExpenses = s.movs.filter(m => isWithinBudgetCycle(m.fecha, cycle) && m.tipo === 'gasto')
        const spendFor = (category: string) => monthExpenses
          .filter(m => category === 'Otros' ? m.cat === 'Otros' || !selected.includes(m.cat) : m.cat === category)
          .reduce((total, movement) => total + totalMovimiento(movement), 0)

        for (const [category, limit] of Object.entries(budget.limitesCategoria)) {
          if (limit <= 0) continue
          const spent = spendFor(category)
          const ratio = spent / limit
          if (ratio >= 1) {
            notices.push({ clave: `presupuesto:${month}:${category}:excedido`, tipo: 'presupuesto', titulo: `Límite superado: ${category}`, mensaje: `Gastaste ${money(spent)} de un límite de ${money(limit)}.` })
          } else if (ratio >= 0.75) {
            notices.push({ clave: `presupuesto:${month}:${category}:cerca`, tipo: 'presupuesto', titulo: `Te acercas al límite de ${category}`, mensaje: `Llevas ${money(spent)} de ${money(limit)} (${Math.round(ratio * 100)}%).` })
          }
        }

        if (budget.carteraAhorroId && budget.ahorroObjetivo > 0) {
          const saved = s.transfers.filter(t => isWithinBudgetCycle(t.fecha, cycle))
            .reduce((total, transfer) => total + (transfer.hacia === budget.carteraAhorroId ? transfer.monto : 0) - (transfer.desde === budget.carteraAhorroId ? transfer.monto : 0), 0)
          const ratio = saved / budget.ahorroObjetivo
          const walletName = s.carts.find(c => c.id === budget.carteraAhorroId)?.nombre ?? 'tu cartera de ahorro'
          if (ratio >= 1) notices.push({ clave: `ahorro:${month}:completado`, tipo: 'ahorro', titulo: 'Meta de ahorro completada', mensaje: `Llegaste a ${money(saved)} en ${walletName}; tu meta era ${money(budget.ahorroObjetivo)}.` })
          else if (ratio >= 0.75) notices.push({ clave: `ahorro:${month}:cerca`, tipo: 'ahorro', titulo: 'Vas cerca de tu meta de ahorro', mensaje: `Llevas ${money(saved)} de ${money(budget.ahorroObjetivo)} este mes.` })
        }
      }

      if (alive && notices.length) {
        try { await createNotifications(notices) } catch (error) { console.error('No se pudieron guardar las alertas:', error) }
      }
    }
    void checkAlerts()
    const timer = window.setInterval(() => { void checkAlerts() }, 60_000)
    return () => { alive = false; window.clearInterval(timer) }
  }, [s.movs, s.transfers, s.carts])

  // GUARDAR MOVIMIENTO
  // ─────────────────────────────────────

  const save = async (m: Mov) => {
    try {
      const categoria =
        await supabase
          .from('categorias')
          .select('id, nombre')
          .eq('nombre', m.cat)
          .single()

      if (categoria.error) {
        throw categoria.error
      }

      const categoriaId =
        categoria.data?.id ?? null

      const exists =
        movs.some(
          x => x.id === m.id
        )

      if (exists) {
        const actualizado =
          await updateMovimiento(
            m,
            categoriaId
          )

        setMovs(
          movs.map(x =>
            x.id === actualizado.id
              ? actualizado
              : x
          )
        )
      } else {
        const nuevo =
          await createMovimiento(
            m,
            categoriaId
          )

        setMovs([
          nuevo,
          ...movs,
        ])
        if (m.tipo === 'ingreso' && m.cat.trim().toLocaleLowerCase('es-CO') === 'salario') {
          try {
            const [purchasesResult, configResult] = await Promise.allSettled([getComprasTarjeta(), getConfigTarjeta()])
            if (purchasesResult.status === 'fulfilled' && configResult.status === 'fulfilled' && configResult.value) {
              const deadline = nextCardDeadline(new Date(), configResult.value.diaPago)
              const dueInstallments = purchasesResult.value.flatMap(purchase => purchase.cuotas
                .filter(installment => !installment.pagadaEn && installment.fechaVencimiento <= deadline)
                .map(installment => ({ purchase, installment })))
              if (dueInstallments.length) {
                const total = dueInstallments.reduce((sum, row) => sum + row.installment.monto, 0)
                const nextDate = dueInstallments.map(row => row.installment.fechaVencimiento).sort()[0]
                const preview = dueInstallments.slice(0, 3).map(({ purchase, installment }) => `${purchase.descripcion}: ${money(installment.monto)}`).join(' · ')
                await createNotifications([{
                  clave: `salario_tarjeta:${nuevo.id}`,
                  tipo: 'tarjeta',
                  titulo: 'Recuerda las cuotas de tu tarjeta',
                  mensaje: `Tienes ${dueInstallments.length} ${dueInstallments.length === 1 ? 'cuota por pagar' : 'cuotas por pagar'} por ${money(total)} antes del próximo límite (${nextDate}). ${preview}${dueInstallments.length > 3 ? ' · y otras' : ''}`,
                }])
              }
            }
          } catch (notificationError) {
            console.error('No se pudo crear el aviso de cuotas al registrar el salario:', notificationError)
          }
        }
      }

      setModal(null)
    } catch (error) {
      console.error(
        'Error guardando movimiento:',
        error
      )

      setAlert({
        title: 'Error',
        message:
          'No se pudo guardar el movimiento en Supabase.',
        variant: 'danger',
        confirmText: 'Entendido',
      })
    }
  }

  const saveDashboardTransfer = async (t: Transferencia) => {
    if (t.monto > s.saldo(t.desde)) {
      setAlert({ title: 'Saldo insuficiente', message: 'La cartera de origen no tiene saldo suficiente para esta transferencia.', variant: 'warning', confirmText: 'Entendido' })
      return
    }
    try {
      const nueva = await createTransferencia(t)
      setTransfers([nueva, ...transfers])
      setTransferModalOpen(false)
    } catch (error) {
      console.error('Error creando transferencia:', error)
      setAlert({ title: 'Error', message: 'No se pudo guardar la transferencia en Supabase.', variant: 'danger', confirmText: 'Entendido' })
    }
  }

  return (
    <div className="min-h-screen bg-bg text-ink">

      {/* Ambient background */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-brand/[0.035] blur-3xl" />

        <div className="absolute right-0 top-20 h-80 w-80 rounded-full bg-indigo-400/[0.025] blur-3xl" />
      </div>

      {/* Barra superior (escritorio) */}
      <header className="hidden md:block">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-3 px-5 pb-4 pt-5">
          <div className="flex items-center gap-2.5 text-[17px] font-semibold">
            <span className="grid h-[26px] w-[26px] place-items-center rounded-lg bg-brand text-bg">
              <Wallet size={16} />
            </span>
            JinTrack
          </div>

          <nav
            aria-label="Principal"
            className="flex gap-0.5 overflow-x-auto rounded-full border border-white/[0.07] bg-[#111619] p-1 [scrollbar-width:none]"
          >
            {TABS.map(t => (
              <button
                key={t.id}
                onClick={() => setPage(t.id)}
                className={`whitespace-nowrap rounded-full px-3.5 py-[7px] text-[13.5px] transition-colors ${
                  page === t.id
                    ? 'bg-[#161d21] text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,0.13)]'
                    : 'text-mute hover:text-ink'
                }`}
              >
                <span>{t.label}</span>
                {t.id === 'recurrentes' && recurringDueCount > 0 && <span aria-label={`${recurringDueCount} vencidos`} className="grid min-w-4 place-items-center rounded-full bg-[#f5b85c] px-1 text-[10px] font-bold leading-4 text-[#0a0d0f]">{recurringDueCount}</span>}
              </button>
            ))}

            <button
              onClick={() => setPage('config')}
              aria-label="Configuración"
              title="Configuración"
              className={`grid place-items-center rounded-full px-3 transition-colors ${
                page === 'config'
                  ? 'bg-[#161d21] text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,0.13)]'
                  : 'text-mute hover:text-ink'
              }`}
            >
              <Settings size={16} />
            </button>
          </nav>
        </div>
      </header>
      {/* Main */}
      <main className={`mx-auto ${
        page === 'dash'
          ? 'max-w-none !p-0'
        : `${page === 'presupuesto' ? 'max-w-[1280px]' : 'max-w-[1120px]'} p-4 pb-28 md:px-5 md:pb-16 md:pt-2 mobile-safe-top`
     }`}>
        {page === 'dash' && (isMobile ? <DashboardMobile s={s} displayName={displayName} onNavigate={setPage} /> : <Dashboard s={s} displayName={displayName} onNavigate={setPage} />)}
        {page === 'movs' && <Movimientos s={s} initialFilter={budgetCategoryFilter} onInitialFilterApplied={requestId => setBudgetCategoryFilter(current => current?.requestId === requestId ? null : current)} />}
        {page === 'carts' && <Carteras s={s} />}
        {page === 'metas' && <Metas s={s} />}
        {page === 'presupuesto' && <Budget s={s} onViewCategory={(startDate, endDate, categories, excludeCategories = false) => { budgetCategoryFilterId.current += 1; setBudgetCategoryFilter({ startDate, endDate, categories, excludeCategories, requestId: budgetCategoryFilterId.current }); setPage('movs') }} />}
        {page === 'recurrentes' && <RecurringExpenses s={s} />}
        {page === 'calendario' && <Calendar s={s} />}
        {page === 'prestamos' && <Loans s={s} />}
        {page === 'analisis' && <Analisis s={s} />}
        {page === 'moto' && <MotoPage s={s} />}
        {page === 'config' && <Config s={s} />}
      </main>

      {/* Mobile finance menu */}
      {showFinance && (
        <div className="
    md:hidden
    fixed inset-x-3 bottom-[calc(96px+env(safe-area-inset-bottom))]
    z-30
    rounded-2xl
    border border-white/[0.06]
    bg-[#111619]/95
    p-3
    shadow-2xl
    backdrop-blur-2xl
  ">

          <div className="grid grid-cols-2 gap-2">

            {NAV.finanzas.map(n => (
              <button
                key={n.id}
                onClick={() => {
                  setPage(n.id)
                  setShowFinance(false)
                }}
                className={`
            flex items-center gap-3
            rounded-xl px-3 py-3
            text-left
            transition-colors
            ${page === n.id
                    ? 'bg-brand/10 text-brand'
                    : 'text-mute hover:bg-hover hover:text-ink'
                  }
          `}
              >
                <n.icon size={19} />

                <span className="flex items-center gap-2 text-sm">
                  {n.label}
                  {n.id === 'recurrentes' && recurringDueCount > 0 && <span aria-label={`${recurringDueCount} vencidos`} className="grid min-w-4 place-items-center rounded-full bg-[#f5b85c] px-1 text-[10px] font-bold leading-4 text-[#0a0d0f]">{recurringDueCount}</span>}
                </span>
              </button>
            ))}

          </div>

        </div>
      )}

      {/* Mobile more menu */}
      {showMore && (
        <div className="
    md:hidden
    fixed inset-x-3 bottom-20
    z-30
    rounded-2xl
    border border-white/[0.06]
    bg-[#111619]/95
    p-3
    shadow-2xl
    backdrop-blur-2xl
  " ref={moreMenuRef}>

          <div className="grid grid-cols-2 gap-2">

            {[...NAV.finanzas, ...NAV.personal].map(n => (
              <button
                key={n.id}
                onClick={() => {
                  setPage(n.id)
                  setShowMore(false)
                }}
                className={`
            flex items-center gap-3
            rounded-xl px-3 py-3
            text-left
            transition-colors
            ${page === n.id
                    ? 'bg-brand/10 text-brand'
                    : 'text-mute hover:bg-hover hover:text-ink'
                  }
          `}
              >
                <n.icon size={19} />

                <span className="text-sm">
                  {n.label}
                </span>
              </button>
            ))}


            {/* Configuración */}
            <button
              onClick={() => {
                setPage('config')
                setShowMore(false)
              }}
              className={`
          flex items-center gap-3
          rounded-xl px-3 py-3
          text-left
          transition-colors
          ${page === 'config'
                  ? 'bg-brand/10 text-brand'
                  : 'text-mute hover:bg-hover hover:text-ink'
                }
        `}
            >
              <Settings size={19} />

              <span className="text-sm">
                Configuración
              </span>
            </button>

          </div>

        </div>
      )}

      {isMobile && <div className="mb-dashboard"><div className="mb-dock">
        <nav aria-label="Principal">
          <button className={page === 'dash' ? 'mb-on' : ''} onClick={() => { setPage('dash'); setShowMore(false); setShowFinance(false) }}><LayoutDashboard size={22} />Inicio</button>
          <button className={page === 'movs' ? 'mb-on' : ''} onClick={() => { setPage('movs'); setShowMore(false); setShowFinance(false) }}><ArrowLeftRight size={22} />Movs</button>
          <button className="mb-fab" aria-label="Nuevo movimiento" onClick={() => { s.openMov(); setShowMore(false); setShowFinance(false) }}><Plus size={26} /></button>
          <button className={page === 'metas' ? 'mb-on' : ''} onClick={() => { setPage('metas'); setShowMore(false); setShowFinance(false) }}><Target size={22} />Metas</button>
          <button ref={moreButtonRef} className={showMore || showFinance ? 'mb-on' : ''} onClick={() => { setShowMore(!showMore); setShowFinance(false) }}><Wallet size={22} />Más</button>
        </nav>
      </div></div>}

      {transferModalOpen && <TransferModal s={s} onSave={saveDashboardTransfer} onClose={() => setTransferModalOpen(false)} />}

      {/* Movimiento modal */}
      {modal && (
        <MovModal
          s={s}
          mov={modal.mov}
          onSave={save}
          onClose={() =>
            setModal(null)
          }
        />
      )}

      {/* Alert modal */}
      {alert && (
        <AlertModal
          alert={alert}
          onClose={() =>
            setAlert(null)
          }
        />
      )}
    </div>
  )
}
