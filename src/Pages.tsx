import { ReactNode, useEffect, useRef, useState } from 'react'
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
import {
  AlertTriangle,
  Inbox,
  ArrowLeftRight,
  Check,
  Eye,
  EyeOff,
  CheckCircle2,
  Circle,
  Info,
  Pencil,
  Plus,
  Search,
  Target,
  Trash2,
  X,
  CheckSquare,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Flame,
  Bike,
  CalendarDays,
} from 'lucide-react'
import {
  AlertOptions,
  Cartera,
  Meta,
  Mov,
  Store,
  Tarea,
  Habito,
  Tipo,
  Transferencia,
  daysAgo,
  money,
  sum,
  uid,
} from './lib'
import {
  createCartera,
  updateCartera,
  deleteCartera,
} from './features/finance/services/carteras'
import {
  createCategoria,
  updateCategoria,
  deleteCategoria,
} from './features/finance/services/categorias'
import {
  createMovimiento,
  updateMovimiento,
  deleteMovimiento,
} from './features/finance/services/movimientos'
import {
  getTransferencias,
  createTransferencia,
  deleteTransferencia,
} from './features/finance/services/transferencias'

import {
  getMetas,
  createMeta,
  updateMeta,
  deleteMeta,
} from './features/finance/services/metas'
import {
  getTareas,
  createTarea,
  updateTarea,
  deleteTarea,
} from './services/tareas'
import {
  createHabito,
  updateHabito,
  deleteHabito,
  marcarHabito,
  desmarcarHabito,
} from './services/habitos'
import './styles/dashboard-desktop.css'
import './styles/dashboard-mobile.css'
import './styles/screens.css'
import { DashboardMobile } from './dashboard/DashboardMobile'
export { DashboardMobile }

import { AlertModal, btn, btnGhost, Card, COLORS, Empty, Field, IconBtn, inp, Modal, tip, Title } from './shared/ui'
export { AlertModal }

export { Dashboard } from './features/finance/pages/Dashboard'
import { CatChart, sorted } from './features/finance/pages/Dashboard'

export { MovModal, Movimientos, TransferModal } from './features/finance/pages/Transactions'
import { TransferModal } from './features/finance/pages/Transactions'

export { Carteras } from './features/finance/pages/Wallets'

export { Metas } from './features/finance/pages/Goals'
import { PERIODS } from './features/finance/pages/Goals'

export { Analisis } from './features/finance/pages/Analysis'

