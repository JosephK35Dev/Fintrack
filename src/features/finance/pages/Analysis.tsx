import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Inbox, Target } from 'lucide-react'
import { Store, daysAgo, money, sum, totalMovimiento } from '../../../lib'
import { tip } from '../../../shared/ui'
import { CatChart } from './Dashboard'
import { PERIODS } from './Goals'

export function Analisis({ s }: { s: Store }) {
  const [p, setP] = useState('mes')
  const now = daysAgo(0)
  const from = p === 'mes' ? now.slice(0, 7) + '-01' : p === '30' ? daysAgo(30) : p === 'anio' ? now.slice(0, 4) + '-01-01' : '0000'
  const ms = s.movs.filter(m => m.fecha >= from && m.fecha <= now)
  const grp = p === 'anio' || p === 'todo' ? 7 : 10
  const ev: Record<string, { k: string; Ingresos: number; Gastos: number }> = {}

  ms.forEach(m => {
    const k = m.fecha.slice(0, grp)
    ev[k] ??= { k, Ingresos: 0, Gastos: 0 }
    ev[k][m.tipo === 'ingreso' ? 'Ingresos' : 'Gastos'] += totalMovimiento(m)
  })

  const data = Object.values(ev).sort((a, b) => a.k.localeCompare(b.k))
  const i = sum(ms, 'ingreso')
  const g = sum(ms, 'gasto')
  const stats = [
    ['Ingresos', money(i), 'text-brand'],
    ['Gastos', money(g), 'text-neg'],
    ['Balance', money(i - g), i - g >= 0 ? 'text-brand' : 'text-neg'],
    ['Movimientos', String(ms.length), 'text-ink'],
  ]

  return (
    <div className="ui-screen app-view app-view--analisis">
      <header className="ui-head"><div><h1 className="ui-title">Análisis</h1><p className="ui-sub">{PERIODS.find(([v]) => v === p)?.[1]}</p></div></header>
      <div className="ui-chips ui-per" role="group" aria-label="Período">
        {PERIODS.map(([v, l]) => <button key={v} type="button" className={`ui-chip ${p === v ? 'ui-on' : ''}`} onClick={() => setP(v)}>{l}</button>)}
      </div>
      <div className="ui-stats" aria-live="polite">
        {stats.map(([l, v, c], index) => <div key={l} className={`ui-card ${index === 2 ? 'ui-main' : ''}`}><small>{l}</small><b className={c}>{v}</b></div>)}
      </div>
      <div className="ui-card ui-panel">
        <div className="ui-ph"><div><h3>Gastos por categoría</h3><p className="ui-sub">Distribución en el período seleccionado</p></div><span className="ui-ic ui-r"><Target size={18} /></span></div>
        <CatChart ms={ms} />
      </div>
      <div className="ui-card ui-panel">
        <div className="ui-ph"><div><h3>Ingresos y gastos</h3><p className="ui-sub">Comparación a lo largo del período</p></div><div className="ui-key"><span><i style={{ background: 'var(--ui-brand)' }} />Ingresos</span><span><i style={{ background: 'var(--ui-neg)' }} />Gastos</span></div></div>
        {data.length ? <div className="h-64"><ResponsiveContainer><BarChart data={data}>
          <CartesianGrid stroke="#ffffff0d" strokeDasharray="3 6" vertical={false} />
          <XAxis dataKey="k" stroke="#8b9691" fontSize={12} tickLine={false} axisLine={false} tickMargin={8} />
          <YAxis stroke="#8b9691" fontSize={12} tickLine={false} axisLine={false} tickFormatter={v => `${v / 1000}k`} />
          <Tooltip {...tip} cursor={{ fill: '#ffffff08' }} />
          <Bar dataKey="Ingresos" fill="#70d6a5" radius={[6, 6, 0, 0]} maxBarSize={28} />
          <Bar dataKey="Gastos" fill="#ff7b7b" radius={[6, 6, 0, 0]} maxBarSize={28} />
        </BarChart></ResponsiveContainer></div> : <div className="ui-empty"><span className="ui-ic ui-y"><Inbox size={20} /></span>No hay movimientos en este período.</div>}
      </div>
    </div>
  )
}
