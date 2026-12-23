import { useState } from 'react'
import { Check, CheckCircle2, Circle, Flame, Pencil, Plus, Trash2 } from 'lucide-react'
import { Habito, Store } from '../../../lib'
import { btn, Card, Field, inp, Modal } from '../../../shared/ui'
import { createHabito, updateHabito, deleteHabito, marcarHabito, desmarcarHabito } from '../services/habitos'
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

