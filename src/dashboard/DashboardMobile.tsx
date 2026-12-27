import { Fragment, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Bike,
  Bell,
  ChevronRight,
  Eye,
  EyeOff,
  LogOut,
} from 'lucide-react'
import { Store, daysAgo, money, totalMovimiento, uid } from '../lib'
import { useDashboardData } from '../features/finance/hooks/useDashboardData'
import { getPresupuestoMensual, type PresupuestoMensual } from '../features/finance/services/presupuestos'
import './dashboard-mobile.css'

const COLORS = ['#70d6a5', '#3fa37a', '#9fe8c4', '#2f7d5c', '#56615b', '#a8b3ad', '#1f5a42', '#c9f2de']
const W = 320
const H = 100

type Page = 'moto' | 'movs'
const currentMonth = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function useCountUp(target: number, ms = 1300) {
  const [value, setValue] = useState(0)
  const from = useRef(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      from.current = target
      setValue(target)
      return
    }
    const start = from.current
    const t0 = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms)
      const v = start + (target - start) * (1 - Math.pow(1 - p, 4))
      from.current = v
      setValue(v)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])

  return value
}

export function DashboardMobile({
  s,
  displayName,
  onNavigate,
}: {
  s: Store
  displayName?: string
  onNavigate?: (page: Page) => void
}) {
  const d = useDashboardData(s)
  const [hide, setHide] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [mini, setMini] = useState(false)
  const [scrub, setScrub] = useState<number | null>(null)
  const [railIdx, setRailIdx] = useState(0)
  const [hl, setHl] = useState<number | null>(null)
  const [ready, setReady] = useState(false)
  const [presupuesto, setPresupuesto] = useState<PresupuestoMensual | null>(null)
  const bigRef = useRef<HTMLDivElement>(null)
  const sparkRef = useRef<HTMLDivElement>(null)
  const accountRef = useRef<HTMLDivElement>(null)

  const animado = useCountUp(d.total)
  const mask = (n: number) => (hide ? '$ ••••••' : money(n))

  useEffect(() => {
    const el = bigRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setMini(!e.isIntersecting), {
      rootMargin: '-70px 0px 0px 0px',
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 80)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!accountOpen) return
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [accountOpen])

  useEffect(() => {
    let alive = true
    const mes = currentMonth()
    void getPresupuestoMensual(mes).then(value => {
      if (alive) setPresupuesto(value)
    }).catch(error => console.error('No se pudo cargar la meta de ahorro:', error))
    return () => { alive = false }
  }, [])

  // ── Gráfica de 30 días ──
  const valores = d.serie.map(p => p.valor)
  const min = Math.min(...valores)
  const max = Math.max(...valores)
  const rango = max - min || 1
  const X = (i: number) => (i / (d.serie.length - 1)) * W
  const Y = (v: number) => H - 10 - ((v - min) / rango) * (H - 26)
  const linea = d.serie
    .map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p.valor).toFixed(1)}`)
    .join(' ')
  const area = `${linea} L${W} ${H} L0 ${H}Z`

  const mover = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = sparkRef.current?.getBoundingClientRect()
    if (!r) return
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
    setScrub(Math.round(x * (d.serie.length - 1)))
  }
  const puntoScrub = scrub !== null ? d.serie[scrub] : null
  const etiquetaScrub = puntoScrub
    ? (() => {
        const [y, m, dd] = puntoScrub.fecha.split('-').map(Number)
        return `${new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' }).format(
          new Date(y, m - 1, dd)
        )}, ${mask(puntoScrub.valor)}`
      })()
    : ''

  // ── Movimientos y categorías ──
  const totalGastos = d.categorias.reduce((a, c) => a + c.value, 0)
  const mesActual = currentMonth()
  const ahorroMes = presupuesto?.carteraAhorroId
    ? s.transfers.filter(t => t.fecha.slice(0, 7) === mesActual)
      .reduce((total, t) => total + (t.hacia === presupuesto.carteraAhorroId ? t.monto : 0) - (t.desde === presupuesto.carteraAhorroId ? t.monto : 0), 0)
    : 0
  const ahorroProgreso = presupuesto?.ahorroObjetivo ? Math.min(100, Math.max(0, ahorroMes / presupuesto.ahorroObjetivo * 100)) : 0
  const gastoMotoMes = s.gastosMoto.filter(g => g.fecha.slice(0, 7) === mesActual).reduce((total, g) => total + g.valor, 0)
  const totalCarteras = s.carts.reduce((total, cartera) => total + Math.abs(s.saldo(cartera.id)), 0)
  const walletBadge = (name: string) => {
    const normalized = name.toLocaleLowerCase('es-CO')
    if (normalized.includes('nequi')) return { label: 'NQ', color: '#e879f9', background: 'rgba(232,121,249,.13)' }
    if (normalized.includes('cartera real')) return { label: 'EF', color: '#70d6a5', background: 'rgba(112,214,165,.13)' }
    if (normalized.includes('ahorro')) return { label: 'AH', color: '#60a5fa', background: 'rgba(96,165,250,.13)' }
    if (normalized.includes('nu')) return { label: 'NU', color: '#a78bfa', background: 'rgba(167,139,250,.13)' }
    return { label: name.slice(0, 2).toLocaleUpperCase('es-CO'), color: '#70d6a5', background: 'rgba(112,214,165,.13)' }
  }

  const abrirIngreso = () =>
    s.openMov({
      id: uid(),
      desc: '',
      tipo: 'ingreso',
      monto: 0,
      fecha: daysAgo(0),
      cat: s.cats[0] ?? '',
      cartera: undefined,
    })

  return (
    <div className="mb-dashboard">
      <div className={`mb-mini ${mini ? 'mb-show' : ''}`} aria-hidden={!mini}>
        <div>
          <small>Balance</small>
          <span>{mask(d.total)}</span>
        </div>
      </div>

      <div className="mb-app">
        <div className="mb-glow" />

        <header className="mb-top">
          <div>
            <p>{d.fechaActual.charAt(0).toLocaleUpperCase('es-CO')}{d.fechaActual.slice(1)}</p>
            <h1>{d.saludo}{displayName ? `, ${displayName}` : ''}</h1>
          </div>
          <div className="mb-top-actions">
            <button className="mb-round" onClick={() => setHide(v => !v)} aria-label={hide ? 'Mostrar montos' : 'Ocultar montos'} aria-pressed={hide}>
              {hide ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
            <button className="mb-round mb-notifications" onClick={() => window.dispatchEvent(new Event('jintrack:open-notifications'))} aria-label="Abrir notificaciones"><Bell size={17} /></button>
            <div className="mb-account-wrap" ref={accountRef}>
              <button
                type="button"
                className="mb-avatar"
                onClick={() => setAccountOpen(open => !open)}
                aria-label="Abrir opciones de cuenta"
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                title="Cuenta"
              >JR</button>
              {accountOpen && <div className="mb-account-menu" role="menu" aria-label="Opciones de cuenta">
                <p className="mb-account-label">Cuenta JinTrack</p>
                <button
                  type="button"
                  role="menuitem"
                  className="mb-account-logout"
                  onClick={() => {
                    setAccountOpen(false)
                    window.dispatchEvent(new Event('jintrack:sign-out'))
                  }}
                ><LogOut size={15} aria-hidden="true" />Cerrar sesión</button>
              </div>}
            </div>
          </div>
        </header>

        <section className="mb-hero">
          <div className="mb-hero-glow" />
          <p className="mb-lbl">Balance total</p>
          <div ref={bigRef} className={`mb-big ${hide ? 'mb-hid' : ''}`}>
            {mask(animado)}
          </div>
          <span className={`mb-pill ${d.balanceMes < 0 ? 'mb-neg' : ''}`}>
            Este mes <b>{d.balanceMes < 0 ? '' : '+'}{mask(d.balanceMes)}</b>
          </span>

          {presupuesto && presupuesto.ahorroObjetivo > 0 && <div className="mb-goal">
            <div><span>Disponible vs. Meta de ahorro</span><b>{Math.round(ahorroProgreso)}% meta</b></div>
            <div className="mb-goal-track"><i style={{ width: `${ahorroProgreso}%` }} /></div>
          </div>}

          <div className="mb-chart-head">
            <span>Evolución del saldo · últimos 30 días</span>
            <b>{scrub === null ? 'Toca para explorar' : ''}</b>
          </div>
          <div
            ref={sparkRef}
            className={`mb-spark ${scrub !== null ? 'mb-touch' : ''}`}
            onPointerDown={mover}
            onPointerMove={e => scrub !== null && mover(e)}
            onPointerUp={() => setScrub(null)}
            onPointerLeave={() => setScrub(null)}
            onPointerCancel={() => setScrub(null)}
          >
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Balance de los últimos 30 días">
              <defs>
                <linearGradient id="mb-g" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#70d6a5" stopOpacity=".3" />
                  <stop offset="1" stopColor="#70d6a5" stopOpacity="0" />
                </linearGradient>
                <clipPath id="mb-clip">
                  <rect className="mb-reveal" x="0" y="0" width={W} height={H} />
                </clipPath>
              </defs>
              <g clipPath="url(#mb-clip)">
                <path d={area} fill="url(#mb-g)" />
                <path className="mb-ln" d={linea} vectorEffect="non-scaling-stroke" />
              </g>
              {scrub !== null && (
                <line className="mb-cur" x1={X(scrub)} x2={X(scrub)} y1="0" y2={H} vectorEffect="non-scaling-stroke" />
              )}
            </svg>
            <div className="mb-stip" style={{ left: `${scrub !== null ? (scrub / (d.serie.length - 1)) * 100 : 0}%` }}>
              {etiquetaScrub}
            </div>
          </div>
        </section>

        <div className="mb-qa">
          <button onClick={abrirIngreso}>
            <span className="mb-ic mb-g"><ArrowDownLeft size={19} /></span>Ingreso
          </button>
          <button onClick={() => s.openMov()}>
            <span className="mb-ic mb-r"><ArrowUpRight size={19} /></span>Gasto
          </button>
          <button onClick={() => s.openTransfer()}>
            <span className="mb-ic mb-y"><ArrowLeftRight size={19} /></span>Transferir
          </button>
        </div>

        <section className="mb-section">
          <div className="mb-sec">
            <h2>Carteras</h2>
            <span>{s.carts.length} {s.carts.length === 1 ? 'cuenta' : 'cuentas'}</span>
          </div>
          {s.carts.length ? (
            <>
              <div
                className="mb-rail"
                onScroll={e => {
                  const r = e.currentTarget
                  setRailIdx(Math.round(r.scrollLeft / (r.scrollWidth / s.carts.length)))
                }}
              >
                {s.carts.map(c => (
                  <div className="mb-w" key={c.id}>
                    <div className="mb-w-top">
                      <span className="mb-wallet-badge" style={{ color: walletBadge(c.nombre).color, background: walletBadge(c.nombre).background }}>{walletBadge(c.nombre).label}</span>
                      <span className="mb-wallet-share">{hide || totalCarteras === 0 ? '••' : `${Math.round(Math.abs(s.saldo(c.id)) / totalCarteras * 100)}%`}</span>
                    </div>
                    <div>
                      <span className="mb-wallet-name">{c.nombre}</span>
                      <b>{mask(s.saldo(c.id))}</b>
                      <small>{c.incluirEnTotal ? 'En tu balance' : 'Fuera del balance'}</small>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mb-dots">
                {s.carts.map((c, i) => (
                  <i key={c.id} className={i === railIdx ? 'mb-on' : ''} />
                ))}
              </div>
            </>
          ) : (
            <div className="mb-empty">Todavía no tienes carteras.</div>
          )}
        </section>

        <section className="mb-section">
          <div className="mb-sec">
            <h2>Recientes</h2>
            <button onClick={() => onNavigate?.('movs')}>Ver todos</button>
          </div>
          {d.recientes.length ? (
            d.recientes.map((m, i) => {
              const ingreso = m.tipo === 'ingreso'
              const cartera = s.carts.find(c => c.id === m.cartera)
              const dia = d.etiquetaDia(m.fecha)
              const nuevoDia = i === 0 || dia !== d.etiquetaDia(d.recientes[i - 1].fecha)
              return (
                <Fragment key={m.id}>
                  {nuevoDia && <p className="mb-day">{dia}</p>}
                  <div className="mb-mv" style={{ animationDelay: `${i * 50}ms` }}>
                    <span className={`mb-ic ${ingreso ? 'mb-g' : 'mb-r'}`}>
                      {ingreso ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                    </span>
                    <div className="mb-m">
                      <p>{m.desc}</p>
                      <small>{m.cat}{cartera ? `, ${cartera.nombre}` : ''}</small>
                    </div>
                    <span className={`mb-amt ${ingreso ? 'mb-p' : 'mb-n'}`}>
                      {ingreso ? '+' : '−'}{mask(totalMovimiento(m))}
                    </span>
                  </div>
                </Fragment>
              )
            })
          ) : (
            <div className="mb-empty">Sin movimientos todavía. Registra el primero.</div>
          )}
        </section>

        <section className="mb-section">
          <div className="mb-sec"><h2>Gastos por categoría</h2><span>{mask(totalGastos)}</span></div>
          {d.categorias.length ? (
            <div className={`mb-cats ${hl !== null ? 'mb-f' : ''}`}>
              <div className="mb-bar">
                {d.categorias.map((c, i) => (
                  <i
                    key={c.name}
                    className={hl === i ? 'mb-hl' : ''}
                    style={{ background: COLORS[i % COLORS.length], width: ready ? `${(c.value / totalGastos) * 100}%` : 0 }}
                  />
                ))}
              </div>
              <div className="mb-cl">
                {d.categorias.map((c, i) => (
                  <button
                    key={c.name}
                    className={`mb-cr ${hl === i ? 'mb-hl' : ''}`}
                    onPointerDown={() => setHl(i)}
                    onPointerUp={() => setHl(null)}
                    onPointerLeave={() => setHl(null)}
                    onPointerCancel={() => setHl(null)}
                  >
                    <i style={{ background: COLORS[i % COLORS.length] }} />
                    <span>{c.name}</span>
                    <em>{mask(c.value)}</em>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mb-empty">Aún no hay gastos para mostrar.</div>
          )}
        </section>

        <section className="mb-section">
          <div className="mb-sec"><h2>Mi moto</h2></div>
          {s.moto ? (
            <button className="mb-moto" onClick={() => onNavigate?.('moto')}>
              <div className="mb-moto-im">
                {s.moto.imagenUrl ? <img src={s.moto.imagenUrl} alt={s.moto.nombre} /> : <Bike size={30} strokeWidth={1.3} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3>{s.moto.nombre}</h3>
                <p>
                  {s.moto.kilometrajeActual.toLocaleString('es-CO')} km, aceite el{' '}
                  {d.formatFecha(s.moto.fechaUltimoCambioAceite)}
                </p>
                {gastoMotoMes > 0 && <span className="mb-moto-cost">Gasto del mes: {mask(gastoMotoMes)}</span>}
              </div>
              <ChevronRight size={18} color="#8a948f" />
            </button>
          ) : (
            <div className="mb-empty">No hay información de la moto disponible.</div>
          )}
        </section>
      </div>
    </div>
  )
}
