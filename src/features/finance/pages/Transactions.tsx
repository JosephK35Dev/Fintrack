import { useEffect, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Inbox,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import type { Cartera, Mov, Store, Transferencia, Tipo } from '../../../lib'
import { daysAgo, money, sum, uid } from '../../../lib'
import { sorted } from './Dashboard'
import { deleteMovimiento } from '../services/movimientos'
import { btn, Card, Empty, Field, inp, Modal, Title } from '../../../shared/ui'
import { MobileFinanceHeader } from './MobileFinanceHeader'
const etiquetaDia = (fecha: string) => {
  const f = fecha.slice(0, 10)
  if (f === daysAgo(0)) return 'Hoy'
  if (f === daysAgo(1)) return 'Ayer'
  const [y, m, d] = f.split('-').map(Number)
  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
    year: y !== new Date().getFullYear() ? 'numeric' : undefined,
  }).format(new Date(y, m - 1, d))
}

// ───────────────────────────────── MovModal ─────────────────────────────────

export function MovModal({
  s,
  mov,
  onSave,
  onClose,
}: {
  s: Store
  mov?: Mov
  onSave: (m: Mov) => void
  onClose: () => void
}) {
  const [f, setF] = useState<Mov>(
    mov ?? {
      id: uid(),
      desc: '',
      tipo: 'gasto',
      monto: 0,
      fecha: daysAgo(0),
      cat: s.cats[0] ?? '',
      cartera: undefined,
      gmfAplicado: false,
      gmfMonto: 0,
    }
  )

  const up = (p: Partial<Mov>) => setF(current => {
    const next = { ...current, ...p }
    if ('cartera' in p) {
      const cartera = s.carts.find(c => c.id === next.cartera)
      next.gmfAplicado = next.tipo === 'gasto' && Boolean(cartera?.aplicaGmf)
    }
    if ('tipo' in p) {
      const cartera = s.carts.find(c => c.id === next.cartera)
      next.gmfAplicado = next.tipo === 'gasto' && Boolean(cartera?.aplicaGmf)
    }
    return next
  })

  const ok = f.desc.trim() && f.monto > 0 && f.fecha
  const carteraSeleccionada = s.carts.find(c => c.id === f.cartera)
  const gmfMonto = f.tipo === 'gasto' && f.gmfAplicado ? Math.round(f.monto * 4 / 1000) : 0

  return (
    <Modal
      title={mov && s.movs.some(x => x.id === mov.id) ? 'Editar movimiento' : 'Nuevo movimiento'}
      onClose={onClose}
      position="bottom"
    >
      <div className="space-y-4">
        <div
          className={`ui-seg ${f.tipo === 'ingreso' ? 'ui-seg-in' : ''}`}
          role="group"
          aria-label="Tipo de movimiento"
        >
          <i />
          {(['gasto', 'ingreso'] as Tipo[]).map(t => (
            <button
              key={t}
              type="button"
              className={f.tipo === t ? 'ui-on' : ''}
              aria-pressed={f.tipo === t}
              onClick={() => up({ tipo: t })}
            >
              {t === 'gasto' ? 'Gasto' : 'Ingreso'}
            </button>
          ))}
        </div>

        <label className="ui-amount-wrap">
          <span className="ui-cur">$</span>
          <input
            className="ui-amount"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="0"
            aria-label="Monto"
            style={{ width: `${Math.max(2, String(f.monto || '').length)}ch` }}
            value={f.monto || ''}
            onChange={e => up({ monto: Number(e.target.value) })}
          />
        </label>

        <Field label="Descripción">
          <input
            className={inp}
            value={f.desc}
            onChange={e => up({ desc: e.target.value })}
          />
        </Field>

        <div className="ui-form-2col ui-movement-date-wallet">
          <Field label="Fecha">
            <input
              className={inp}
              type="date"
              value={f.fecha}
              onChange={e => up({ fecha: e.target.value })}
            />
          </Field>

          <Field label="Cartera (opcional)">
            <select
              className={inp}
              value={f.cartera ?? ''}
              onChange={e => up({ cartera: e.target.value || undefined })}
            >
              <option value="">Sin cartera</option>
              {s.carts.map(c => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {f.tipo === 'gasto' && carteraSeleccionada && (
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3">
            <label className="flex items-start gap-2 text-sm text-mute">
              <input
                type="checkbox"
                className="mt-0.5 accent-[#70d6a5]"
                checked={Boolean(f.gmfAplicado)}
                onChange={e => up({ gmfAplicado: e.target.checked })}
              />
              <span>Aplicar 4×1000 a este egreso{carteraSeleccionada.aplicaGmf ? ' (activo por defecto)' : ''}</span>
            </label>
            {f.gmfAplicado && f.monto > 0 && (
              <div className="mt-2 space-y-1 border-t border-white/[0.07] pt-2 text-xs text-mute">
                <div className="flex justify-between"><span>4×1000 estimado</span><span>{money(gmfMonto)}</span></div>
                <div className="flex justify-between font-medium text-ink"><span>Total descontado de la cartera</span><span>{money(f.monto + gmfMonto)}</span></div>
              </div>
            )}
          </div>
        )}

        <Field label="Categoría">
          <select
            className={inp}
            value={f.cat}
            onChange={e => up({ cat: e.target.value })}
          >
            {!s.cats.includes(f.cat) && f.cat && <option>{f.cat}</option>}
            {s.cats.map(c => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>

        <button
          disabled={!ok}
          className={`${btn} w-full justify-center`}
          onClick={() => onSave({ ...f, desc: f.desc.trim(), gmfMonto })}
        >
          Guardar
        </button>
      </div>
    </Modal>
  )
}

// ──────────────────────────────── Movimientos ────────────────────────────────

export type MovimientosInitialFilter = {
  startDate: string
  endDate: string
  categories: string[]
  excludeCategories: boolean
  requestId: number
}

const normalizeMovementCategory = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-CO')

export function Movimientos({
  s,
  initialFilter,
  onInitialFilterApplied,
}: {
  s: Store
  initialFilter?: MovimientosInitialFilter | null
  onInitialFilterApplied?: (requestId: number) => void
}) {
  const [q, setQ] = useState('')
  const [tipo, setTipo] = useState('')
  const [cat, setCat] = useState(initialFilter && !initialFilter.excludeCategories && initialFilter.categories.length === 1 ? initialFilter.categories[0] : '')
  const [categoryGroup, setCategoryGroup] = useState(initialFilter && (initialFilter.excludeCategories || initialFilter.categories.length > 1) ? { categories: initialFilter.categories, exclude: initialFilter.excludeCategories } : null)
  const [cart, setCart] = useState('')
  const [modoFecha, setModoFecha] = useState<'ninguno' | 'dia' | 'rango'>(initialFilter ? 'rango' : 'ninguno')
  const [fechaDesde, setFechaDesde] = useState(initialFilter?.startDate ?? '')
  const [fechaHasta, setFechaHasta] = useState(initialFilter?.endDate ?? '')
  const [abierto, setAbierto] = useState<string | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [hideAmounts, setHideAmounts] = useState(false)
  const [mes, setMes] = useState('')
  const mask = (value: number) => hideAmounts ? '$ ••••••' : money(value)
  const months = Array.from(new Set([...s.movs.map(movement => movement.fecha.slice(0, 7)), ...(mes ? [mes] : [])])).filter(value => /^\d{4}-\d{2}$/.test(value)).sort((a, b) => b.localeCompare(a))

  useEffect(() => {
    if (!initialFilter) return
    setQ('')
    setTipo('')
    setCat(!initialFilter.excludeCategories && initialFilter.categories.length === 1 ? initialFilter.categories[0] : '')
    setCategoryGroup(initialFilter.excludeCategories || initialFilter.categories.length > 1
      ? { categories: initialFilter.categories, exclude: initialFilter.excludeCategories }
      : null)
    setCart('')
    setModoFecha('rango')
    setFechaDesde(initialFilter.startDate)
    setFechaHasta(initialFilter.endDate)
    setMes('')
    setShowFilters(true)
    onInitialFilterApplied?.(initialFilter.requestId)
  }, [initialFilter, onInitialFilterApplied])

  const list = sorted(s.movs).filter(
    m =>
      m.desc.toLowerCase().includes(q.toLowerCase()) &&
      (!mes || m.fecha.slice(0, 7) === mes) &&
      (!tipo || m.tipo === tipo) &&
      (!cat || m.cat === cat) &&
      (!categoryGroup || (categoryGroup.exclude
        ? normalizeMovementCategory(m.cat) === 'otros' || !categoryGroup.categories.some(name => normalizeMovementCategory(name) === normalizeMovementCategory(m.cat))
        : categoryGroup.categories.includes(m.cat))) &&
      (!cart ||
        (cart === 'none'
          ? !m.cartera
          : m.cartera === cart)) &&
      (modoFecha === 'ninguno' ||
        (modoFecha === 'dia'
          ? !!fechaDesde && m.fecha.slice(0, 10) === fechaDesde
          : (!fechaDesde || m.fecha.slice(0, 10) >= fechaDesde) &&
          (!fechaHasta || m.fecha.slice(0, 10) <= fechaHasta) &&
          (!!fechaDesde || !!fechaHasta)))
  )

  const ingresosFiltrados = sum(list, 'ingreso')
  const gastosFiltrados = sum(list, 'gasto')
  const balanceFiltrado = ingresosFiltrados - gastosFiltrados
  const filtrado = list.length !== s.movs.length || !!mes || !!tipo || !!cat || !!categoryGroup || !!cart || modoFecha !== 'ninguno' || !!q

  const cambiarModoFecha = (nuevoModo: typeof modoFecha) => {
    setModoFecha(nuevoModo)
    if (nuevoModo === 'ninguno') {
      setFechaDesde('')
      setFechaHasta('')
    }
  }

  const eliminar = (m: Mov) =>
    s.showAlert({
      title: 'Eliminar movimiento',
      message:
        '¿Estás seguro de que quieres eliminar este movimiento? Esta acción no se puede deshacer.',
      variant: 'danger',
      confirmText: 'Eliminar',
      onConfirm: async () => {
        try {
          await deleteMovimiento(m.id)
          s.setMovs(s.movs.filter(x => x.id !== m.id))
        } catch (error) {
          console.error('Error eliminando movimiento:', error)
          s.showAlert({
            title: 'Error',
            message: 'No se pudo eliminar el movimiento de Supabase.',
            variant: 'danger',
            confirmText: 'Entendido',
          })
        }
      },
    })

  // list ya viene ordenada por fecha descendente: los días quedan contiguos.
  const grupos: { fecha: string; items: Mov[] }[] = []
  list.forEach(m => {
    const f = m.fecha.slice(0, 10)
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && ultimo.fecha === f) ultimo.items.push(m)
    else grupos.push({ fecha: f, items: [m] })
  })

  return (
    <div className="ui-screen app-view app-view--movimientos finance-ref-view finance-ref-transactions">
      <MobileFinanceHeader page="movs" title="Movimientos" hidden={hideAmounts} onToggleHidden={() => setHideAmounts(value => !value)} onAction={() => setShowFilters(value => !value)} />
      <header className="ui-head finance-desktop-heading">
        <div>
          <h1 className="ui-title">Movimientos</h1>
          <p className="ui-sub">
            {list.length} {list.length === 1 ? 'movimiento' : 'movimientos'}
          </p>
        </div>
        <button className="ui-cta" onClick={() => s.openMov()}>
          <Plus size={17} /> Nuevo
        </button>
      </header>

      <div className="ui-sum" aria-live="polite">
        <div className="ui-card">
          <small>Ingresos{filtrado ? ' filtrados' : ''}</small>
          <b style={{ color: 'var(--ui-brand)' }}>{mask(ingresosFiltrados)}</b>
        </div>
        <div className="ui-card">
          <small>Egresos{filtrado ? ' filtrados' : ''}</small>
          <b style={{ color: 'var(--ui-neg)' }}>{mask(gastosFiltrados)}</b>
        </div>
        <div className="ui-card">
          <small>Balance{filtrado ? ' filtrado' : ''}</small>
          <b style={{ color: balanceFiltrado >= 0 ? 'var(--ui-brand)' : 'var(--ui-neg)' }}>
            {mask(balanceFiltrado)}
          </b>
        </div>
      </div>

      <div className={`ui-tools ${showFilters ? 'filters-expanded' : ''}`}>
        <div className="finance-search-row">
          <label className="ui-srch">
            <Search size={18} />
            <input
              className="ui-in"
              placeholder="Buscar movimiento"
              aria-label="Buscar movimiento"
              value={q}
              onChange={e => setQ(e.target.value)}
            />
          </label>
          <label className={`finance-month ${mes || (modoFecha === 'rango' && fechaDesde && fechaHasta) ? 'has-value' : ''}`} title="Filtrar por mes o rango de fechas">
            <CalendarDays size={15} />
            <span>{mes ? new Intl.DateTimeFormat('es-CO', { month: 'short', year: 'numeric' }).format(new Date(`${mes}-15T12:00:00`)) : modoFecha === 'rango' && fechaDesde && fechaHasta ? 'Rango' : 'Todo'}</span>
            <select aria-label="Seleccionar mes" value={mes} onChange={event => setMes(event.target.value)}>
              <option value="">Todo el historial</option>
              {months.map(value => <option key={value} value={value}>{new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' }).format(new Date(`${value}-15T12:00:00`))}</option>)}
            </select>
          </label>
        </div>

        <div className="ui-chips" role="group" aria-label="Filtrar por tipo">
          {([['', 'Todos'], ['ingreso', 'Ingresos'], ['gasto', 'Gastos']] as const).map(([v, l]) => (
            <button
              key={v}
              type="button"
              className={`ui-chip ${tipo === v ? 'ui-on' : ''}`}
              onClick={() => setTipo(v)}
            >
              {l}
            </button>
          ))}
        </div>

        <div className="ui-chips" role="group" aria-label="Filtrar por categoría">
          <button
            type="button"
            className={`ui-chip ${cat === '' && !categoryGroup ? 'ui-on' : ''}`}
            onClick={() => { setCat(''); setCategoryGroup(null) }}
          >
            Todas las categorías
          </button>
          {categoryGroup && <button type="button" className="ui-chip ui-on" onClick={() => { setCat(''); setCategoryGroup(null) }}>{categoryGroup.exclude ? 'Otros + categorías sin límite' : 'Varias categorías'}</button>}
          {s.cats.map(c => (
            <button
              key={c}
              type="button"
              className={`ui-chip ${cat === c ? 'ui-on' : ''}`}
              onClick={() => { setCat(c); setCategoryGroup(null) }}
            >
              {c}
            </button>
          ))}
        </div>

        <select
          className="ui-in ui-select"
          aria-label="Filtrar por cartera"
          value={cart}
          onChange={e => setCart(e.target.value)}
        >
          <option value="">Todas las carteras</option>
          <option value="none">Sin cartera</option>
          {s.carts.map(c => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>

        <div className="ui-chips" role="group" aria-label="Filtrar por fecha">
          {([['ninguno', 'Todas las fechas'], ['dia', 'Un día'], ['rango', 'Rango de fechas']] as const).map(([v, l]) => (
            <button
              key={v}
              type="button"
              className={`ui-chip ${modoFecha === v ? 'ui-on' : ''}`}
              onClick={() => cambiarModoFecha(v)}
            >
              {l}
            </button>
          ))}
        </div>

        {modoFecha === 'dia' && (
          <input
            className="ui-in"
            type="date"
            aria-label="Día de los movimientos"
            value={fechaDesde}
            onChange={e => setFechaDesde(e.target.value)}
          />
        )}

        {modoFecha === 'rango' && (
          <div className="ui-dates">
            <label>
              <span>Desde</span>
              <input
                className="ui-in"
                type="date"
                aria-label="Fecha inicial del rango"
                value={fechaDesde}
                onChange={e => setFechaDesde(e.target.value)}
              />
            </label>
            <label>
              <span>Hasta</span>
              <input
                className="ui-in"
                type="date"
                aria-label="Fecha final del rango"
                value={fechaHasta}
                onChange={e => setFechaHasta(e.target.value)}
              />
            </label>
          </div>
        )}
      </div>

      {list.length ? (
        grupos.map(g => {
          const neto = g.items.reduce(
            (a, m) => a + (m.tipo === 'ingreso' ? m.monto : -(m.monto + (m.gmfMonto ?? 0))),
            0
          )
          return (
            <section key={g.fecha}>
              <div className="ui-dayh">
                <span>{etiquetaDia(g.fecha)}</span>
                <span>{mask(neto)}</span>
              </div>

              {g.items.map(m => {
                const ing = m.tipo === 'ingreso'
                const cartera = s.carts.find(c => c.id === m.cartera)
                const open = abierto === m.id
                return (
                  <div key={m.id} className="ui-row">
                    <button
                      type="button"
                      className="ui-rowbtn"
                      aria-expanded={open}
                      onClick={() => setAbierto(open ? null : m.id)}
                    >
                      <span className={`ui-ic ${ing ? 'ui-g' : 'ui-r'}`}>
                        {ing ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                      </span>
                      <span className="ui-m">
                        <span className="ui-t">{m.desc}</span>
                        <small>
                          <span className="ui-tag">{m.cat}</span>
                          {cartera?.nombre ?? 'Sin cartera'}
                          {m.gmfAplicado && (m.gmfMonto ?? 0) > 0 && <span className="ml-2 text-mute">Incluye 4×1000: {mask(m.gmfMonto ?? 0)}</span>}
                        </small>
                      </span>
                      <span className={`ui-amt ${ing ? 'ui-p' : 'ui-n'}`}>
                        {ing ? '+' : '−'}
                        {mask(m.monto + (ing ? 0 : (m.gmfMonto ?? 0)))}
                      </span>
                    </button>

                    {open && (
                      <div className="ui-acts">
                        <button
                          type="button"
                          className="ui-ib"
                          aria-label="Editar movimiento"
                          title="Editar"
                          onClick={() => s.openMov(m)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="ui-ib ui-d"
                          aria-label="Eliminar movimiento"
                          title="Eliminar"
                          onClick={() => eliminar(m)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </section>
          )
        })
      ) : (
        <div className="ui-card">
          <div className="ui-empty">
            <span className="ui-ic ui-y">
              <Inbox size={20} />
            </span>
            No hay movimientos con esos filtros.
          </div>
        </div>
      )}
    </div>
  )
}
export function TransferModal({
  s,
  onSave,
  onClose,
}: {
  s: Store
  onSave: (t: Transferencia) => void
  onClose: () => void
}) {
  const [f, setF] = useState<Transferencia>({
    id: uid(),
    desde: s.carts[0]?.id ?? '',
    hacia: s.carts[1]?.id ?? s.carts[0]?.id ?? '',
    monto: 0,
    fecha: daysAgo(0),
  })

  const up = (p: Partial<Transferencia>) =>
    setF({ ...f, ...p })

  const ok =
    f.desde &&
    f.hacia &&
    f.desde !== f.hacia &&
    f.monto > 0 &&
    f.fecha

  return (
    <Modal
      title="Nueva transferencia"
      onClose={onClose}
      position="bottom"
    >
      <div className="space-y-3">

        <Field label="Desde">
          <select
            className={inp}
            value={f.desde}
            onChange={e =>
              up({ desde: e.target.value })
            }
          >
            {s.carts.map(c => (
              <option
                key={c.id}
                value={c.id}
              >
                {c.nombre}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Hacia">
          <select
            className={inp}
            value={f.hacia}
            onChange={e =>
              up({ hacia: e.target.value })
            }
          >
            {s.carts.map(c => (
              <option
                key={c.id}
                value={c.id}
              >
                {c.nombre}
              </option>
            ))}
          </select>
        </Field>

        {f.desde === f.hacia && (
          <p className="text-xs text-neg">
            La cartera de origen y destino deben ser diferentes.
          </p>
        )}

        <div className="ui-form-2col">
          <Field label="Monto">
            <input
              className={inp}
              type="number"
              min={0}
              value={f.monto || ''}
              onChange={e =>
                up({
                  monto: Number(e.target.value),
                })
              }
            />
          </Field>

          <Field label="Fecha">
            <input
              className={inp}
              type="date"
              value={f.fecha}
              onChange={e =>
                up({
                  fecha: e.target.value,
                })
              }
            />
          </Field>
        </div>

        <div className="
          rounded-xl
          border border-white/[0.05]
          bg-white/[0.02]
          p-3
        ">
          <p className="text-xs text-mute">
            Esta operación moverá dinero entre
            carteras sin registrarlo como ingreso
            ni gasto.
          </p>
        </div>

        <button
          disabled={!ok}
          className={`
            ${btn}
            w-full
            justify-center
            disabled:cursor-not-allowed
            disabled:opacity-40
            disabled:shadow-none
          `}
          onClick={() =>
            onSave({
              ...f,
              id: uid(),
            })
          }
        >
          Transferir
        </button>
      </div>
    </Modal>
  )
}

// ───────────────────────────────── Carteras ─────────────────────────────────

