import { useState } from 'react'
import { Check, Pencil, Plus, Target, Trash2 } from 'lucide-react'
import type { Cartera, Meta, Store } from '../../../lib'
import { money, uid } from '../../../lib'
import { createMeta, deleteMeta, updateMeta } from '../services/metas'
import { btn, Card, Empty, Field, inp, Modal, Title } from '../../../shared/ui'
export const PERIODS = [
  ['mes', 'Este mes'],
  ['30', 'Últimos 30 días'],
  ['anio', 'Este año'],
  ['todo', 'Todo'],
]


export function Metas({ s }: { s: Store }) {
  const [edit, setEdit] = useState<Meta | null>(null)

  const isNew =
    edit &&
    !s.metas.some(m => m.id === edit.id)

  const save = async () => {
    if (
      !edit ||
      !edit.nombre.trim() ||
      edit.objetivo <= 0 ||
      edit.aporteManual < 0
    ) {
      return
    }

    try {
      if (isNew) {
        const nueva = await createMeta({
          nombre: edit.nombre.trim(),
          objetivo: edit.objetivo,
          aporteManual: edit.aporteManual,
          carteras: edit.carteras,
        })

        s.setMetas([...s.metas, nueva])
      } else {
        const actualizada = await updateMeta(edit)

        s.setMetas(
          s.metas.map(m =>
            m.id === actualizada.id ? actualizada : m
          )
        )
      }

      setEdit(null)
    } catch (error) {
      console.error('Error guardando meta:', error)

      s.showAlert({
        title: 'Error',
        message: 'No se pudo guardar la meta en Supabase.',
        variant: 'danger',
        confirmText: 'Entendido',
      })
    }
  }

  const remove = (meta: Meta) => {
    s.showAlert({
      title: 'Eliminar meta',
      message:
        `¿Estás seguro de que quieres eliminar la meta "${meta.nombre}"? Esta acción no se puede deshacer.`,
      variant: 'danger',
      confirmText: 'Eliminar',
      onConfirm: async () => {
        try {
          await deleteMeta(meta.id)

          s.setMetas(s.metas.filter(m => m.id !== meta.id))
        } catch (error) {
          console.error('Error eliminando meta:', error)

          s.showAlert({
            title: 'Error',
            message: 'No se pudo eliminar la meta de Supabase.',
            variant: 'danger',
            confirmText: 'Entendido',
          })
        }
      },
    })
  }

  const getSaved = (meta: Meta) => {
    const saldoCarteras = meta.carteras.reduce(
      (total, carteraId) => total + s.saldo(carteraId),
      0
    )

    return Math.max(0, meta.aporteManual + saldoCarteras)
  }

  const getCarterasNombres = (meta: Meta) => {
    return meta.carteras
      .map(id => s.carts.find(c => c.id === id)?.nombre)
      .filter(Boolean)
  }

  const toggleCartera = (carteraId: string) => {
    if (!edit) return

    const seleccionada = edit.carteras.includes(carteraId)

    setEdit({
      ...edit,
      carteras: seleccionada
        ? edit.carteras.filter(id => id !== carteraId)
        : [...edit.carteras, carteraId],
    })
  }

  const RING = 2 * Math.PI * 34

  return (
    <div className="ui-screen app-view app-view--metas">
      <header className="ui-head">
        <div>
          <h1 className="ui-title">Metas</h1>
          <p className="ui-sub">Lo que estás construyendo, paso a paso</p>
        </div>
        <button
          className="ui-cta"
          onClick={() =>
            setEdit({
              id: uid(),
              nombre: '',
              objetivo: 0,
              aporteManual: 0,
              carteras: [],
            })
          }
        >
          <Plus size={17} /> Nueva meta
        </button>
      </header>

      {!s.metas.length ? (
        <div className="ui-card">
          <div className="ui-empty">
            <span className="ui-ic ui-g" style={{ width: 56, height: 56, borderRadius: 18 }}>
              <Target size={24} />
            </span>
            <b style={{ color: 'var(--ui-ink)', fontFamily: 'var(--ui-display)', fontSize: 17 }}>
              Aún no tienes metas
            </b>
            Crea una meta para empezar a seguir tus ahorros y acercarte a tus objetivos.
          </div>
        </div>
      ) : (
        <div className="ui-grid">
          {s.metas.map(meta => {
            const saved = getSaved(meta)
            const percent =
              meta.objetivo > 0
                ? Math.min(100, (saved / meta.objetivo) * 100)
                : 0
            const nombresCarteras = getCarterasNombres(meta)
            const reached = saved >= meta.objetivo
            const desdeCarteras = meta.carteras.reduce(
              (total, id) => total + s.saldo(id),
              0
            )

            return (
              <div
                key={meta.id}
                className="ui-card"
                style={reached ? { background: 'linear-gradient(150deg,#12231a,var(--ui-surface) 70%)' } : undefined}
              >
                <div className="ui-mt">
                  <div
                    className="ui-ring"
                    style={{ '--c': RING, '--o': RING * (1 - percent / 100) } as React.CSSProperties}
                  >
                    <svg viewBox="0 0 84 84" aria-hidden="true">
                      <circle className="ui-ring-bg" cx="42" cy="42" r="34" />
                      <circle className="ui-ring-fg" cx="42" cy="42" r="34" strokeDasharray={RING} />
                    </svg>
                    <div>{Math.round(percent)}%</div>
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                      <h3>{meta.nombre}</h3>
                      <div style={{ display: 'flex', margin: '-6px -8px 0 0' }}>
                        <button
                          type="button"
                          className="ui-ib"
                          aria-label={`Editar ${meta.nombre}`}
                          onClick={() => setEdit(meta)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="ui-ib ui-d"
                          aria-label={`Eliminar ${meta.nombre}`}
                          onClick={() => remove(meta)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                    <p className="ui-big">{money(saved)}</p>
                    <small style={{ color: 'var(--ui-mute)', fontSize: 12 }}>
                      de {money(meta.objetivo)}
                    </small>
                  </div>
                </div>

                <div className="ui-two">
                  <div>
                    <small>Aportes manuales</small>
                    <b>{money(meta.aporteManual)}</b>
                  </div>
                  <div>
                    <small>Desde carteras</small>
                    <b>{money(desdeCarteras)}</b>
                  </div>
                </div>

                {nombresCarteras.length > 0 && (
                  <div className="ui-wl">
                    {nombresCarteras.map(nombre => (
                      <span key={nombre}>{nombre}</span>
                    ))}
                  </div>
                )}

                {reached ? (
                  <span className="ui-pill">
                    <Check size={14} /> Meta alcanzada
                  </span>
                ) : (
                  <p className="ui-left">
                    Faltan <b>{money(Math.max(0, meta.objetivo - saved))}</b>
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}

      {edit && (
        <Modal
          title={isNew ? 'Nueva meta' : 'Editar meta'}
          onClose={() => setEdit(null)}
          position="lower"
        >
          <div className="space-y-3">
            <Field label="Nombre">
              <input
                className={inp}
                placeholder="Ej. Moto"
                value={edit.nombre}
                onChange={e =>
                  setEdit({ ...edit, nombre: e.target.value })
                }
              />
            </Field>

            <Field label="Valor objetivo">
              <input
                className={inp}
                type="number"
                min={0}
                value={edit.objetivo || ''}
                onChange={e =>
                  setEdit({ ...edit, objetivo: Number(e.target.value) })
                }
              />
            </Field>

            <Field label="Aportes manuales">
              <input
                className={inp}
                type="number"
                min={0}
                value={edit.aporteManual || ''}
                onChange={e =>
                  setEdit({ ...edit, aporteManual: Number(e.target.value) })
                }
              />

              <p className="mt-1.5 text-[11px] text-mute">
                Dinero que quieres contar para
                esta meta sin modificar ninguna
                cartera.
              </p>
            </Field>

            <Field label="Carteras vinculadas">
              <div
                className="
                  max-h-52
                  space-y-1.5
                  overflow-y-auto
                  rounded-xl
                  border border-white/[0.06]
                  bg-white/[0.018]
                  p-2
                "
              >
                {s.carts.length ? (
                  s.carts.map(c => {
                    const checked = edit.carteras.includes(c.id)

                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleCartera(c.id)}
                        className={`
                          flex w-full
                          items-center
                          justify-between
                          gap-3
                          rounded-lg
                          px-3 py-2.5
                          text-left
                          transition-all duration-200
                          ${checked
                            ? 'border border-brand/[0.10] bg-brand/[0.07] text-ink'
                            : 'border border-transparent bg-transparent text-mute hover:bg-white/[0.035] hover:text-ink'
                          }
                        `}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {c.nombre}
                          </p>

                          <p className="mt-0.5 text-[11px] text-mute">
                            {money(s.saldo(c.id))}
                          </p>
                        </div>

                        <span
                          className={`
                            grid h-5 w-5
                            shrink-0
                            place-items-center
                            rounded-md
                            border
                            transition-all duration-200
                            ${checked
                              ? 'border-brand bg-brand text-bg'
                              : 'border-white/[0.10] bg-white/[0.025]'
                            }
                          `}
                        >
                          {checked && <Check size={13} />}
                        </span>
                      </button>
                    )
                  })
                ) : (
                  <p className="px-2 py-3 text-xs text-mute">
                    No tienes carteras creadas.
                  </p>
                )}
              </div>

              <p className="mt-1.5 text-[11px] text-mute">
                Puedes seleccionar una o varias
                carteras. Sus saldos se sumarán
                automáticamente a la meta.
              </p>
            </Field>

            <div
              className="
                rounded-xl
                border border-brand/[0.08]
                bg-brand/[0.035]
                p-3.5
              "
            >
              <p className="text-xs text-mute">
                La meta tendrá actualmente
              </p>

              <p className="mt-1 text-lg font-semibold text-brand">
                {money(
                  edit.aporteManual +
                  edit.carteras.reduce(
                    (total, carteraId) => total + s.saldo(carteraId),
                    0
                  )
                )}
              </p>

              <p className="mt-1 text-[11px] text-mute">
                {edit.carteras.length
                  ? `${edit.carteras.length} ${edit.carteras.length === 1
                    ? 'cartera seleccionada'
                    : 'carteras seleccionadas'
                  }`
                  : 'Sin carteras vinculadas'}
              </p>
            </div>

            <button
              className={`${btn} w-full justify-center`}
              onClick={save}
            >
              Guardar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}


