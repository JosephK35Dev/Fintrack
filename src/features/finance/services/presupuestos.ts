import { supabase } from '../../../supabase'

export type PresupuestoMensual = {
  id: string
  mes: string
  salarioFijo: number
  ahorroObjetivo: number
  carteraAhorroId: string | null
  limitesCategoria: Record<string, number>
  heredadoDe?: string
}

type PresupuestoDB = {
  id: string
  mes: string
  salario_fijo: number | string
  ahorro_objetivo: number | string
  cartera_ahorro_id: string | null
  limites_categoria: Record<string, number> | null
}

const mapPresupuesto = (row: PresupuestoDB): PresupuestoMensual => ({
  id: row.id,
  mes: row.mes,
  salarioFijo: Number(row.salario_fijo),
  ahorroObjetivo: Number(row.ahorro_objetivo),
  carteraAhorroId: row.cartera_ahorro_id,
  limitesCategoria: row.limites_categoria ?? {},
})

export async function getPresupuestoMensual(mes: string): Promise<PresupuestoMensual | null> {
  const monthKey = mes.slice(0, 7)
  const targetDate = `${monthKey}-01`
  const { data, error } = await supabase
    .from('presupuestos_mensuales')
    .select('id, mes, salario_fijo, ahorro_objetivo, cartera_ahorro_id, limites_categoria')
    .eq('mes', targetDate)
    .maybeSingle()

  if (error) throw error
  if (data) return mapPresupuesto(data as PresupuestoDB)

  const { data: previous, error: previousError } = await supabase
    .from('presupuestos_mensuales')
    .select('id, mes, salario_fijo, ahorro_objetivo, cartera_ahorro_id, limites_categoria')
    .lt('mes', targetDate)
    .order('mes', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (previousError) throw previousError
  if (!previous) return null

  const inherited = mapPresupuesto(previous as PresupuestoDB)
  return { ...inherited, id: '', mes: monthKey, heredadoDe: inherited.mes.slice(0, 7) }
}

export async function savePresupuestoMensual(
  presupuesto: Omit<PresupuestoMensual, 'id'> & { id?: string }
): Promise<PresupuestoMensual> {
  const values = {
    mes: `${presupuesto.mes.slice(0, 7)}-01`,
    salario_fijo: presupuesto.salarioFijo,
    ahorro_objetivo: presupuesto.ahorroObjetivo,
    cartera_ahorro_id: presupuesto.carteraAhorroId,
    limites_categoria: presupuesto.limitesCategoria,
  }

  const query = presupuesto.id
    ? supabase.from('presupuestos_mensuales').update(values).eq('id', presupuesto.id)
    : supabase.from('presupuestos_mensuales').insert(values)

  const { data, error } = await query
    .select('id, mes, salario_fijo, ahorro_objetivo, cartera_ahorro_id, limites_categoria')
    .single()

  if (error) throw error
  return mapPresupuesto(data as PresupuestoDB)
}
