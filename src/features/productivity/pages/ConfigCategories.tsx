import { useState } from 'react'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { Store } from '../../../lib'
import { btn, Card, IconBtn, inp, Title } from '../../../shared/ui'
import { createCategoria, updateCategoria, deleteCategoria } from '../../finance/services/categorias'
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


