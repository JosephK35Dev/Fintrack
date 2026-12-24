import { supabase } from '../../../supabase'

export type FrecuenciaRecurrente = 'semanal' | 'quincenal' | 'mensual'

export type CategoriaRecurrente = {
  id: string
  nombre: string
}

export type GastoRecurrente = {
  id: string
  descripcion: string
  monto: number
  categoriaId: string
  carteraId: string | null
  frecuencia: FrecuenciaRecurrente
  proximaFecha: string
  diaMes: number
  gmfAplicado: boolean
  activo: boolean
}

type GastoRecurrenteDB = {
  id: string
  descripcion: string
  monto: number | string
  categoria_id: string
  cartera_id: string | null
  frecuencia: FrecuenciaRecurrente
  proxima_fecha: string
  dia_mes: number
  gmf_aplicado: boolean
  activo: boolean
}

const columns = 'id, descripcion, monto, categoria_id, cartera_id, frecuencia, proxima_fecha, dia_mes, gmf_aplicado, activo'

const mapGasto = (row: GastoRecurrenteDB): GastoRecurrente => ({
  id: row.id,
  descripcion: row.descripcion,
  monto: Number(row.monto),
  categoriaId: row.categoria_id,
  carteraId: row.cartera_id,
  frecuencia: row.frecuencia,
  proximaFecha: row.proxima_fecha,
  diaMes: row.dia_mes,
  gmfAplicado: row.gmf_aplicado,
  activo: row.activo,
})

export async function getCategoriasRecurrentes(): Promise<CategoriaRecurrente[]> {
  const { data, error } = await supabase
    .from('categorias')
    .select('id, nombre')
    .order('nombre')

  if (error) throw error
  return data ?? []
}

export async function getGastosRecurrentes(): Promise<GastoRecurrente[]> {
  const { data, error } = await supabase
    .from('gastos_recurrentes')
    .select(columns)
    .order('activo', { ascending: false })
    .order('proxima_fecha')

  if (error) throw error
  return (data ?? []).map(row => mapGasto(row as GastoRecurrenteDB))
}

export async function saveGastoRecurrente(
  gasto: Omit<GastoRecurrente, 'id'> & { id?: string }
): Promise<GastoRecurrente> {
  const values = {
    descripcion: gasto.descripcion.trim(),
    monto: gasto.monto,
    categoria_id: gasto.categoriaId,
    cartera_id: gasto.carteraId,
    frecuencia: gasto.frecuencia,
    proxima_fecha: gasto.proximaFecha,
    dia_mes: Number(gasto.proximaFecha.slice(8, 10)),
    gmf_aplicado: gasto.gmfAplicado,
    activo: gasto.activo,
  }

  const query = gasto.id
    ? supabase.from('gastos_recurrentes').update(values).eq('id', gasto.id)
    : supabase.from('gastos_recurrentes').insert(values)

  const { data, error } = await query.select(columns).single()
  if (error) throw error
  return mapGasto(data as GastoRecurrenteDB)
}

export async function setGastoRecurrenteActivo(id: string, activo: boolean): Promise<void> {
  const { error } = await supabase
    .from('gastos_recurrentes')
    .update({ activo, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw error
}

export async function confirmarGastoRecurrente(id: string): Promise<void> {
  const { error } = await supabase.rpc('confirmar_gasto_recurrente', {
    p_gasto_recurrente_id: id,
  })
  if (error) throw error
}
