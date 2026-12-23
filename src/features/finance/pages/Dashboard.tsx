import { useState } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bike,
  Check,
  CheckSquare,
  ChevronRight,
  Circle,
  Flame,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Mov, Store } from '../../../lib'
import { money } from '../../../lib'
import { useDashboardData } from '../hooks/useDashboardData'
import { deleteMovimiento } from '../services/movimientos'
import { Card, COLORS, Empty, IconBtn, tip, Title } from '../../../shared/ui'
const byCat = (ms: Mov[]) => {
  const o: Record<string, number> = {}

  ms
    .filter(m => m.tipo === 'gasto')
    .forEach(m => (o[m.cat] = (o[m.cat] || 0) + m.monto))

  return Object.entries(o)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
}

export function CatChart({
  ms,
  data: sharedData,
}: {
  ms: Mov[]
  data?: { name: string; value: number }[]
}) {
  const data = sharedData ?? byCat(ms)

  if (!data.length) {
    return <Empty t="Aún no hay gastos para graficar." />
  }

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="h-48 w-48 shrink-0">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              innerRadius={50}
              outerRadius={85}
              paddingAngle={2}
              cornerRadius={4}
              stroke="none"
            >
              {data.map((_, i) => (
                <Cell
                  key={i}
                  fill={COLORS[i % COLORS.length]}
                />
              ))}
            </Pie>

            <Tooltip {...tip} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="w-full space-y-2 text-sm">
        {data.map((d, i) => (
          <li
            key={d.name}
            className="
              flex items-center justify-between
              rounded-lg px-2 py-1.5
              transition-colors
              hover:bg-white/[0.025]
            "
          >
            <span className="flex items-center gap-2">
              <i
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  background: COLORS[i % COLORS.length],
                  boxShadow: `0 0 8px ${COLORS[i % COLORS.length]}55`,
                }}
              />

              {d.name}
            </span>

            <span className="text-mute">{money(d.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function MovRow({
  m,
  s,
  actions,
}: {
  m: Mov
  s: Store
  actions?: boolean
}) {
  const w = s.carts.find(c => c.id === m.cartera)

  return (
    <div
      className="
      group
      flex items-center gap-3
      rounded-xl
      border border-transparent
      px-3 py-3
      transition-all duration-200
      hover:border-white/[0.045]
      hover:bg-white/[0.025]
      "
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{m.desc}</p>

        <p className="truncate text-xs text-mute">
          {m.fecha} · {m.cat} · {w?.nombre ?? 'Sin cartera'}
        </p>
      </div>

      <span
        className={`
          rounded-lg
          px-2.5 py-1
          text-sm font-semibold
          ${m.tipo === 'ingreso'
            ? 'bg-brand/[0.07] text-brand'
            : 'bg-neg/[0.07] text-neg'
          }
          `}
      >
        {m.tipo === 'ingreso' ? '+' : '-'}
        {money(m.monto)}
      </span>

      {actions && (
        <div className="flex opacity-70 transition-opacity group-hover:opacity-100">
          <IconBtn onClick={() => s.openMov(m)}>
            <Pencil size={16} />
          </IconBtn>

          <IconBtn
            onClick={() =>
              s.showAlert({
                title: 'Eliminar movimiento',
                message:
                  '¿Estás seguro de que quieres eliminar este movimiento? Esta acción no se puede deshacer.',
                variant: 'danger',
                confirmText: 'Eliminar',
                onConfirm: async () => {
                  try {
                    await deleteMovimiento(m.id)

                    s.setMovs(
                      s.movs.filter(
                        x => x.id !== m.id
                      )
                    )
                  } catch (error) {
                    console.error(
                      'Error eliminando movimiento:',
                      error
                    )

                    s.showAlert({
                      title: 'Error',
                      message:
                        'No se pudo eliminar el movimiento de Supabase.',
                      variant: 'danger',
                      confirmText: 'Entendido',
                    })
                  }
                },
              })
            }
          >
            <Trash2 size={16} />
          </IconBtn>
        </div>
      )}
    </div>
  )
}

export const sorted = (ms: Mov[]) =>
  [...ms].sort((a, b) => b.fecha.localeCompare(a.fecha))

export function Dashboard({ s, onNavigate }: { s: Store; onNavigate?: (page: 'habitos' | 'tareas' | 'moto' | 'movs') => void }) {
  const [hide, setHide] = useState(false)
  const [hovered, setHovered] = useState<number | null>(null)
  const [categoryHover, setCategoryHover] = useState<string | null>(null)
  const { saludo, fechaActual, total, ingresosMes, gastosMes, balanceMes, pendientes, habitosDeHoy, completadosHoy, completadosProgramados, progresoHabitos, rachaActual, formatFecha, movimientosRecientes, categorias, balanceHistory } = useDashboardData(s)
  const mask = (n: number) => hide ? '$ ••••••' : money(n)
  const values = balanceHistory.map(p => p.value)
  const min = Math.min(...values), max = Math.max(...values)
  const points = balanceHistory.map((p, i) => ({ x: i / Math.max(values.length - 1, 1) * 600, y: 130 - (p.value - min) / (max - min || 1) * 110 }))
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const totalMes = ingresosMes + gastosMes
  const pctIngresos = totalMes ? Math.round(ingresosMes / totalMes * 100) : 0
  const colores = ['#70d6a5', '#3fa37a', '#9fe8c4', '#2f7d5c', '#56615b', '#ffd27b', '#7bb6ff']
  const sumaCategorias = categorias.reduce((a, c) => a + c.value, 0)
  const circ = 2 * Math.PI * 56
  let off = 0
  const segmentos = categorias.map((c, i) => { const len = sumaCategorias ? c.value / sumaCategorias * circ : 0; const seg = { ...c, color: colores[i % colores.length], len, off }; off += len; return seg })

  return <div className="dk-dashboard"><div className="dk-wrap">
    <header className="dk-head dk-in" style={{ '--i': 1 } as React.CSSProperties}><div><p>{fechaActual}</p><h1>{saludo}, Joseph</h1></div><button className="dk-cta" onClick={() => s.openMov()}><Plus size={16} />Nuevo movimiento</button></header>
    <section className="dk-grid dk-hero">
      <div className="dk-card dk-balance dk-in" style={{ '--i': 2 } as React.CSSProperties}>
        <div className="dk-top"><div><h2>Balance total</h2><p className="dk-sub">Carteras incluidas en tu balance</p></div><button className="dk-eye" aria-label={hide ? 'Mostrar montos' : 'Ocultar montos'} aria-pressed={hide} onClick={() => setHide(v => !v)}>{hide ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
        <div className={`dk-big${hide ? ' dk-hid' : ''}`}>{mask(total)}</div><span className={`dk-pill${balanceMes < 0 ? ' dk-n' : ''}`}>Balance del mes <b>{mask(balanceMes)}</b></span>
        <div className="dk-chart" onPointerMove={e => { const r = e.currentTarget.getBoundingClientRect(); setHovered(Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * Math.max(points.length - 1, 0))) }} onPointerLeave={() => setHovered(null)}>
          <svg viewBox="0 0 600 140" preserveAspectRatio="none" aria-label="Evolución del balance en los últimos 30 días"><defs><linearGradient id="dk-chart-gradient" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#70d6a5" stopOpacity=".28" /><stop offset="1" stopColor="#70d6a5" stopOpacity="0" /></linearGradient></defs><path className="dk-area" d={`${line} L600 140 L0 140Z`} fill="url(#dk-chart-gradient)" /><path className="dk-line" d={line} pathLength="1" vectorEffect="non-scaling-stroke" />{hovered !== null && points[hovered] && <><line className="dk-guide" x1={points[hovered].x} x2={points[hovered].x} y1="0" y2="140" /><circle className="dk-dot" cx={points[hovered].x} cy={points[hovered].y} r="4" /></>}</svg>
          {hovered !== null && <div className="dk-tt" style={{ left: `${hovered / Math.max(points.length - 1, 1) * 100}%` }}>{formatFecha(balanceHistory[hovered]?.date)}, {mask(balanceHistory[hovered]?.value ?? 0)}</div>}
        </div>
      </div>
      <div className="dk-card dk-flow dk-in" style={{ '--i': 3 } as React.CSSProperties}><div><h2>Este mes</h2><p className="dk-sub">Cómo se reparte tu dinero</p></div><div className="dk-stat"><span className="dk-ic dk-g"><ArrowDownLeft size={19} /></span><div><span>Ingresos</span><b>{mask(ingresosMes)}</b></div></div><div className="dk-stat"><span className="dk-ic dk-r"><ArrowUpRight size={19} /></span><div><span>Gastos</span><b>{mask(gastosMes)}</b></div></div><div><div className="dk-split"><i style={{ width: `${pctIngresos}%` }} /></div><div className="dk-splitl"><span>{pctIngresos}% ingresos</span><span>{100 - pctIngresos}% gastos</span></div></div></div>
    </section>
    <section className="dk-wallets">{s.carts.length ? s.carts.map((c, i) => <div key={c.id} className="dk-card dk-w dk-in" style={{ '--i': 4 + i * .4 } as React.CSSProperties}><div className="dk-r"><span>{c.nombre}</span><i className={`dk-d${c.incluirEnTotal ? '' : ' dk-off'}`} /></div><b>{mask(s.saldo(c.id))}</b><small>{c.incluirEnTotal ? 'Incluida en el balance' : 'Fuera del balance'}</small></div>) : <div className="dk-card">Todavía no tienes carteras.</div>}</section>
    <section className="dk-grid dk-two">
      <div className="dk-card dk-in" style={{ '--i': 5 } as React.CSSProperties}><div className="dk-card-head"><div><h2>Hábitos de hoy</h2><p className="dk-sub">Marca cada uno al completarlo</p></div><span className="dk-ic dk-y"><Flame size={19} /></span></div><div className="dk-ringrow"><div className="dk-ring"><svg viewBox="0 0 104 104"><circle className="dk-bg" cx="52" cy="52" r="46" /><circle className="dk-fg" cx="52" cy="52" r="46" strokeDasharray="289" strokeDashoffset={289 * (1 - progresoHabitos / 100)} /></svg><div>{completadosProgramados}/{habitosDeHoy.length}</div></div><div className="dk-list">{habitosDeHoy.length ? habitosDeHoy.map(h => <button key={h.id} className={`dk-item${completadosHoy.has(h.id) ? ' dk-done' : ''}`} onClick={() => onNavigate?.('habitos')}><span className="dk-chk"><Check size={12} /></span><span className="dk-t">{h.nombre}</span></button>) : <p className="dk-sub">No hay hábitos programados para hoy.</p>}</div></div><p className="dk-streak"><Flame size={14} />Racha más alta: <b>{rachaActual} {rachaActual === 1 ? 'día' : 'días'}</b></p></div>
      <div className="dk-card dk-in" style={{ '--i': 6 } as React.CSSProperties}><div className="dk-card-head"><div><h2>Tareas pendientes</h2><p className="dk-sub">{pendientes.length ? `${pendientes.length} pendientes` : 'Todo al día'}</p></div><span className="dk-ic dk-g"><CheckSquare size={19} /></span></div><div className="dk-list" style={{ marginTop: 14 }}>{pendientes.length ? pendientes.slice(0, 4).map(t => <button key={t.id} className="dk-item" onClick={() => onNavigate?.('tareas')}><span className="dk-chk"><Circle size={12} /></span><span className="dk-t">{t.titulo}</span>{t.prioridad !== 'baja' && <span className={`dk-tag dk-${t.prioridad}`}>{t.prioridad}</span>}</button>) : <p className="dk-sub">No tienes tareas pendientes.</p>}</div></div>
    </section>
    <section className="dk-grid dk-bottom"><div className="dk-card dk-in" style={{ '--i': 7 } as React.CSSProperties}><h2>Movimientos recientes</h2><p className="dk-sub">Tus últimos registros</p><div style={{ marginTop: 8 }}>{movimientosRecientes.length ? movimientosRecientes.map(m => { const c = s.carts.find(x => x.id === m.cartera); const ing = m.tipo === 'ingreso'; return <div key={m.id} className="dk-mv"><span className={`dk-ic ${ing ? 'dk-g' : 'dk-r'}`}>{ing ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}</span><div className="dk-m"><p>{m.desc}</p><span>{formatFecha(m.fecha)}, {m.cat}{c ? `, ${c.nombre}` : ''}</span></div><span className={`dk-amt ${ing ? 'dk-p' : 'dk-n'}`}>{ing ? '+' : '−'}{mask(m.monto)}</span></div> }) : <p className="dk-sub">Sin movimientos todavía. Registra el primero.</p>}</div></div>
      <div className="dk-card dk-in" style={{ '--i': 8 } as React.CSSProperties}><h2>Gastos por categoría</h2><p className="dk-sub">Distribución de tus gastos</p>{segmentos.length ? <div className="dk-donut"><svg viewBox="0 0 150 150" className={categoryHover ? 'dk-f' : ''} onPointerLeave={() => setCategoryHover(null)}><circle cx="75" cy="75" r="56" stroke="var(--dk-raise)" strokeWidth="16" fill="none" />{segmentos.map(x => <circle key={x.name} className={categoryHover === x.name ? 'dk-hl' : ''} onPointerEnter={() => setCategoryHover(x.name)} cx="75" cy="75" r="56" stroke={x.color} strokeWidth="16" fill="none" strokeDasharray={`${Math.max(0, x.len - 3)} ${circ}`} strokeDashoffset={-x.off} />)}</svg><div className="dk-leg">{segmentos.slice(0, 6).map(x => <div key={x.name} onPointerEnter={() => setCategoryHover(x.name)} onPointerLeave={() => setCategoryHover(null)}><i style={{ background: x.color }} />{x.name}<em>{Math.round(x.value / sumaCategorias * 100)}%</em></div>)}</div></div> : <p className="dk-sub">Aún no hay gastos para mostrar.</p>}</div></section>
    <section className="dk-card dk-in" style={{ '--i': 9 } as React.CSSProperties}><div className="dk-moto"><div className="dk-mimg">{s.moto?.imagenUrl ? <img src={s.moto.imagenUrl} alt={s.moto.nombre} /> : <Bike size={42} />}</div><div className="dk-info"><h3>{s.moto?.nombre ?? 'Mi moto'}</h3><p className="dk-sub">{s.moto ? `${s.moto.marca}, ${s.moto.anio}` : 'Datos de tu motocicleta'}</p>{s.moto ? <div className="dk-facts"><span><b>{s.moto.kilometrajeActual.toLocaleString('es-CO')} km</b> recorridos</span><span>Último cambio de aceite <b>{formatFecha(s.moto.fechaUltimoCambioAceite)}</b></span></div> : <div className="dk-facts">Aún no hay información registrada.</div>}</div><button className="dk-ghost" onClick={() => onNavigate?.('moto')}>Ver moto <ChevronRight size={15} /></button></div></section>
  </div></div>
}


