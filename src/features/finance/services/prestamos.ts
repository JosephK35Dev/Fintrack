import { supabase } from '../../../supabase'
import type { AbonoPrestamo, Prestamo } from '../../../lib'

type PrestamoDB = {
  id: string
  persona: string
  monto: number | string
  fecha: string
  cartera_id: string
  nota: string | null
}

type AbonoDB = {
  id: string
  prestamo_id: string
  monto: number | string
  fecha: string
  cartera_id: string
}

export async function getPrestamos(): Promise<Prestamo[]> {
  const [loansResult, paymentsResult] = await Promise.all([
    supabase.from('prestamos').select('id, persona, monto, fecha, cartera_id, nota').order('fecha', { ascending: false }),
    supabase.from('abonos_prestamos').select('id, prestamo_id, monto, fecha, cartera_id').order('fecha', { ascending: false }),
  ])
  if (loansResult.error) throw loansResult.error
  if (paymentsResult.error) throw paymentsResult.error
  const payments = (paymentsResult.data ?? []) as AbonoDB[]
  return ((loansResult.data ?? []) as PrestamoDB[]).map(row => ({
    id: row.id,
    persona: row.persona,
    monto: Number(row.monto),
    fecha: row.fecha,
    carteraId: row.cartera_id,
    nota: row.nota,
    abonos: payments.filter(payment => payment.prestamo_id === row.id).map(payment => ({
      id: payment.id,
      prestamoId: payment.prestamo_id,
      monto: Number(payment.monto),
      fecha: payment.fecha,
      carteraId: payment.cartera_id,
    })),
  }))
}

export async function createPrestamo(input: {
  persona: string
  monto: number
  fecha: string
  carteraId: string
  nota: string | null
}): Promise<void> {
  const { error } = await supabase.rpc('registrar_prestamo', {
    p_persona: input.persona,
    p_monto: input.monto,
    p_fecha: input.fecha,
    p_cartera_id: input.carteraId,
    p_nota: input.nota,
  })
  if (error) throw error
}

export async function abonarPrestamo(input: {
  prestamoId: string
  monto: number
  fecha: string
  carteraId: string
}): Promise<void> {
  const { error } = await supabase.rpc('abonar_prestamo', {
    p_prestamo_id: input.prestamoId,
    p_monto: input.monto,
    p_fecha: input.fecha,
    p_cartera_id: input.carteraId,
  })
  if (error) throw error
}
