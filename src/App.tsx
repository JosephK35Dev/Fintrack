import { useState } from 'react'
import { ArrowLeftRight, LayoutDashboard, Plus, Settings, Target, Wallet } from 'lucide-react'
import { useMediaQuery } from './hooks/useMediaQuery'
import { supabase } from './supabase'
import { useFinTrackStore } from './app/useFinTrackStore'
import { NAV, TABS } from './app/navigation'
import { Mov, Transferencia } from './lib'
import { Analisis, AlertModal, Carteras, Dashboard, DashboardMobile, Metas, MotoPage, MovModal, Movimientos, TransferModal } from './Pages'
import { CentroTrabajo } from './features/productivity/pages/WorkCenter'
import { createMovimiento, updateMovimiento } from './features/finance/services/movimientos'
import { createTransferencia } from './features/finance/services/transferencias'
import { Config, Tareas, Habitos } from './features/productivity/pages/ProductivityPages'
export default function App() {

  const [showMore, setShowMore] =
    useState(false)

  const [showFinance, setShowFinance] =
    useState(false)

  const isMobile = useMediaQuery('(max-width: 767px)')
  const [page, setPage] =
    useState<string>('dash')

  // ─────────────────────────────────────
  // MOVIMIENTOS
  // ─────────────────────────────────────

  const { s, movs, setMovs, transfers, setTransfers, alert, setAlert, modal, setModal, transferModalOpen, setTransferModalOpen } = useFinTrackStore()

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
            FinTrack
          </div>

          <nav
            aria-label="Principal"
            className="flex gap-0.5 overflow-x-auto rounded-full border border-white/[0.07] bg-[#0d0f0e] p-1 [scrollbar-width:none]"
          >
            {TABS.map(t => (
              <button
                key={t.id}
                onClick={() => setPage(t.id)}
                className={`whitespace-nowrap rounded-full px-3.5 py-[7px] text-[13.5px] transition-colors ${
                  page === t.id
                    ? 'bg-[#131615] text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,0.13)]'
                    : 'text-mute hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            ))}

            <button
              onClick={() => setPage('config')}
              aria-label="Configuración"
              title="Configuración"
              className={`grid place-items-center rounded-full px-3 transition-colors ${
                page === 'config'
                  ? 'bg-[#131615] text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,0.13)]'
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
          : 'max-w-[1120px] p-4 pb-28 md:px-5 md:pb-16 md:pt-2'
     }`}>
        {page === 'dash' && (isMobile ? <DashboardMobile s={s} onNavigate={setPage} /> : <Dashboard s={s} onNavigate={setPage} />)}
        {page === 'movs' && <Movimientos s={s} />}
        {page === 'carts' && <Carteras s={s} />}
        {page === 'metas' && <Metas s={s} />}
        {page === 'analisis' && <Analisis s={s} />}
        {page === 'tareas' && <Tareas s={s} />}
        {page === 'habitos' && <Habitos s={s} />}
        {page === 'moto' && <MotoPage s={s} />}
        {page === 'config' && <Config s={s} />}
        <CentroTrabajo visible={page === 'trabajo'} />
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

                <span className="text-sm">
                  {n.label}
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
  ">

          <div className="grid grid-cols-2 gap-2">

            {[...NAV.finanzas, ...NAV.productividad, ...NAV.personal].map(n => (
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
          <button className={showMore || showFinance ? 'mb-on' : ''} onClick={() => { setShowMore(!showMore); setShowFinance(false) }}><Wallet size={22} />Más</button>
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
