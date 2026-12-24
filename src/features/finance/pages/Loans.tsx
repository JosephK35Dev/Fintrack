import { useEffect, useMemo, useState } from 'react'
import { Check, CircleDollarSign, HandCoins, Plus, Wallet } from 'lucide-react'
import type { Prestamo, Store } from '../../../lib'
import { money } from '../../../lib'
import { btn, btnGhost, Card, Empty, Field, inp, Modal, Title } from '../../../shared/ui'
import { abonarPrestamo, createPrestamo, getPrestamos } from '../services/prestamos'

const todayISO = () => {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
const formatDate = (value: string) => new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' }).format(new Date(`${value.slice(0, 10)}T12:00:00`))
const paidAmount = (loan: Prestamo) => loan.abonos.reduce((sum, payment) => sum + payment.monto, 0)
const outstanding = (loan: Prestamo) => Math.max(0, loan.monto - paidAmount(loan))

type LoanForm = { persona: string; monto: number; fecha: string; carteraId: string; nota: string }
type PaymentForm = { monto: number; fecha: string; carteraId: string }

function LoanModal({ carts, onClose, onSave }: { carts: Store['carts']; onClose: () => void; onSave: (form: LoanForm) => Promise<void> }) {
  const [form, setForm] = useState<LoanForm>({ persona: '', monto: 0, fecha: todayISO(), carteraId: carts[0]?.id ?? '', nota: '' })
  const [saving, setSaving] = useState(false)
  const valid = form.persona.trim() && form.monto > 0 && form.fecha && form.carteraId
  const submit = async () => {
    if (!valid || saving) return
    setSaving(true)
    try { await onSave(form) } finally { setSaving(false) }
  }
  return <Modal title="Registrar préstamo" onClose={onClose} position="lower">
    <div className="space-y-4">
      <Field label="¿A quién le prestaste?"><input autoFocus className={inp} value={form.persona} onChange={event => setForm({ ...form, persona: event.target.value })} placeholder="Nombre de la persona" /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Monto prestado"><input className={inp} type="number" min="1" step="1000" inputMode="numeric" value={form.monto || ''} onChange={event => setForm({ ...form, monto: Math.max(0, Number(event.target.value)) })} placeholder="0" /></Field>
        <Field label="Fecha del préstamo"><input className={inp} type="date" value={form.fecha} onChange={event => setForm({ ...form, fecha: event.target.value })} /></Field>
      </div>
      <Field label="Cartera desde la que prestaste"><select className={inp} value={form.carteraId} onChange={event => setForm({ ...form, carteraId: event.target.value })}>{carts.map(wallet => <option key={wallet.id} value={wallet.id}>{wallet.nombre}</option>)}</select></Field>
      <Field label="Nota (opcional)"><textarea className={`${inp} min-h-20 resize-y`} value={form.nota} onChange={event => setForm({ ...form, nota: event.target.value })} placeholder="Detalle adicional" /></Field>
      <p className="text-xs leading-relaxed text-mute">El monto reduce el saldo disponible de la cartera y queda como dinero por cobrar, no como gasto.</p>
      <button type="button" disabled={!valid || saving} className={`${btn} w-full justify-center`} onClick={() => void submit()}>{saving ? 'Guardando…' : 'Guardar préstamo'}</button>
    </div>
  </Modal>
}

function PaymentModal({ loan, carts, onClose, onSave }: { loan: Prestamo; carts: Store['carts']; onClose: () => void; onSave: (form: PaymentForm) => Promise<void> }) {
  const remaining = outstanding(loan)
  const [form, setForm] = useState<PaymentForm>({ monto: remaining, fecha: todayISO(), carteraId: carts[0]?.id ?? '' })
  const [saving, setSaving] = useState(false)
  const valid = form.monto > 0 && form.monto <= remaining && form.fecha && form.carteraId
  const submit = async () => {
    if (!valid || saving) return
    setSaving(true)
    try { await onSave(form) } finally { setSaving(false) }
  }
  return <Modal title={`Abono de ${loan.persona}`} onClose={onClose} position="lower">
    <div className="space-y-4">
      <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"><span className="text-xs text-mute">Saldo pendiente</span><b className="mt-1 block text-lg tabular-nums">{money(remaining)}</b></div>
      <Field label="Monto del abono"><input className={inp} type="number" min="1" max={remaining} step="1000" inputMode="numeric" value={form.monto || ''} onChange={event => setForm({ ...form, monto: Math.max(0, Number(event.target.value)) })} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Fecha del pago"><input className={inp} type="date" value={form.fecha} onChange={event => setForm({ ...form, fecha: event.target.value })} /></Field>
        <Field label="Cartera que recibió el dinero"><select className={inp} value={form.carteraId} onChange={event => setForm({ ...form, carteraId: event.target.value })}>{carts.map(wallet => <option key={wallet.id} value={wallet.id}>{wallet.nombre}</option>)}</select></Field>
      </div>
      <button type="button" disabled={!valid || saving} className={`${btn} w-full justify-center`} onClick={() => void submit()}>{saving ? 'Guardando…' : 'Registrar abono'}</button>
    </div>
  </Modal>
}

export function Loans({ s }: { s: Store }) {
  const [loans, setLoans] = useState<Prestamo[]>(s.prestamos)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [paymentLoan, setPaymentLoan] = useState<Prestamo | null>(null)

  const refresh = async () => {
    const items = await getPrestamos()
    s.setPrestamos(items)
    setLoans(items)
  }
  useEffect(() => {
    let alive = true
    getPrestamos().then(items => {
      if (!alive) return
      s.setPrestamos(items)
      setLoans(items)
      setLoadError(false)
    }).catch(error => {
      console.error('No se pudieron cargar los préstamos:', error)
      if (alive) setLoadError(true)
    }).finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  const totalDue = useMemo(() => loans.reduce((sum, loan) => sum + outstanding(loan), 0), [loans])
  const activeCount = loans.filter(loan => outstanding(loan) > 0).length
  const saveLoan = async (form: LoanForm) => {
    try {
      if (form.monto > s.saldo(form.carteraId)) {
        s.showAlert({ title: 'Saldo insuficiente', message: 'La cartera seleccionada no tiene saldo suficiente para este préstamo.', variant: 'warning', confirmText: 'Entendido' })
        return
      }
      await createPrestamo({ ...form, persona: form.persona.trim(), nota: form.nota.trim() || null })
      await refresh()
      setNewOpen(false)
    } catch (error) {
      console.error('No se pudo guardar el préstamo:', error)
      s.showAlert({ title: 'No se pudo guardar el préstamo', message: 'Revisa la conexión y confirma que aplicaste supabase/prestamos.sql.', variant: 'danger', confirmText: 'Entendido' })
    }
  }
  const savePayment = async (form: PaymentForm) => {
    if (!paymentLoan) return
    try {
      await abonarPrestamo({ prestamoId: paymentLoan.id, ...form })
      await refresh()
      setPaymentLoan(null)
    } catch (error) {
      console.error('No se pudo guardar el abono:', error)
      s.showAlert({ title: 'No se pudo registrar el abono', message: 'El pago puede superar el saldo pendiente o la base de datos todavía no tiene las tablas de préstamos.', variant: 'warning', confirmText: 'Entendido' })
    }
  }

  return <div className="ui-screen app-view space-y-5">
    <Title right={<button type="button" onClick={() => setNewOpen(true)} disabled={!s.carts.length} className={btn}><Plus size={16} />Registrar préstamo</button>}>Préstamos</Title>
    <section className="grid gap-3 sm:grid-cols-2">
      <Card className="flex items-center gap-4"><span className="grid h-10 w-10 place-items-center rounded-xl border border-brand/20 bg-brand/[0.08] text-brand"><CircleDollarSign size={20} /></span><div><p className="text-xs text-mute">Total por cobrar</p><b className="mt-1 block text-xl tabular-nums">{money(totalDue)}</b></div></Card>
      <Card className="flex items-center gap-4"><span className="grid h-10 w-10 place-items-center rounded-xl border border-[#f5b85c]/20 bg-[#f5b85c]/[0.08] text-[#f5b85c]"><HandCoins size={20} /></span><div><p className="text-xs text-mute">Préstamos pendientes</p><b className="mt-1 block text-xl tabular-nums">{activeCount}</b></div></Card>
    </section>
    {loadError ? <Card><Empty t="No se pudo cargar Préstamos. Aplica primero el archivo supabase/prestamos.sql en Supabase y vuelve a abrir esta pantalla." icon={<HandCoins size={20} />} /></Card> : loading ? <Card><p className="text-sm text-mute">Cargando préstamos…</p></Card> : loans.length === 0 ? <Card><Empty t="Aún no tienes préstamos registrados. Cuando prestes dinero, regístralo aquí para llevar el saldo por cobrar sin afectar tus gastos." icon={<HandCoins size={20} />} /></Card> : <div className="space-y-3">{loans.map(loan => {
      const repaid = paidAmount(loan)
      const due = outstanding(loan)
      const wallet = s.carts.find(item => item.id === loan.carteraId)?.nombre ?? 'Cartera eliminada'
      return <Card key={loan.id} className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="text-base font-semibold">{loan.persona}</h3><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${due > 0 ? 'bg-[#f5b85c]/10 text-[#f5b85c]' : 'bg-brand/10 text-brand'}`}>{due > 0 ? repaid ? 'Abono parcial' : 'Pendiente' : 'Pagado'}</span></div><p className="mt-1 text-xs text-mute">Prestado el {formatDate(loan.fecha)} · salió de {wallet}</p>{loan.nota && <p className="mt-2 text-sm text-mute">{loan.nota}</p>}</div>
          <div className="sm:text-right"><p className="text-xs text-mute">Pendiente</p><b className="text-lg tabular-nums">{money(due)}</b><p className="text-[11px] text-mute">de {money(loan.monto)}</p></div>
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${loan.monto > 0 ? Math.min(100, repaid / loan.monto * 100) : 0}%` }} /></div>
        {loan.abonos.length > 0 && <div className="mt-4 space-y-2 border-t border-white/[0.07] pt-3">{loan.abonos.map(payment => <div key={payment.id} className="flex items-center justify-between gap-3 text-xs"><span className="flex items-center gap-2 text-mute"><Check size={13} className="text-brand" />Abono · {formatDate(payment.fecha)} · {s.carts.find(item => item.id === payment.carteraId)?.nombre ?? 'Cartera'}</span><b className="tabular-nums text-brand">{money(payment.monto)}</b></div>)}</div>}
        {due > 0 && <div className="mt-4 flex justify-end"><button type="button" onClick={() => setPaymentLoan(loan)} className={btnGhost}><Wallet size={15} />Registrar abono</button></div>}
      </Card>
    })}</div>}
    <p className="text-[11px] leading-relaxed text-mute">Los préstamos pendientes se descuentan del saldo disponible de la cartera donde entregaste el dinero. Los abonos aumentan la cartera que recibe el pago. Capital prestado y devuelto no se registran como gasto o ingreso.</p>
    {newOpen && <LoanModal carts={s.carts} onClose={() => setNewOpen(false)} onSave={saveLoan} />}
    {paymentLoan && <PaymentModal loan={paymentLoan} carts={s.carts} onClose={() => setPaymentLoan(null)} onSave={savePayment} />}
  </div>
}
