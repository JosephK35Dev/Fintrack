import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Bike,
  CalendarDays,
  Check,
  CircleDollarSign,
  Droplets,
  Fuel,
  Gauge,
  Pencil,
  Plus,
  Tag,
  Trash2,
  Wrench,
} from 'lucide-react'
import type { GastoMoto, MantenimientoMoto, Store } from '../../../lib'
import { money } from '../../../lib'
import {
  createGastoMoto,
  deleteGastoMoto,
  updateGastoMoto,
} from '../services/gastosMoto'
import {
  createMantenimientoMoto,
  deleteMantenimientoMoto,
  updateMantenimientoMoto,
} from '../services/mantenimientosMoto'
import { saveMoto, updateMotoImage, uploadMotoImage } from '../services/moto'
import { btn, btnGhost, Card, Empty, Field, IconBtn, inp, Modal, Title } from '../../../shared/ui'
function FilaMoto({
  icono,
  tono,
  titulo,
  detalle,
  monto,
  montoColor,
  nota,
  children,
}: {
  icono: ReactNode
  tono: string
  titulo: string
  detalle: ReactNode
  monto: string
  montoColor?: string
  nota?: string
  children: ReactNode
}) {
  const [abierta, setAbierta] = useState(false)
 
  return (
    <div className="ui-row">
      <button
        type="button"
        className="ui-rowbtn"
        aria-expanded={abierta}
        onClick={() => setAbierta(v => !v)}
      >
        <span className={`ui-ic ${tono}`}>{icono}</span>
        <span className="ui-m">
          <span className="ui-t">{titulo}</span>
          <small>{detalle}</small>
        </span>
        <span className="ui-amt" style={montoColor ? { color: montoColor } : undefined}>
          {monto}
        </span>
      </button>
 
      {abierta && (
        <>
          {nota && <p className="ui-note">{nota}</p>}
          <div className="ui-acts">{children}</div>
        </>
      )}
    </div>
  )
}

