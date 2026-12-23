import { useState } from 'react'
import { CalendarDays, Check, CheckCircle2, CheckSquare, Circle, Inbox, Plus, Trash2 } from 'lucide-react'
import { Store, Tarea } from '../../../lib'
import { btn, btnGhost, Field, inp, Modal } from '../../../shared/ui'
import { createTarea, updateTarea, deleteTarea } from '../services/tareas'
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

