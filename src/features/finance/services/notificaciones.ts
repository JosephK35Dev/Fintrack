import { supabase } from '../../../supabase'

export type TipoNotificacion = 'presupuesto' | 'ahorro' | 'recurrente' | 'tarjeta'
export type Notificacion = {
  id: string
  tipo: TipoNotificacion
  titulo: string
  mensaje: string
  creadaEn: string
  leidaEn: string | null
}

type NotificacionDB = {
  id: string
  tipo: TipoNotificacion
  titulo: string
  mensaje: string
  creada_en: string
  leida_en: string | null
}

export type NuevaNotificacion = Pick<Notificacion, 'tipo' | 'titulo' | 'mensaje'> & { clave: string }

export async function getNotificaciones(): Promise<Notificacion[]> {
  const { data, error } = await supabase
    .from('notificaciones')
    .select('id, tipo, titulo, mensaje, creada_en, leida_en')
    .order('creada_en', { ascending: false })
    .limit(60)
  if (error) throw error
  return (data ?? []).map(row => {
    const item = row as NotificacionDB
    return { id: item.id, tipo: item.tipo, titulo: item.titulo, mensaje: item.mensaje, creadaEn: item.creada_en, leidaEn: item.leida_en }
  })
}

export async function createNotifications(items: NuevaNotificacion[]): Promise<void> {
  if (!items.length) return
  const { error } = await supabase.from('notificaciones').upsert(
    items.map(item => ({ clave: item.clave, tipo: item.tipo, titulo: item.titulo, mensaje: item.mensaje })),
    { onConflict: 'user_id,clave', ignoreDuplicates: true }
  )
  if (error) throw error
}

export async function markNotificationRead(id: string): Promise<void> {
  const { error } = await supabase.from('notificaciones').update({ leida_en: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

export async function markAllNotificationsRead(): Promise<void> {
  const { error } = await supabase.from('notificaciones').update({ leida_en: new Date().toISOString() }).is('leida_en', null)
  if (error) throw error
}