export function MotoPage({ s }: { s: Store }) {
  const categoriasGasto = ['Combustible', 'Mantenimiento', 'Repuestos', 'Accesorios', 'Lavado', 'Otros']
  const tiposSugeridos = [
    'Cambio de aceite',
    'Llantas',
    'Kit de arrastre',
    'Frenos',
    'Bujía',
    'Limpieza / mantenimiento',
    'Reparación',
    'Repuesto',
    'Otro',
  ]
  const [editandoMoto, setEditandoMoto] = useState(false)
  const [motoForm, setMotoForm] = useState({
    nombre: 'Pulsar NS160 FI',
    marca: 'Bajaj',
    modelo: 'NS160 FI',
    anio: '2023',
    kilometrajeActual: '0',
    imagenUrl: '',
    ultimoCambioAceite: '',
    fechaUltimoCambioAceite: '',
    notas: '',
  })
  const [mantenimientoFormOpen, setMantenimientoFormOpen] = useState(false)
  const [mantenimientoEditando, setMantenimientoEditando] = useState<MantenimientoMoto | null>(null)
  const [mantenimientoForm, setMantenimientoForm] = useState({
    tipo: '',
    fecha: new Date().toLocaleDateString('sv'),
    kilometraje: String(s.moto?.kilometrajeActual ?? 0),
    costo: '0',
    notas: '',
  })
  const [gastoFormOpen, setGastoFormOpen] = useState(false)
  const [gastoEditando, setGastoEditando] = useState<GastoMoto | null>(null)
  const [gastoForm, setGastoForm] = useState({
    categoria: 'Combustible',
    descripcion: '',
    valor: '',
    fecha: new Date().toLocaleDateString('sv'),
  })
  const [guardando, setGuardando] = useState(false)
  const [imagenSeleccionada, setImagenSeleccionada] = useState<File | null>(null)
  const [previewImagen, setPreviewImagen] = useState<string | null>(null)
  const [subiendoImagen, setSubiendoImagen] = useState(false)
  const [errorImagen, setErrorImagen] = useState('')
  const inputImagenRef = useRef<HTMLInputElement>(null)

  const formatFecha = (fecha?: string) => {
    if (!fecha) return 'Sin registrar'
    const [year, month, day] = fecha.slice(0, 10).split('-')
    if (!year || !month || !day) return fecha
    return new Date(Number(year), Number(month) - 1, Number(day))
      .toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
  }
  const formatKm = (km: number) => Number(km || 0).toLocaleString('es-CO') + ' km'
  const setMotoField = (field: keyof typeof motoForm, value: string) =>
    setMotoForm(current => ({ ...current, [field]: value }))
  const setMantenimientoField = (field: keyof typeof mantenimientoForm, value: string) =>
    setMantenimientoForm(current => ({ ...current, [field]: value }))
  const setGastoField = (field: keyof typeof gastoForm, value: string) =>
    setGastoForm(current => ({ ...current, [field]: value }))

  const abrirEdicionMoto = () => {
    if (previewImagen) URL.revokeObjectURL(previewImagen)
    setImagenSeleccionada(null)
    setPreviewImagen(null)
    setErrorImagen('')
    setMotoForm({
      nombre: s.moto?.nombre ?? 'Pulsar NS160 FI',
      marca: s.moto?.marca ?? 'Bajaj',
      modelo: s.moto?.modelo ?? 'NS160 FI',
      anio: String(s.moto?.anio ?? 2023),
      kilometrajeActual: String(s.moto?.kilometrajeActual ?? 0),
      imagenUrl: s.moto?.imagenUrl ?? '',
      ultimoCambioAceite: s.moto?.ultimoCambioAceite == null ? '' : String(s.moto.ultimoCambioAceite),
      fechaUltimoCambioAceite: s.moto?.fechaUltimoCambioAceite ?? '',
      notas: s.moto?.notas ?? '',
    })
    setEditandoMoto(true)
  }

  const seleccionarImagen = (file?: File) => {
    if (!file) return
    const tiposPermitidos = ['image/jpeg', 'image/png', 'image/webp']
    if (!tiposPermitidos.includes(file.type)) {
      setErrorImagen('Selecciona una imagen JPG, PNG o WEBP.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorImagen('La imagen no puede superar los 10 MB.')
      return
    }
    if (previewImagen) URL.revokeObjectURL(previewImagen)
    setImagenSeleccionada(file)
    setPreviewImagen(URL.createObjectURL(file))
    setErrorImagen('')
  }

  const cerrarEdicionMoto = () => {
    if (previewImagen) URL.revokeObjectURL(previewImagen)
    setImagenSeleccionada(null)
    setPreviewImagen(null)
    setErrorImagen('')
    setEditandoMoto(false)
  }

  const subirImagenMoto = async () => {
    if (!imagenSeleccionada) return
    setSubiendoImagen(true)
    let imagenSubida = false
    try {
      const url = await uploadMotoImage(imagenSeleccionada)
      imagenSubida = true
      const moto = await updateMotoImage(url)
      s.setMoto(moto)
      setMotoField('imagenUrl', url)
      if (previewImagen) URL.revokeObjectURL(previewImagen)
      setImagenSeleccionada(null)
      setPreviewImagen(null)
      setErrorImagen('')
    } catch (error) {
      console.error('ERROR SUBIENDO IMAGEN DE MOTO:', error)
      setErrorImagen(imagenSubida
        ? 'La imagen se subió, pero no se pudo guardar su URL en la moto. Inténtalo de nuevo.'
        : `No se pudo subir la imagen: ${error instanceof Error ? error.message : 'revisa la conexión y las políticas de Storage.'}`)
    } finally {
      setSubiendoImagen(false)
    }
  }

  const guardarMotoInfo = async () => {
    if (!motoForm.nombre.trim() || !motoForm.marca.trim() || !motoForm.modelo.trim()) {
      s.showAlert({ title: 'Faltan datos', message: 'Completa el nombre, la marca y el modelo.', variant: 'warning' })
      return
    }
    setGuardando(true)
    try {
      const moto = await saveMoto({
        id: 1,
        nombre: motoForm.nombre,
        marca: motoForm.marca,
        modelo: motoForm.modelo,
        anio: Number(motoForm.anio) || 2023,
        kilometrajeActual: Number(motoForm.kilometrajeActual) || 0,
        imagenUrl: motoForm.imagenUrl,
        ultimoCambioAceite: motoForm.ultimoCambioAceite ? Number(motoForm.ultimoCambioAceite) : undefined,
        fechaUltimoCambioAceite: motoForm.fechaUltimoCambioAceite || undefined,
        notas: motoForm.notas,
      })
      s.setMoto(moto)
      setEditandoMoto(false)
    } catch (error) {
      console.error('ERROR GUARDANDO LA MOTO:', error)
      s.showAlert({ title: 'Error', message: error instanceof Error ? error.message : 'No se pudo guardar la información de la moto.', variant: 'danger' })
    } finally {
      setGuardando(false)
    }
  }

  const abrirNuevoMantenimiento = () => {
    setMantenimientoEditando(null)
    setMantenimientoForm({
      tipo: '',
      fecha: new Date().toLocaleDateString('sv'),
      kilometraje: String(s.moto?.kilometrajeActual ?? 0),
      costo: '0',
      notas: '',
    })
    setMantenimientoFormOpen(true)
  }
  const abrirEdicionMantenimiento = (registro: MantenimientoMoto) => {
    setMantenimientoEditando(registro)
    setMantenimientoForm({
      tipo: registro.tipo,
      fecha: registro.fecha,
      kilometraje: String(registro.kilometraje),
      costo: String(registro.costo),
      notas: registro.notas ?? '',
    })
    setMantenimientoFormOpen(true)
  }
  const guardarMantenimiento = async () => {
    if (!mantenimientoForm.tipo.trim() || !mantenimientoForm.fecha) {
      s.showAlert({ title: 'Faltan datos', message: 'Indica el tipo y la fecha del mantenimiento.', variant: 'warning' })
      return
    }
    setGuardando(true)
    try {
      const values = {
        tipo: mantenimientoForm.tipo,
        fecha: mantenimientoForm.fecha,
        kilometraje: Number(mantenimientoForm.kilometraje) || 0,
        costo: Number(mantenimientoForm.costo) || 0,
        notas: mantenimientoForm.notas,
      }
      const actualizado = mantenimientoEditando
        ? await updateMantenimientoMoto({ ...values, id: mantenimientoEditando.id, created_at: mantenimientoEditando.created_at })
        : await createMantenimientoMoto(values)
      s.setMantenimientosMoto(
        [...s.mantenimientosMoto.filter(item => item.id !== actualizado.id), actualizado]
          .sort((a, b) => b.fecha.localeCompare(a.fecha))
      )
      setMantenimientoFormOpen(false)
    } catch (error) {
      console.error('ERROR GUARDANDO MANTENIMIENTO:', error)
      s.showAlert({ title: 'Error', message: error instanceof Error ? error.message : 'No se pudo guardar el mantenimiento.', variant: 'danger' })
    } finally {
      setGuardando(false)
    }
  }
  const confirmarEliminarMantenimiento = (registro: MantenimientoMoto) => {
    s.showAlert({
      title: 'Eliminar mantenimiento',
      message: '¿Quieres eliminar el registro de "' + registro.tipo + '"?',
      variant: 'warning',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      onConfirm: async () => {
        try {
          await deleteMantenimientoMoto(registro.id)
          s.setMantenimientosMoto(s.mantenimientosMoto.filter(item => item.id !== registro.id))
        } catch (error) {
          console.error('ERROR ELIMINANDO MANTENIMIENTO:', error)
          s.showAlert({ title: 'Error', message: error instanceof Error ? error.message : 'No se pudo eliminar el mantenimiento.', variant: 'danger' })
        }
      },
    })
  }

  const abrirNuevoGasto = () => {
    setGastoEditando(null)
    setGastoForm({ categoria: 'Combustible', descripcion: '', valor: '', fecha: new Date().toLocaleDateString('sv') })
    setGastoFormOpen(true)
  }
  const abrirEdicionGasto = (gasto: GastoMoto) => {
    setGastoEditando(gasto)
    setGastoForm({ categoria: gasto.categoria, descripcion: gasto.descripcion, valor: String(gasto.valor), fecha: gasto.fecha })
    setGastoFormOpen(true)
  }
  const guardarGasto = async () => {
    if (!gastoForm.descripcion.trim() || !gastoForm.fecha || Number(gastoForm.valor) <= 0) {
      s.showAlert({ title: 'Revisa los datos', message: 'Completa la descripción, la fecha y un valor mayor que cero.', variant: 'warning' })
      return
    }
    setGuardando(true)
    try {
      const values = {
        categoria: gastoForm.categoria,
        descripcion: gastoForm.descripcion,
        valor: Number(gastoForm.valor),
        fecha: gastoForm.fecha,
      }
      const actualizado = gastoEditando
        ? await updateGastoMoto({ ...values, id: gastoEditando.id, created_at: gastoEditando.created_at })
        : await createGastoMoto(values)
      s.setGastosMoto(
        [...s.gastosMoto.filter(item => item.id !== actualizado.id), actualizado]
          .sort((a, b) => b.fecha.localeCompare(a.fecha))
      )
      setGastoFormOpen(false)
    } catch (error) {
      console.error('ERROR GUARDANDO GASTO DE MOTO:', error)
      s.showAlert({ title: 'Error', message: error instanceof Error ? error.message : 'No se pudo guardar el gasto.', variant: 'danger' })
    } finally {
      setGuardando(false)
    }
  }
  const confirmarEliminarGasto = (gasto: GastoMoto) => {
    s.showAlert({
      title: 'Eliminar gasto',
      message: '¿Quieres eliminar "' + gasto.descripcion + '"?',
      variant: 'warning',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      onConfirm: async () => {
        try {
          await deleteGastoMoto(gasto.id)
          s.setGastosMoto(s.gastosMoto.filter(item => item.id !== gasto.id))
        } catch (error) {
          console.error('ERROR ELIMINANDO GASTO DE MOTO:', error)
          s.showAlert({ title: 'Error', message: error instanceof Error ? error.message : 'No se pudo eliminar el gasto.', variant: 'danger' })
        }
      },
    })
  }

  const totalGastos = s.gastosMoto.reduce((total, gasto) => total + gasto.valor, 0)
  const gastosPorCategoria = Object.entries(
    s.gastosMoto.reduce<Record<string, number>>((totales, gasto) => {
      totales[gasto.categoria] = (totales[gasto.categoria] ?? 0) + gasto.valor
      return totales
    }, {})
  ).sort((a, b) => b[1] - a[1])
  const gastoMaximoCategoria = Math.max(1, ...gastosPorCategoria.map(([, valor]) => valor))
  const motoNombre = s.moto?.nombre ?? 'Pulsar NS160 FI'
  const motoAnio = s.moto?.anio ?? 2023

  const campo = (label: string, input: ReactNode) => (
    <Field label={label}>{input}</Field>
  )

  return (
    <section className="ui-screen app-view app-view--motopage">
      <div className="ui-mo-top">
        <div className="ui-card ui-cover">
          {s.moto?.imagenUrl ? (
            <img src={s.moto.imagenUrl} alt={motoNombre} className="ui-cimg" />
          ) : (
            <Bike size={56} strokeWidth={1.1} className="ui-cph" />
          )}
 
          <button type="button" className="ui-cedit" onClick={abrirEdicionMoto}>
            <Pencil size={15} /> Editar moto
          </button>
 
          <div className="ui-ctxt">
            <h1>{motoNombre}</h1>
            <p>{s.moto?.marca ?? 'Bajaj'} · {s.moto?.modelo ?? 'NS160 FI'} · {motoAnio}</p>
            <div className="ui-km">
              <Gauge size={16} />
              {formatKm(s.moto?.kilometrajeActual ?? 0)}
            </div>
          </div>
        </div>
 
        <div className="ui-facts">
          <div className="ui-card ui-fact">
            <span className="ui-ic ui-g"><Gauge size={19} /></span>
            <div>
              <small>Kilometraje actual</small>
              <b>{formatKm(s.moto?.kilometrajeActual ?? 0)}</b>
            </div>
          </div>
          <div className="ui-card ui-fact">
            <span className="ui-ic ui-b"><Droplets size={19} /></span>
            <div>
              <small>Último cambio de aceite</small>
              <b>{s.moto?.ultimoCambioAceite == null ? 'Sin registrar' : formatKm(s.moto.ultimoCambioAceite)}</b>
            </div>
          </div>
          <div className="ui-card ui-fact">
            <span className="ui-ic ui-y"><CalendarDays size={19} /></span>
            <div>
              <small>Fecha del cambio</small>
              <b>{formatFecha(s.moto?.fechaUltimoCambioAceite)}</b>
            </div>
          </div>
        </div>
      </div>
 
      <div className="ui-mo-cols">
        <section>
          <div className="ui-mh">
            <div>
              <h2>Mantenimientos</h2>
              <p>Servicios y reparaciones realizados.</p>
            </div>
            <button
              type="button"
              className="ui-cta ui-sm"
              aria-label="Registrar mantenimiento"
              onClick={abrirNuevoMantenimiento}
            >
              <Plus size={16} /> Registrar
            </button>
          </div>
 
          {s.mantenimientosMoto.length === 0 ? (
            <div className="ui-card">
              <div className="ui-empty">
                <span className="ui-ic ui-y"><Wrench size={20} /></span>
                Aún no hay mantenimientos registrados.
              </div>
            </div>
          ) : (
            s.mantenimientosMoto.map(registro => (
              <FilaMoto
                key={registro.id}
                icono={<Wrench size={18} />}
                tono="ui-g"
                titulo={registro.tipo}
                detalle={<>{formatFecha(registro.fecha)}<span className="ui-tag">{formatKm(registro.kilometraje)}</span></>}
                monto={money(registro.costo)}
                montoColor="var(--ui-brand)"
                nota={registro.notas}
              >
                <button type="button" className="ui-ib" aria-label="Editar mantenimiento" title="Editar" onClick={() => abrirEdicionMantenimiento(registro)}>
                  <Pencil size={16} />
                </button>
                <button type="button" className="ui-ib ui-d" aria-label="Eliminar mantenimiento" title="Eliminar" onClick={() => confirmarEliminarMantenimiento(registro)}>
                  <Trash2 size={16} />
                </button>
              </FilaMoto>
            ))
          )}
        </section>
 
        <section>
          <div className="ui-mh">
            <div>
              <h2>Gastos de la moto</h2>
              <p>Registro de costos asociados.</p>
            </div>
            <button
              type="button"
              className="ui-cta ui-sm"
              aria-label="Agregar gasto"
              onClick={abrirNuevoGasto}
            >
              <Plus size={16} /> Agregar
            </button>
          </div>
 
          <div className="ui-card ui-gtot">
            <small>Total de gastos registrados</small>
            <b>{money(totalGastos)}</b>
            <small>{s.gastosMoto.length} {s.gastosMoto.length === 1 ? 'registro' : 'registros'}</small>
          </div>
 
          <div className="ui-card ui-gcats">
            <h3><Tag size={17} /> Gastos por categoría</h3>
            {gastosPorCategoria.length === 0 ? (
              <p className="ui-sub" style={{ margin: 0 }}>Las categorías aparecerán al registrar gastos.</p>
            ) : (
              gastosPorCategoria.map(([categoria, valor]) => (
                <div key={categoria} className="ui-cr">
                  <div>
                    <span>{categoria}</span>
                    <span>{money(valor)}</span>
                  </div>
                  <div className="ui-trk">
                    <i style={{ width: String((valor / gastoMaximoCategoria) * 100) + '%' }} />
                  </div>
                </div>
              ))
            )}
          </div>
 
          <h3 className="ui-sub2"><CircleDollarSign size={18} /> Gastos recientes</h3>
 
          {s.gastosMoto.length === 0 ? (
            <div className="ui-card">
              <div className="ui-empty">
                <span className="ui-ic ui-y"><CircleDollarSign size={20} /></span>
                Aún no hay gastos registrados.
              </div>
            </div>
          ) : (
            s.gastosMoto.slice(0, 10).map(gasto => (
              <FilaMoto
                key={gasto.id}
                icono={gasto.categoria === 'Combustible' ? <Fuel size={18} /> : <CircleDollarSign size={18} />}
                tono="ui-o"
                titulo={gasto.descripcion}
                detalle={<>{formatFecha(gasto.fecha)}<span className="ui-tag">{gasto.categoria}</span></>}
                monto={money(gasto.valor)}
              >
                <button type="button" className="ui-ib" aria-label="Editar gasto" title="Editar" onClick={() => abrirEdicionGasto(gasto)}>
                  <Pencil size={16} />
                </button>
                <button type="button" className="ui-ib ui-d" aria-label="Eliminar gasto" title="Eliminar" onClick={() => confirmarEliminarGasto(gasto)}>
                  <Trash2 size={16} />
                </button>
              </FilaMoto>
            ))
          )}
        </section>
      </div>

      {editandoMoto && (
        <Modal title="Información de la moto" onClose={cerrarEdicionMoto} position="lower">
          <div className="max-h-[72vh] space-y-4 overflow-y-auto pr-1">
            <div className="grid gap-3 sm:grid-cols-2">
              {campo('Nombre', <input value={motoForm.nombre} onChange={e => setMotoField('nombre', e.target.value)} className={inp} />)}
              {campo('Marca', <input value={motoForm.marca} onChange={e => setMotoField('marca', e.target.value)} className={inp} />)}
              {campo('Modelo', <input value={motoForm.modelo} onChange={e => setMotoField('modelo', e.target.value)} className={inp} />)}
              {campo('Año', <input type="number" min="1900" max="2100" value={motoForm.anio} onChange={e => setMotoField('anio', e.target.value)} className={inp} />)}
              {campo('Kilometraje actual', <input type="number" min="0" value={motoForm.kilometrajeActual} onChange={e => setMotoField('kilometrajeActual', e.target.value)} className={inp} />)}
              {campo('Último cambio de aceite (km)', <input type="number" min="0" value={motoForm.ultimoCambioAceite} onChange={e => setMotoField('ultimoCambioAceite', e.target.value)} className={inp} />)}
              {campo('Fecha del último cambio de aceite', <input type="date" value={motoForm.fechaUltimoCambioAceite} onChange={e => setMotoField('fechaUltimoCambioAceite', e.target.value)} className={inp} />)}
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium text-ink">Imagen de la moto</p>
                <p className="mt-1 text-xs text-mute">Vista 16:9 · se recomienda una imagen de 1600 × 900 px. No se recorta.</p>
              </div>
              <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101719]">
                {previewImagen || motoForm.imagenUrl ? (
                  <img src={previewImagen ?? motoForm.imagenUrl} alt="Vista previa de la moto" className="h-full w-full object-contain" />
                ) : (
                  <div className="grid h-full place-items-center text-brand/60"><Bike size={42} strokeWidth={1.3} /></div>
                )}
              </div>
              <input
                ref={inputImagenRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                className="sr-only"
                onChange={e => { seleccionarImagen(e.target.files?.[0]); e.target.value = '' }}
              />
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => inputImagenRef.current?.click()} disabled={subiendoImagen} className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-sm text-ink transition hover:bg-white/[0.08] disabled:opacity-50">
                  Cambiar imagen
                </button>
                {imagenSeleccionada && <>
                  <span className="max-w-full truncate text-xs text-mute">{imagenSeleccionada.name}</span>
                  <button type="button" onClick={subirImagenMoto} disabled={subiendoImagen} className={btn}>
                    {subiendoImagen ? 'Subiendo…' : 'Subir imagen'}
                  </button>
                </>}
              </div>
              <p className="text-xs text-mute">JPG, PNG o WEBP · Máximo 10 MB.</p>
              {errorImagen && <p role="alert" className="text-sm text-red-300">{errorImagen}</p>}
            </div>
            {campo('Notas', <textarea value={motoForm.notas} onChange={e => setMotoField('notas', e.target.value)} className={inp + ' min-h-[80px] resize-y'} />)}
            <div className="flex justify-end gap-2 border-t border-white/[0.06] pt-4">
              <button onClick={cerrarEdicionMoto} className="rounded-xl px-4 py-2.5 text-sm text-mute hover:bg-white/[0.04] hover:text-ink">Cancelar</button>
              <button onClick={guardarMotoInfo} disabled={guardando || subiendoImagen} className={btn}><Check size={16} /> {guardando ? 'Guardando…' : 'Guardar'}</button>
            </div>
          </div>
        </Modal>
      )}

      {mantenimientoFormOpen && (
        <Modal title={mantenimientoEditando ? 'Editar mantenimiento' : 'Registrar mantenimiento'} onClose={() => setMantenimientoFormOpen(false)} position="lower">
          <div className="max-h-[72vh] space-y-4 overflow-y-auto pr-1">
            {campo('Tipo', <input list="tipos-mantenimiento-moto" value={mantenimientoForm.tipo} onChange={e => setMantenimientoField('tipo', e.target.value)} className={inp} placeholder="Ej. Cambio de aceite" autoFocus />)}
            <datalist id="tipos-mantenimiento-moto">{tiposSugeridos.map(tipo => <option key={tipo} value={tipo} />)}</datalist>
            <div className="grid gap-3 sm:grid-cols-2">
              {campo('Fecha', <input type="date" value={mantenimientoForm.fecha} onChange={e => setMantenimientoField('fecha', e.target.value)} className={inp} />)}
              {campo('Kilometraje', <input type="number" min="0" value={mantenimientoForm.kilometraje} onChange={e => setMantenimientoField('kilometraje', e.target.value)} className={inp} />)}
              {campo('Costo', <input type="number" min="0" step="100" value={mantenimientoForm.costo} onChange={e => setMantenimientoField('costo', e.target.value)} className={inp} />)}
            </div>
            {campo('Notas (opcional)', <textarea value={mantenimientoForm.notas} onChange={e => setMantenimientoField('notas', e.target.value)} className={inp + ' min-h-[80px] resize-y'} />)}
            <div className="flex justify-end gap-2 border-t border-white/[0.06] pt-4">
              <button onClick={() => setMantenimientoFormOpen(false)} className="rounded-xl px-4 py-2.5 text-sm text-mute hover:bg-white/[0.04] hover:text-ink">Cancelar</button>
              <button onClick={guardarMantenimiento} disabled={guardando} className={btn}><Check size={16} /> {guardando ? 'Guardando…' : 'Guardar'}</button>
            </div>
          </div>
        </Modal>
      )}

      {gastoFormOpen && (
        <Modal title={gastoEditando ? 'Editar gasto' : 'Agregar gasto'} onClose={() => setGastoFormOpen(false)}>
          <div className="space-y-4">
            {campo('Categoría', (
              <select value={gastoForm.categoria} onChange={e => setGastoField('categoria', e.target.value)} className={inp}>
                {categoriasGasto.map(categoria => <option key={categoria} value={categoria}>{categoria}</option>)}
              </select>
            ))}
            {campo('Descripción', <input value={gastoForm.descripcion} onChange={e => setGastoField('descripcion', e.target.value)} className={inp} placeholder="Ej. Tanqueo en estación" autoFocus />)}
            <div className="grid gap-3 sm:grid-cols-2">
              {campo('Valor', <input type="number" min="1" step="100" value={gastoForm.valor} onChange={e => setGastoField('valor', e.target.value)} className={inp} />)}
              {campo('Fecha', <input type="date" value={gastoForm.fecha} onChange={e => setGastoField('fecha', e.target.value)} className={inp} />)}
            </div>
            <div className="flex justify-end gap-2 border-t border-white/[0.06] pt-4">
              <button onClick={() => setGastoFormOpen(false)} className="rounded-xl px-4 py-2.5 text-sm text-mute hover:bg-white/[0.04] hover:text-ink">Cancelar</button>
              <button onClick={guardarGasto} disabled={guardando} className={btn}><Check size={16} /> {guardando ? 'Guardando…' : 'Guardar'}</button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}
