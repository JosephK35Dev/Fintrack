import { supabase } from '../../../supabase'

export type CuotaTarjeta = {
  id: string
  numero: number
  monto: number
  fechaVencimiento: string
  pagadaEn: string | null
}

export type CompraTarjeta = {
  id: string
  descripcion: string
  tarjeta: string
  montoTotal: number
  cantidadCuotas: number
  fechaCompra: string
  primeraFechaPago: string
  categoriaId: string
  carteraId: string
  gmfAplicado: boolean
  cuotas: CuotaTarjeta[]
}

export type ConfigTarjeta = {
  diaCorte: number
  diaPago: number
  diasAviso: number
  horaAviso: string
}

export const CONFIG_TARJETA_INICIAL: ConfigTarjeta = {
  diaCorte: 13,
  diaPago: 2,
  diasAviso: 2,
  horaAviso: '12:00',
}

export function estimarPrimerVencimiento(fechaCompra: string, config: ConfigTarjeta): string {
  const [year, month, day] = fechaCompra.slice(0, 10).split('-').map(Number)
  const monthOffset = day <= config.diaCorte ? 1 : 2
  const targetMonth = new Date(year, month - 1 + monthOffset, 1, 12)
  const lastDay = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0).getDate()
  const due = new Date(targetMonth.getFullYear(), targetMonth.getMonth(), Math.min(config.diaPago, lastDay), 12)
  return `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, '0')}-${String(due.getDate()).padStart(2, '0')}`
}

type ConfigDB = { dia_corte: number; dia_pago: number; dias_aviso: number; hora_aviso: string }

export async function getConfigTarjeta(): Promise<ConfigTarjeta | null> {
  const { data, error } = await supabase
    .from('config_tarjeta_credito')
    .select('dia_corte, dia_pago, dias_aviso, hora_aviso')
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const row = data as ConfigDB
  return { diaCorte: row.dia_corte, diaPago: row.dia_pago, diasAviso: row.dias_aviso, horaAviso: row.hora_aviso.slice(0, 5) }
}

export async function saveConfigTarjeta(config: ConfigTarjeta): Promise<void> {
  const { error } = await supabase.from('config_tarjeta_credito').upsert({
    dia_corte: config.diaCorte,
    dia_pago: config.diaPago,
    dias_aviso: config.diasAviso,
    hora_aviso: '12:00',
  }, { onConflict: 'user_id' })
  if (error) throw error
}

type CompraDB = {
  id: string
  descripcion: string
  tarjeta: string
  monto_total: number | string
  cantidad_cuotas: number
  fecha_compra: string
  primera_fecha_pago: string
  categoria_id: string
  cartera_id: string
  gmf_aplicado: boolean
}
type CuotaDB = { id: string; compra_id: string; numero: number; monto: number | string; fecha_vencimiento: string; pagada_en: string | null }

export async function getComprasTarjeta(): Promise<CompraTarjeta[]> {
  const [purchasesResult, installmentsResult] = await Promise.all([
    supabase.from('compras_tarjeta').select('id, descripcion, tarjeta, monto_total, cantidad_cuotas, fecha_compra, primera_fecha_pago, categoria_id, cartera_id, gmf_aplicado').order('fecha_compra', { ascending: false }),
    supabase.from('cuotas_tarjeta').select('id, compra_id, numero, monto, fecha_vencimiento, pagada_en').order('fecha_vencimiento'),
  ])
  if (purchasesResult.error) throw purchasesResult.error
  if (installmentsResult.error) throw installmentsResult.error
  const installments = (installmentsResult.data ?? []) as CuotaDB[]
  return ((purchasesResult.data ?? []) as CompraDB[]).map(row => ({
    id: row.id,
    descripcion: row.descripcion,
    tarjeta: row.tarjeta,
    montoTotal: Number(row.monto_total),
    cantidadCuotas: row.cantidad_cuotas,
    fechaCompra: row.fecha_compra,
    primeraFechaPago: row.primera_fecha_pago,
    categoriaId: row.categoria_id,
    carteraId: row.cartera_id,
    gmfAplicado: row.gmf_aplicado,
    cuotas: installments.filter(item => item.compra_id === row.id).map(item => ({
      id: item.id,
      numero: item.numero,
      monto: Number(item.monto),
      fechaVencimiento: item.fecha_vencimiento,
      pagadaEn: item.pagada_en,
    })),
  }))
}

export async function createCompraTarjeta(input: {
  descripcion: string
  tarjeta: string
  montoTotal: number
  cantidadCuotas: number
  fechaCompra: string
  primeraFechaPago: string
  categoriaId: string
  carteraId: string
  gmfAplicado: boolean
}): Promise<void> {
  const { error } = await supabase.rpc('crear_compra_tarjeta', {
    p_descripcion: input.descripcion,
    p_tarjeta: input.tarjeta,
    p_monto_total: input.montoTotal,
    p_cantidad_cuotas: input.cantidadCuotas,
    p_fecha_compra: input.fechaCompra,
    p_primera_fecha_pago: input.primeraFechaPago,
    p_categoria_id: input.categoriaId,
    p_cartera_id: input.carteraId,
    p_gmf_aplicado: input.gmfAplicado,
  })
  if (error) throw error
}

export async function confirmCuotaTarjeta(id: string): Promise<void> {
  const { error } = await supabase.rpc('confirmar_cuota_tarjeta', { p_cuota_id: id })
  if (error) throw error
}