export function Config({ s }: { s: Store }) {
  const [n, setN] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editName, setEditName] = useState('')

  const add = async () => {
    const v = n.trim()

    if (!v) return

    if (s.cats.includes(v)) {
      s.showAlert({
        title: 'Categoría existente',
        message:
          'Ya existe una categoría con ese nombre.',
        variant: 'warning',
        confirmText: 'Entendido',
      })

      return
    }

    try {
      const nueva = await createCategoria(v)

      s.setCats([
        ...s.cats,
        nueva,
      ])

      setN('')
    } catch (error) {
      console.error(
        'Error creando categoría:',
        error
      )

      s.showAlert({
        title: 'Error',
        message:
          'No se pudo crear la categoría en Supabase.',
        variant: 'danger',
        confirmText: 'Entendido',
      })
    }
  }

  const startEdit = (c: string) => {
    setEditing(c)
    setEditName(c)
  }

  const cancelEdit = () => {
    setEditing(null)
    setEditName('')
  }

  const saveEdit = async () => {
    if (!editing) return

    const v = editName.trim()

    if (!v || v === editing) {
      cancelEdit()
      return
    }

    if (s.cats.includes(v)) {
      s.showAlert({
        title: 'Categoría existente',
        message:
          'Ya existe una categoría con ese nombre. Elige un nombre diferente.',
        variant: 'warning',
        confirmText: 'Entendido',
      })

      return
    }

    try {
      const actualizada =
        await updateCategoria(
          editing,
          v
        )

      // Actualizar categoría
      s.setCats(
        s.cats.map(x =>
          x === editing
            ? actualizada
            : x
        )
      )

      // Actualizar movimientos que usan esa categoría
      s.setMovs(
        s.movs.map(m =>
          m.cat === editing
            ? {
              ...m,
              cat: actualizada,
            }
            : m
        )
      )

      cancelEdit()
    } catch (error) {
      console.error(
        'Error actualizando categoría:',
        error
      )

      s.showAlert({
        title: 'Error',
        message:
          'No se pudo actualizar la categoría en Supabase.',
        variant: 'danger',
        confirmText: 'Entendido',
      })
    }
  }

  const reset = () => {
    s.showAlert({
      title: 'Función no disponible',
      message:
        'El restablecimiento de datos todavía debe adaptarse a Supabase. Tus datos actuales no serán modificados.',
      variant: 'warning',
      confirmText: 'Entendido',
    })
  }

  return (
    <div className="app-view app-view--config space-y-6">
      <Title>Configuración</Title>

      <Card>
        <h3 className="mb-3 font-semibold">
          Categorías
        </h3>

        <div className="mb-4 flex gap-2">
          <input
            className={inp}
            placeholder="Nueva categoría"
            value={n}
            onChange={e =>
              setN(e.target.value)
            }
            onKeyDown={e =>
              e.key === 'Enter' && add()
            }
          />

          <button
            className={btn}
            onClick={add}
          >
            <Plus size={16} />
          </button>
        </div>

        <ul>
          {s.cats.map(c => (
            <li
              key={c}
              className="
                group
                flex items-center justify-between
                rounded-xl px-2 py-2
                transition-colors
                hover:bg-white/[0.025]
              "
            >
              {editing === c ? (
                <div className="flex flex-1 items-center gap-2">
                  <input
                    autoFocus
                    className={inp}
                    value={editName}
                    onChange={e =>
                      setEditName(e.target.value)
                    }
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        saveEdit()
                      }

                      if (e.key === 'Escape') {
                        cancelEdit()
                      }
                    }}
                  />

                  <IconBtn onClick={saveEdit}>
                    <Check size={15} />
                  </IconBtn>

                  <IconBtn onClick={cancelEdit}>
                    <X size={15} />
                  </IconBtn>
                </div>
              ) : (
                <>
                  <span className="text-sm">
                    {c}

                    <span className="ml-2 text-xs text-mute">
                      {s.movs.filter(
                        m => m.cat === c
                      ).length}{' '}
                      mov.
                    </span>
                  </span>

                  <div className="flex opacity-70 transition-opacity group-hover:opacity-100">
                    <IconBtn
                      onClick={() =>
                        startEdit(c)
                      }
                    >
                      <Pencil size={15} />
                    </IconBtn>

                    <IconBtn
                      onClick={() =>
                        s.showAlert({
                          title: 'Eliminar categoría',
                          message:
                            `¿Eliminar la categoría "${c}"? Los movimientos existentes conservarán sus registros, pero ya no aparecerá como categoría disponible.`,
                          variant: 'danger',
                          confirmText: 'Eliminar',
                          onConfirm: async () => {
                            try {
                              await deleteCategoria(c)

                              s.setCats(
                                s.cats.filter(
                                  x => x !== c
                                )
                              )
                            } catch (error) {
                              console.error(
                                'Error eliminando categoría:',
                                error
                              )

                              s.showAlert({
                                title: 'Error',
                                message:
                                  'No se pudo eliminar la categoría de Supabase.',
                                variant: 'danger',
                                confirmText: 'Entendido',
                              })
                            }
                          },
                        })
                      }
                    >
                      <Trash2 size={15} />
                    </IconBtn>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h3 className="mb-2 font-semibold">
          Información
        </h3>

        <p className="text-sm leading-relaxed text-mute">
          Finanzas guarda tus datos en Supabase.
          Moneda: COP. Los saldos de las carteras se
          calculan a partir de su saldo inicial y sus
          movimientos.
        </p>

        <button
          className="
            mt-4 rounded-xl
            border border-neg/30
            px-4 py-2
            text-sm text-neg
            transition-all duration-200
            hover:border-neg/50
            hover:bg-neg/[0.06]
          "
          onClick={reset}
        >
          Restablecer datos de ejemplo
        </button>
      </Card>
    </div>
  )


}


export function Tareas({ s }: { s: Store }) {
  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [fecha, setFecha] = useState('')
  const [prioridad, setPrioridad] =
    useState<Tarea['prioridad']>('media')

  const [showForm, setShowForm] = useState(false)

  const pendientes = s.tareas.filter(
    tarea => !tarea.completada
  )

  const completadas = s.tareas.filter(
    tarea => tarea.completada
  )

  const guardar = async () => {
    if (!titulo.trim()) {
      s.showAlert({
        title: 'Falta el título',
        message: 'Escribe un título para la tarea.',
        variant: 'warning',
        confirmText: 'Entendido',
      })
      return
    }

    try {
      const nueva = await createTarea({
        titulo,
        descripcion,
        fecha: fecha || undefined,
        completada: false,
        prioridad,
      })

      s.setTareas([
        nueva,
        ...s.tareas,
      ])

      setTitulo('')
      setDescripcion('')
      setFecha('')
      setPrioridad('media')
      setShowForm(false)
    } catch (error) {
      console.error('ERROR GUARDANDO TAREA:', error)

      s.showAlert({
        title: 'Error',
        message:
          error instanceof Error
            ? error.message
            : 'No se pudo guardar la tarea en Supabase.',
        variant: 'danger',
        confirmText: 'Entendido',
      })
    }
  }

  const cambiarEstado = async (tarea: Tarea) => {
    try {
      const actualizada = await updateTarea({
        ...tarea,
        completada: !tarea.completada,
      })

      s.setTareas(
        s.tareas.map(t =>
          t.id === actualizada.id
            ? actualizada
            : t
        )
      )
    } catch (error) {
      console.error('ERROR ACTUALIZANDO TAREA:', error)

      s.showAlert({
        title: 'Error',
        message:
          error instanceof Error
            ? error.message
            : 'No se pudo actualizar la tarea.',
        variant: 'danger',
        confirmText: 'Entendido',
      })
    }
  }

  const eliminar = (tarea: Tarea) => {
    s.showAlert({
      title: 'Eliminar tarea',
      message: `¿Seguro que quieres eliminar "${tarea.titulo}"?`,
      variant: 'warning',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      onConfirm: async () => {
        try {
          await deleteTarea(tarea.id)

          s.setTareas(
            s.tareas.filter(t =>
              t.id !== tarea.id
            )
          )
        } catch (error) {
          console.error(
            'ERROR ELIMINANDO TAREA:',
            error
          )

          s.showAlert({
            title: 'Error',
            message:
              error instanceof Error
                ? error.message
                : 'No se pudo eliminar la tarea.',
            variant: 'danger',
            confirmText: 'Entendido',
          })
        }
      },
    })
  }

  // Solo presentación: clases de las etiquetas de prioridad
  const prioridadStyle = {
    baja: 'ui-pr-baja',
    media: 'ui-pr-media',
    alta: 'ui-pr-alta',
  }

  const prioridadLabel = {
    baja: 'Baja',
    media: 'Media',
    alta: 'Alta',
  }

  const formatearFecha = (fecha: string) => {
    const [year, month, day] =
      fecha.split('-')

    if (!year || !month || !day) {
      return fecha
    }

    return `${day}/${month}/${year}`
  }

  const fila = (tarea: Tarea) => {
    const hecha = tarea.completada

    return (
      <div key={tarea.id} className={`ui-task${hecha ? ' ui-done' : ''}`}>
        <button
          type="button"
          className="ui-ck"
          onClick={() => cambiarEstado(tarea)}
          title={hecha ? 'Marcar como pendiente' : 'Marcar como completada'}
          aria-label={hecha ? 'Marcar como pendiente' : 'Marcar como completada'}
        >
          <Check size={14} strokeWidth={3.4} />
        </button>

        <div className="ui-tb">
          <div className="ui-tt">
            <p>{tarea.titulo}</p>
            {!hecha && (
              <span className={`ui-pr ${prioridadStyle[tarea.prioridad]}`}>
                {prioridadLabel[tarea.prioridad]}
              </span>
            )}
          </div>

          {!hecha && tarea.descripcion && (
            <p className="ui-desc">{tarea.descripcion}</p>
          )}

          {tarea.fecha && (
            <div className="ui-date">
              <CalendarDays size={14} />
              {formatearFecha(tarea.fecha)}
            </div>
          )}
        </div>

        <button
          type="button"
          className="ui-ib ui-d"
          onClick={() => eliminar(tarea)}
          title="Eliminar tarea"
          aria-label="Eliminar tarea"
        >
          <Trash2 size={17} />
        </button>
      </div>
    )
  }

  return (
    <div className="ui-screen app-view app-view--tareas">
      <header className="ui-head">
        <div>
          <h1 className="ui-title">Tareas</h1>
          <p className="ui-sub">Organiza tus pendientes</p>
        </div>
        <button className="ui-cta" onClick={() => setShowForm(true)}>
          <Plus size={17} /> Nueva tarea
        </button>
      </header>

      <div className="ui-ts">
        <div className="ui-card">
          <span className="ui-ic ui-g"><Circle size={17} /></span>
          <b>{pendientes.length}</b>
          <small>Pendientes</small>
        </div>
        <div className="ui-card">
          <span className="ui-ic ui-g"><CheckCircle2 size={17} /></span>
          <b>{completadas.length}</b>
          <small>Completadas</small>
        </div>
        <div className="ui-card">
          <span className="ui-ic ui-mu"><CheckSquare size={17} /></span>
          <b>{s.tareas.length}</b>
          <small>Total</small>
        </div>
      </div>

      <h2 className="ui-sec" style={{ marginBottom: 2 }}>Pendientes</h2>
      <p className="ui-sub" style={{ marginTop: 0 }}>
        {pendientes.length === 0
          ? 'No tienes tareas pendientes'
          : `${pendientes.length} ${pendientes.length === 1
            ? 'tarea pendiente'
            : 'tareas pendientes'
          }`}
      </p>

      {pendientes.length === 0 ? (
        <div className="ui-card" style={{ marginTop: 10 }}>
          <div className="ui-empty">
            <span className="ui-ic ui-y"><Inbox size={20} /></span>
            No tienes tareas pendientes.
          </div>
        </div>
      ) : (
        pendientes.map(fila)
      )}

      {completadas.length > 0 && (
        <>
          <h2 className="ui-sec" style={{ marginBottom: 2 }}>Completadas</h2>
          <p className="ui-sub" style={{ marginTop: 0 }}>
            {completadas.length}{' '}
            {completadas.length === 1
              ? 'tarea completada'
              : 'tareas completadas'}
          </p>
          {completadas.map(fila)}
        </>
      )}

      {showForm && (
        <Modal title="Nueva tarea" onClose={() => setShowForm(false)} position="raised">
          <div className="space-y-4">
            <Field label="Título">
              <input
                value={titulo}
                onChange={e => setTitulo(e.target.value)}
                placeholder="Ej. Estudiar para el examen"
                className={inp}
                autoFocus
              />
            </Field>

            <Field label="Descripción">
              <textarea
                value={descripcion}
                onChange={e => setDescripcion(e.target.value)}
                placeholder="Agrega una descripción opcional..."
                className={`${inp} min-h-[84px] resize-none`}
              />
            </Field>

            <Field label="Fecha">
              <input
                type="date"
                value={fecha}
                onChange={e => setFecha(e.target.value)}
                className={inp}
              />
            </Field>

            <div>
              <span className="mb-1.5 block text-xs font-medium tracking-wide text-mute">
                Prioridad
              </span>
              <div className="ui-pseg" role="group" aria-label="Prioridad">
                {(['baja', 'media', 'alta'] as Tarea['prioridad'][]).map(pr => (
                  <button
                    key={pr}
                    type="button"
                    className={prioridad === pr ? 'ui-on' : ''}
                    aria-pressed={prioridad === pr}
                    onClick={() => setPrioridad(pr)}
                  >
                    {prioridadLabel[pr]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                className={`${btnGhost} flex-1`}
                onClick={() => setShowForm(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className={`${btn} flex-1 justify-center`}
                onClick={guardar}
              >
                <Check size={17} /> Guardar tarea
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

export function Habitos({ s }: { s: Store }) {
  const diasSemana = [
    { id: 1, label: 'Lun', nombre: 'Lunes' },
    { id: 2, label: 'Mar', nombre: 'Martes' },
    { id: 3, label: 'Mié', nombre: 'Miércoles' },
    { id: 4, label: 'Jue', nombre: 'Jueves' },
    { id: 5, label: 'Vie', nombre: 'Viernes' },
    { id: 6, label: 'Sáb', nombre: 'Sábado' },
    { id: 7, label: 'Dom', nombre: 'Domingo' },
  ]
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Habito | null>(null)
  const [nombre, setNombre] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [diasSeleccionados, setDiasSeleccionados] = useState<number[]>([1, 2, 3, 4, 5, 6, 7])
  const [saving, setSaving] = useState(false)

  const fechaHoy = (date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const ahora = new Date()
  const hoy = fechaHoy(ahora)
  const activos = s.habitos.filter(habito => habito.activo)
  const diaHoy = ((ahora.getDay() + 6) % 7) + 1
  const diasDe = (habito: Habito) => habito.diasSemana ?? [1, 2, 3, 4, 5, 6, 7]
  const programadosHoy = activos.filter(habito => diasDe(habito).includes(diaHoy))
  const noProgramadosHoy = activos.filter(habito => !diasDe(habito).includes(diaHoy))
  const idsProgramadosHoy = new Set(programadosHoy.map(habito => habito.id))
  const completadosHoy = new Set(
    s.registrosHabitos
      .filter(registro => registro.fecha === hoy && idsProgramadosHoy.has(registro.habito_id))
      .map(registro => registro.habito_id)
  )

  const fechaClave = (date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const rachaActual = (habitoId: string) => {
    const habito = activos.find(item => item.id === habitoId)
    if (!habito) return 0

    const dias = diasDe(habito)
    if (dias.length === 0) return 0

    const fechas = new Set(
      s.registrosHabitos
        .filter(registro => registro.habito_id === habitoId)
        .map(registro => registro.fecha)
    )

    const cursor = new Date(ahora)
    if (dias.includes(diaHoy) && !fechas.has(fechaClave(cursor))) {
      cursor.setDate(cursor.getDate() - 1)
    }

    let racha = 0
    while (true) {
      const dia = ((cursor.getDay() + 6) % 7) + 1
      if (dias.includes(dia)) {
        if (!fechas.has(fechaClave(cursor))) break
        racha += 1
      }
      cursor.setDate(cursor.getDate() - 1)
    }
    return racha
  }

  const abrirNuevo = () => {
    setEditing(null)
    setNombre('')
    setDescripcion('')
    setDiasSeleccionados([1, 2, 3, 4, 5, 6, 7])
    setShowForm(true)
  }

  const abrirEdicion = (habito: Habito) => {
    setEditing(habito)
    setNombre(habito.nombre)
    setDescripcion(habito.descripcion ?? '')
    setDiasSeleccionados([...diasDe(habito)])
    setShowForm(true)
  }

  const cerrarFormulario = () => {
    setShowForm(false)
    setEditing(null)
  }

  const guardar = async () => {
    if (!nombre.trim()) {
      s.showAlert({
        title: 'Falta el nombre',
        message: 'Escribe un nombre para el hábito.',
        variant: 'warning',
        confirmText: 'Entendido',
      })
      return
    }

    if (diasSeleccionados.length === 0) {
      s.showAlert({
        title: 'Selecciona al menos un día',
        message: 'El hábito debe tener programado al menos un día de la semana.',
        variant: 'warning',
        confirmText: 'Entendido',
      })
      return
    }

    setSaving(true)
    try {
      if (editing) {
        const actualizado = await updateHabito({
          id: editing.id,
          nombre,
          descripcion,
          diasSemana: [...diasSeleccionados].sort((a, b) => a - b),
        })
        s.setHabitos(s.habitos.map(h => h.id === actualizado.id ? actualizado : h))
      } else {
        const nuevo = await createHabito({
          nombre,
          descripcion,
          diasSemana: [...diasSeleccionados].sort((a, b) => a - b),
        })
        s.setHabitos([...s.habitos, nuevo])
      }
      cerrarFormulario()
    } catch (error) {
      console.error('ERROR GUARDANDO HÁBITO:', error)
      s.showAlert({
        title: 'Error',
        message: error instanceof Error ? error.message : 'No se pudo guardar el hábito.',
        variant: 'danger',
        confirmText: 'Entendido',
      })
    } finally {
      setSaving(false)
    }
  }

  const cambiarCompletado = async (habitoId: string) => {
    try {
      if (completadosHoy.has(habitoId)) {
        await desmarcarHabito(habitoId, hoy)
        s.setRegistrosHabitos(s.registrosHabitos.filter(registro =>
          !(registro.habito_id === habitoId && registro.fecha === hoy)
        ))
      } else {
        const registro = await marcarHabito(habitoId, hoy)
        s.setRegistrosHabitos([
          ...s.registrosHabitos.filter(r => !(r.habito_id === habitoId && r.fecha === hoy)),
          registro,
        ])
      }
    } catch (error) {
      console.error('ERROR ACTUALIZANDO HÁBITO:', error)
      s.showAlert({
        title: 'Error',
        message: error instanceof Error ? error.message : 'No se pudo actualizar el hábito.',
        variant: 'danger',
        confirmText: 'Entendido',
      })
    }
  }

  const confirmarEliminacion = (habito: Habito) => {
    s.showAlert({
      title: 'Eliminar hábito',
      message: `¿Seguro que quieres eliminar "${habito.nombre}" y sus registros?`,
      variant: 'warning',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      onConfirm: async () => {
        try {
          await deleteHabito(habito.id)
          s.setHabitos(s.habitos.filter(h => h.id !== habito.id))
          s.setRegistrosHabitos(s.registrosHabitos.filter(r => r.habito_id !== habito.id))
        } catch (error) {
          console.error('ERROR ELIMINANDO HÁBITO:', error)
          s.showAlert({
            title: 'Error',
            message: error instanceof Error ? error.message : 'No se pudo eliminar el hábito.',
            variant: 'danger',
            confirmText: 'Entendido',
          })
        }
      },
    })
  }

  const progresoHoy = programadosHoy.length
    ? Math.round((completadosHoy.size / programadosHoy.length) * 100)
    : 0
  const rachaDestacada = activos.reduce(
    (maxima, habito) => Math.max(maxima, rachaActual(habito.id)),
    0
  )

  return (
    <section className="app-view app-view--habitos space-y-6 md:space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-brand/75">
            Productividad
          </p>
          <h1 className="app-heading-text mt-2 text-2xl font-semibold tracking-tight md:text-3xl">
            Hábitos
          </h1>
          <p className="mt-1 text-sm text-mute">
            Pequeñas acciones, progreso constante.
          </p>
        </div>
        <button onClick={abrirNuevo} className={btn + ' w-full justify-center sm:w-auto'}>
          <Plus size={17} /> Nuevo hábito
        </button>
      </header>

      <Card className="relative isolate overflow-hidden !p-5 sm:!p-6">
        <div className="pointer-events-none absolute -right-16 -top-20 -z-10 h-56 w-56 rounded-full bg-brand/[0.12] blur-3xl" />
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm text-mute">Tu progreso de hoy</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                  <span className="text-brand">{completadosHoy.size}</span>
                  <span className="text-mute/70"> / {programadosHoy.length}</span>
                </p>
              </div>
              <span className="rounded-full border border-brand/15 bg-brand/[0.07] px-3 py-1.5 text-sm font-medium text-brand">
                {progresoHoy}% completado
              </span>
            </div>
            <div
              className="mt-5 h-2 overflow-hidden rounded-full bg-white/[0.06]"
              role="progressbar"
              aria-label="Progreso de hábitos de hoy"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progresoHoy}
            >
              <div
                className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out"
                style={{ width: String(progresoHoy) + '%' }}
              />
            </div>
            <p className="mt-2 text-xs text-mute">
              {programadosHoy.length === 0
                ? 'No hay hábitos programados para hoy.'
                : String(programadosHoy.length) + (programadosHoy.length === 1 ? ' hábito programado para hoy' : ' hábitos programados para hoy')}
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-black/[0.12] p-4 lg:min-w-52 lg:flex-col lg:items-start">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#ffd27b]/[0.09] text-[#ffd27b]">
              <Flame size={21} />
            </div>
            <div>
              <p className="text-xs text-mute">Racha actual más alta</p>
              <p className="mt-0.5 text-xl font-semibold tracking-tight">
                {rachaDestacada} <span className="text-sm font-normal text-mute">{rachaDestacada === 1 ? 'día' : 'días'}</span>
              </p>
            </div>
          </div>
        </div>
      </Card>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Hábitos de hoy</h2>
            <p className="mt-1 text-xs text-mute">Marca cada hábito cuando lo completes.</p>
          </div>
          <span className="rounded-full border border-white/[0.06] bg-white/[0.025] px-2.5 py-1 text-xs text-mute">
            {programadosHoy.length} {programadosHoy.length === 1 ? 'programado' : 'programados'}
          </span>
        </div>

        {programadosHoy.length === 0 ? (
          <Card className="!border-dashed !bg-white/[0.015] !p-7 sm:!p-9">
            <div className="mx-auto flex max-w-sm flex-col items-center text-center">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand/[0.08] text-brand">
                <CheckCircle2 size={23} />
              </div>
              <p className="mt-4 font-medium text-ink">
                {activos.length === 0 ? 'Empieza con tu primer hábito' : 'Hoy tienes un día más ligero'}
              </p>
              <p className="mt-1 text-sm text-mute">
                {activos.length === 0
                  ? 'Crea un hábito para comenzar a registrar tu progreso.'
                  : 'No hay hábitos programados para hoy.'}
              </p>
            </div>
          </Card>
        ) : (
          <div className="space-y-3">
            {programadosHoy.map(habito => {
              const completado = completadosHoy.has(habito.id)
              const racha = rachaActual(habito.id)
              return (
                <Card
                  key={habito.id}
                  className={completado
                    ? '!border-brand/20 !bg-brand/[0.035] !p-4 sm:!p-5'
                    : '!p-4 hover:-translate-y-0.5 hover:bg-white/[0.035] sm:!p-5'}
                >
                  <div className="flex items-start gap-3 sm:gap-4">
                    <button
                      onClick={() => cambiarCompletado(habito.id)}
                      className={completado
                        ? 'mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-brand/30 bg-brand/15 text-brand transition-all duration-200 active:scale-95'
                        : 'mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.025] text-mute transition-all duration-200 hover:border-brand/30 hover:text-brand active:scale-95'}
                      title={completado ? 'Desmarcar hoy' : 'Marcar como completado hoy'}
                      aria-label={completado ? 'Desmarcar ' + habito.nombre : 'Completar ' + habito.nombre}
                    >
                      {completado ? <CheckCircle2 size={21} /> : <Circle size={21} />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className={completado
                              ? 'break-words font-semibold tracking-tight text-brand'
                              : 'break-words font-semibold tracking-tight text-ink'}>
                              {habito.nombre}
                            </h3>
                            {completado && (
                              <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand">
                                Completado
                              </span>
                            )}
                          </div>
                          {habito.descripcion && (
                            <p className="mt-1 text-sm leading-relaxed text-mute">{habito.descripcion}</p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            onClick={() => abrirEdicion(habito)}
                            className="rounded-lg p-2 text-mute transition-colors hover:bg-white/[0.05] hover:text-ink"
                            title="Editar hábito"
                            aria-label={'Editar ' + habito.nombre}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            onClick={() => confirmarEliminacion(habito)}
                            className="rounded-lg p-2 text-mute transition-colors hover:bg-neg/[0.08] hover:text-neg"
                            title="Eliminar hábito"
                            aria-label={'Eliminar ' + habito.nombre}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#ffd27b]/10 bg-[#ffd27b]/[0.05] px-2.5 py-1.5 text-xs font-medium text-[#ffd27b]">
                          <Flame size={14} />
                          {racha} {racha === 1 ? 'día' : 'días'} de racha
                        </span>
                        <div className="flex flex-wrap gap-1.5" aria-label="Días programados">
                          {diasSemana.filter(dia => diasDe(habito).includes(dia.id)).map(dia => (
                            <span
                              key={dia.id}
                              title={dia.nombre}
                              className="rounded-md border border-white/[0.06] bg-white/[0.025] px-2 py-1 text-[10px] font-medium text-mute"
                            >
                              {dia.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </section>

      {noProgramadosHoy.length > 0 && (
        <section className="space-y-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-ink/90">No programados hoy</h2>
            <p className="mt-1 text-xs text-mute">No cuentan como pendientes ni afectan tu progreso de hoy.</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {noProgramadosHoy.map(habito => (
              <Card key={habito.id} className="!bg-white/[0.015] !p-3.5 opacity-90 hover:opacity-100 sm:!p-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.035] text-mute/70">
                    <Circle size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink/85">{habito.nombre}</p>
                    <p className="mt-1 truncate text-[11px] text-mute/80">
                      {diasSemana.filter(dia => diasDe(habito).includes(dia.id)).map(dia => dia.nombre).join(', ')}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      onClick={() => abrirEdicion(habito)}
                      className="rounded-lg p-2 text-mute/70 transition-colors hover:bg-white/[0.05] hover:text-ink"
                      title="Editar hábito"
                      aria-label={'Editar ' + habito.nombre}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => confirmarEliminacion(habito)}
                      className="rounded-lg p-2 text-mute/70 transition-colors hover:bg-neg/[0.08] hover:text-neg"
                      title="Eliminar hábito"
                      aria-label={'Eliminar ' + habito.nombre}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {showForm && (
        <Modal title={editing ? 'Editar hábito' : 'Nuevo hábito'} onClose={cerrarFormulario}>
          <div className="space-y-5">
            <p className="-mt-2 text-sm text-mute">
              {editing ? 'Ajusta los detalles y la rutina semanal.' : 'Define el hábito y los días en que quieres practicarlo.'}
            </p>

            <div className="space-y-4">
              <Field label="Nombre">
                <input
                  value={nombre}
                  onChange={e => setNombre(e.target.value)}
                  className={inp}
                  placeholder="Ej. Leer 10 minutos"
                  autoFocus
                />
              </Field>
              <Field label="Descripción (opcional)">
                <textarea
                  value={descripcion}
                  onChange={e => setDescripcion(e.target.value)}
                  className={inp + ' min-h-[88px] resize-none'}
                  placeholder="Añade un detalle que te ayude a recordar tu intención"
                />
              </Field>
            </div>

            <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3.5 sm:p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-ink">Días programados</p>
                  <p className="mt-0.5 text-xs text-mute">Elige uno o varios días de la semana.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDiasSeleccionados([1, 2, 3, 4, 5, 6, 7])}
                  className={diasSeleccionados.length === 7
                    ? 'shrink-0 rounded-full bg-brand/15 px-3 py-1.5 text-xs font-medium text-brand transition-colors'
                    : 'shrink-0 rounded-full border border-white/[0.07] bg-white/[0.025] px-3 py-1.5 text-xs font-medium text-mute transition-colors hover:text-ink'}
                >
                  Todos los días
                </button>
              </div>
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {diasSemana.map(dia => {
                  const seleccionado = diasSeleccionados.includes(dia.id)
                  return (
                    <button
                      key={dia.id}
                      type="button"
                      aria-pressed={seleccionado}
                      aria-label={dia.nombre}
                      onClick={() => setDiasSeleccionados(actual =>
                        seleccionado
                          ? actual.filter(id => id !== dia.id)
                          : [...actual, dia.id].sort((a, b) => a - b)
                      )}
                      className={seleccionado
                        ? 'min-h-10 rounded-xl border border-brand/30 bg-brand/[0.11] text-[11px] font-semibold text-brand shadow-[inset_0_0_0_1px_rgba(112,214,165,0.04)] transition-all duration-150 active:scale-95 sm:text-xs'
                        : 'min-h-10 rounded-xl border border-white/[0.07] bg-white/[0.02] text-[11px] font-semibold text-mute transition-all duration-150 hover:border-white/[0.13] hover:text-ink active:scale-95 sm:text-xs'}
                    >
                      <span className="sm:hidden">{dia.label}</span>
                      <span className="hidden sm:inline">{dia.nombre.slice(0, 3)}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-white/[0.06] pt-4 sm:flex-row sm:justify-end">
              <button
                onClick={cerrarFormulario}
                className="rounded-xl px-4 py-2.5 text-sm text-mute transition-colors hover:bg-white/[0.04] hover:text-ink"
              >
                Cancelar
              </button>
              <button onClick={guardar} className={btn + ' justify-center'} disabled={saving}>
                <Check size={17} /> {saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Crear hábito'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}

export { MotoPage } from './features/moto/pages/MotoPage'
