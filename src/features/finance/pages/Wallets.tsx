import { useState } from 'react'
import { ArrowLeftRight, Inbox, Pencil, Plus, Target, Trash2 } from 'lucide-react'
import type { Cartera, Store, Transferencia } from '../../../lib'
import { money, uid } from '../../../lib'
import { createCartera, deleteCartera, updateCartera } from '../services/carteras'
import { createTransferencia, deleteTransferencia } from '../services/transferencias'
import { TransferModal } from './Transactions'
import { btn, Card, Empty, Field, inp, Modal, Title } from '../../../shared/ui'
import { MobileFinanceHeader } from './MobileFinanceHeader'
export function Carteras({ s }: { s: Store }) {
  const [edit, setEdit] = useState<Cartera | null>(null)
  const [transferOpen, setTransferOpen] = useState(false)
  const [hideAmounts, setHideAmounts] = useState(false)
  const [soloIncluidas, setSoloIncluidas] = useState(false)
  const mask = (value: number) => hideAmounts ? '$ ••••••' : money(value)

  const isNew =
    edit && !s.carts.some(c => c.id === edit.id)

  const total = s.carts
    .filter(c => c.incluirEnTotal)
    .reduce((a, c) => a + s.saldo(c.id), 0)
  const totalPatrimonio = s.carts.reduce((a, c) => a + s.saldo(c.id), 0)
  const ahorroProtegido = totalPatrimonio - total
  const carterasVisibles = s.carts.filter(c => !soloIncluidas || c.incluirEnTotal)
  const walletStyle = (name: string) => {
    const value = name.toLocaleLowerCase('es-CO')
    if (value.includes('nequi')) return { label: 'NQ', color: '#e879f9', background: 'rgba(232,121,249,.12)' }
    if (value.includes('ahorro')) return { label: 'AH', color: '#60a5fa', background: 'rgba(96,165,250,.12)' }
    if (value.includes('nu')) return { label: 'NU', color: '#a78bfa', background: 'rgba(167,139,250,.12)' }
    if (value.includes('bancolombia')) return { label: 'BC', color: '#fbbf24', background: 'rgba(251,191,36,.12)' }
    if (value.includes('efectivo') || value.includes('real')) return { label: 'EF', color: '#70d6a5', background: 'rgba(112,214,165,.12)' }
    return { label: name.slice(0, 2).toLocaleUpperCase('es-CO'), color: '#70d6a5', background: 'rgba(112,214,165,.12)' }
  }

  const save = async () => {
    if (!edit || !edit.nombre.trim()) return

    try {
      if (isNew) {
        const nueva = await createCartera({
          nombre: edit.nombre.trim(),
          saldoInicial: edit.saldoInicial,
          incluirEnTotal: edit.incluirEnTotal,
          aplicaGmf: edit.aplicaGmf,
        })

        s.setCarts([...s.carts, nueva])
      } else {
        const actualizada = await updateCartera(edit)

        s.setCarts(
          s.carts.map(c =>
            c.id === actualizada.id ? actualizada : c
          )
        )
      }

      setEdit(null)
    } catch (error) {
      console.error('Error guardando cartera:', error)

      s.showAlert({
        title: 'Error',
        message: 'No se pudo guardar la cartera en Supabase.',
        variant: 'danger',
        confirmText: 'Entendido',
      })
    }
  }

  const remove = (c: Cartera) => {
    s.showAlert({
      title: 'Eliminar cartera',
      message:
        `¿Estás seguro de que quieres eliminar "${c.nombre}"? ` +
        'Sus movimientos quedarán sin cartera y las transferencias relacionadas serán eliminadas.',
      variant: 'danger',
      confirmText: 'Eliminar',
      onConfirm: async () => {
        try {
          await deleteCartera(c.id)

          s.setMovs(
            s.movs.map(m =>
              m.cartera === c.id ? { ...m, cartera: undefined } : m
            )
          )

          try {
            await deleteTransferencia(c.id)

            s.setTransfers(
              s.transfers.filter(t => t.id !== c.id)
            )
          } catch (error) {
            console.error('Error eliminando transferencia:', error)

            s.showAlert({
              title: 'Error',
              message: 'No se pudo eliminar la transferencia de Supabase.',
              variant: 'danger',
              confirmText: 'Entendido',
            })
          }

          s.setCarts(s.carts.filter(x => x.id !== c.id))
        } catch (error) {
          console.error('Error eliminando cartera:', error)

          s.showAlert({
            title: 'Error',
            message: 'No se pudo eliminar la cartera de Supabase.',
            variant: 'danger',
            confirmText: 'Entendido',
          })
        }
      },
    })
  }

  const saveTransfer = async (t: Transferencia) => {
    const saldoOrigen = s.saldo(t.desde)

    if (t.monto > saldoOrigen) {
      const cartera = s.carts.find(c => c.id === t.desde)

      s.showAlert({
        title: 'Saldo insuficiente',
        message:
          `No puedes transferir ${money(t.monto)}. ` +
          `La cartera "${cartera?.nombre ?? 'de origen'}" ` +
          `solo tiene ${money(saldoOrigen)} disponible.`,
        variant: 'warning',
        confirmText: 'Entendido',
      })

      return
    }
    try {
      const nueva = await createTransferencia(t)

      s.setTransfers([nueva, ...s.transfers])

      setTransferOpen(false)
    } catch (error) {
      console.error('Error creando transferencia:', error)

      s.showAlert({
        title: 'Error',
        message: 'No se pudo guardar la transferencia en Supabase.',
        variant: 'danger',
        confirmText: 'Entendido',
      })
    }
  }

  const toggleIncluir = async (c: Cartera) => {
    const actualizada = { ...c, incluirEnTotal: !c.incluirEnTotal }

    try {
      const resultado = await updateCartera(actualizada)

      s.setCarts(
        s.carts.map(x => (x.id === resultado.id ? resultado : x))
      )
    } catch (error) {
      console.error('Error actualizando balance:', error)

      s.showAlert({
        title: 'Error',
        message: 'No se pudo actualizar la cartera.',
        variant: 'danger',
        confirmText: 'Entendido',
      })
    }
  }

  const eliminarTransferencia = (t: Transferencia) => {
    s.showAlert({
      title: 'Eliminar transferencia',
      message:
        '¿Estás seguro de que quieres eliminar esta transferencia? El saldo de las carteras se actualizará.',
      variant: 'danger',
      confirmText: 'Eliminar',
      onConfirm: async () => {
        try {
          await deleteTransferencia(t.id)

          s.setTransfers(s.transfers.filter(x => x.id !== t.id))
        } catch (error) {
          console.error('Error eliminando transferencia:', error)

          s.showAlert({
            title: 'Error',
            message: 'No se pudo eliminar la transferencia de Supabase.',
            variant: 'danger',
            confirmText: 'Entendido',
          })
        }
      },
    })
  }

  return (
    <div className="ui-screen app-view app-view--carteras finance-ref-view finance-ref-wallets">
      <MobileFinanceHeader page="carts" title="Carteras" hidden={hideAmounts} onToggleHidden={() => setHideAmounts(value => !value)} onAction={() => setSoloIncluidas(value => !value)} />
      <header className="ui-head finance-desktop-heading">
        <div>
          <h1 className="ui-title">Carteras</h1>
          <p className="ui-sub">Tu dinero, repartido en un vistazo</p>
        </div>
        <div className="ui-btns">
          <button className="ui-ghost" onClick={() => setTransferOpen(true)}>
            <ArrowLeftRight size={16} /> Transferir
          </button>
          <button
            className="ui-cta"
            onClick={() =>
              setEdit({
                id: '',
                nombre: '',
                saldoInicial: 0,
                incluirEnTotal: true,
                aplicaGmf: false,
              })
            }
          >
            <Plus size={17} /> Nueva
          </button>
        </div>
      </header>

      <div className="ui-card ui-tot">
        <div>
          <p className="ui-sub" style={{ margin: 0 }}>Patrimonio líquido total</p>
          <b>{mask(totalPatrimonio)}</b>
          <div className="finance-wallet-summary">
            <div><small>Disponible en uso</small><strong>{mask(total)}</strong></div>
            <div><small>Ahorro protegido</small><strong>{mask(ahorroProtegido)}</strong></div>
          </div>
        </div>
        <span className="ui-ic ui-g" style={{ width: 46, height: 46 }}>
          <Target size={20} />
        </span>
      </div>

      <div className="finance-mobile-wallet-actions">
        <button type="button" className="ui-ghost" onClick={() => { setEdit({ id: '', nombre: '', saldoInicial: 0, incluirEnTotal: true, aplicaGmf: false }) }}><Plus size={15} /> Nueva cartera</button>
        <button type="button" className="ui-ghost" onClick={() => setTransferOpen(true)}><ArrowLeftRight size={15} /> Transferir</button>
      </div>

      {carterasVisibles.length ? (
        <div className="ui-grid finance-wallet-grid">
          {carterasVisibles.map(c => (
            <div key={c.id} className="ui-card ui-w">
              <div className="ui-top">
                <div className="finance-wallet-heading">
                  <span className="finance-wallet-symbol" style={{ color: walletStyle(c.nombre).color, background: walletStyle(c.nombre).background }}>{walletStyle(c.nombre).label}</span>
                  <h3>{c.nombre}</h3>
                </div>
                <div style={{ display: 'flex' }}>
                  <button
                    type="button"
                    className="ui-ib"
                    aria-label={`Editar ${c.nombre}`}
                    onClick={() => setEdit(c)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    className="ui-ib ui-d"
                    aria-label={`Eliminar ${c.nombre}`}
                    onClick={() => remove(c)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <b>{mask(s.saldo(c.id))}</b>
              <small>{c.incluirEnTotal ? 'En tu balance' : 'Ahorro protegido'}</small>

              <div className="ui-sw">
                <span>{c.incluirEnTotal ? 'Cuenta activa' : 'Fuera del disponible'}</span>
                <button
                  type="button"
                  role="switch"
                  className="ui-tg"
                  aria-checked={c.incluirEnTotal}
                  aria-label={`Incluir ${c.nombre} en el balance total`}
                  onClick={() => toggleIncluir(c)}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="ui-card">
          <div className="ui-empty">
            <span className="ui-ic ui-y"><Inbox size={20} /></span>
          {s.carts.length ? 'No hay carteras incluidas en el balance.' : 'Todavía no tienes carteras.'}
          </div>
        </div>
      )}

      <h2 className="ui-sec">Últimas transferencias</h2>
      <div className="ui-card" style={{ padding: '6px 16px' }}>
        {s.transfers.length ? (
          s.transfers
            .slice()
            .sort((a, b) => b.fecha.localeCompare(a.fecha))
            .slice(0, 8)
            .map(t => {
              const desde = s.carts.find(c => c.id === t.desde)
              const hacia = s.carts.find(c => c.id === t.hacia)

              return (
                <div key={t.id} className="ui-tr">
                  <span className="ui-ic ui-g">
                    <ArrowLeftRight size={16} />
                  </span>
                  <div className="ui-m">
                    <p>
                      {desde?.nombre ?? 'Cartera eliminada'}
                      <span style={{ color: 'var(--ui-mute)' }}>→</span>
                      {hacia?.nombre ?? 'Cartera eliminada'}
                    </p>
                    <small>{t.fecha}</small>
                  </div>
                  <span className="ui-amt">{mask(t.monto)}</span>
                  <button
                    type="button"
                    className="ui-ib ui-d"
                    aria-label="Eliminar transferencia"
                    onClick={() => eliminarTransferencia(t)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )
            })
        ) : (
          <div className="ui-empty">Aún no hay transferencias.</div>
        )}
      </div>

      {edit && (
        <Modal
          title={isNew ? 'Nueva cartera' : 'Editar cartera'}
          onClose={() => setEdit(null)}
          position="lower"
        >
          <div className="space-y-3">
            <Field label="Nombre">
              <input
                className={inp}
                value={edit.nombre}
                onChange={e =>
                  setEdit({ ...edit, nombre: e.target.value })
                }
              />
            </Field>

            <Field label="Saldo inicial (antes de los movimientos)">
              <input
                className={inp}
                type="number"
                value={edit.saldoInicial}
                onChange={e =>
                  setEdit({ ...edit, saldoInicial: Number(e.target.value) })
                }
              />
            </Field>

            <label className="flex items-center gap-2 text-sm text-mute">
              <input
                type="checkbox"
                className="accent-[#70d6a5]"
                checked={edit.incluirEnTotal}
                onChange={e =>
                  setEdit({ ...edit, incluirEnTotal: e.target.checked })
                }
              />

              Incluir en balance total
            </label>

            <label className="flex items-start gap-2 text-sm text-mute">
              <input
                type="checkbox"
                className="mt-0.5 accent-[#70d6a5]"
                checked={edit.aplicaGmf}
                onChange={e => setEdit({ ...edit, aplicaGmf: e.target.checked })}
              />
              <span>
                Esta cartera cobra 4×1000 en egresos
                <small className="mt-1 block text-xs">Los egresos nuevos lo aplican por defecto; puedes desactivarlo en cada movimiento.</small>
              </span>
            </label>

            <button
              className={`${btn} w-full justify-center`}
              onClick={save}
            >
              Guardar
            </button>
          </div>
        </Modal>
      )}

      {transferOpen && (
        <TransferModal
          s={s}
          onSave={saveTransfer}
          onClose={() => setTransferOpen(false)}
        />
      )}
    </div>
  )
}

