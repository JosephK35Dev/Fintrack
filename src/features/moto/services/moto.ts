import { supabase } from '../../../supabase'
import type { MotoInfo } from '../../../lib'

type MotoRow = {
  id: number
  nombre: string
  marca: string
  modelo: string
  anio: number
  kilometraje_actual: number | string
  imagen_url: string | null
  ultimo_cambio_aceite: number | string | null
  fecha_ultimo_cambio_aceite: string | null
  notas: string | null
  created_at: string
}

const storedImagePath = (value: string | null | undefined): string | null => {
  if (!value) return null
  if (!/^https?:\/\//i.test(value)) return value

  try {
    const url = new URL(value)
    const match = url.pathname.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/moto\/(.+)$/)
    return match?.[1] ? decodeURIComponent(match[1]) : null
  } catch {
    return null
  }
}

const getMotoImageUrl = async (path: string): Promise<string> => {
  const { data, error } = await supabase.storage
    .from('moto')
    .createSignedUrl(path, 60 * 60)

  if (!error && data.signedUrl) return data.signedUrl
  return supabase.storage.from('moto').getPublicUrl(path).data.publicUrl
}

const resolveMotoImage = async (value: string | null): Promise<string | undefined> => {
  if (!value) return undefined
  let path = storedImagePath(value)
  if (!path) return value

  if (path === 'principal') {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const ownerPath = `${user.id}/principal`
      const { error: existingError } = await supabase.storage
        .from('moto')
        .createSignedUrl(ownerPath, 60)

      if (!existingError) {
        path = ownerPath
      } else {
        const { error: moveError } = await supabase.storage
          .from('moto')
          .move('principal', ownerPath)
        if (!moveError) path = ownerPath
      }

      if (path === ownerPath) {
        const { error } = await supabase
          .from('moto')
          .update({ imagen_url: ownerPath })
          .eq('id', 1)
        if (error) throw error
      }
    }
  }

  return getMotoImageUrl(path)
}

const toMoto = async (row: MotoRow): Promise<MotoInfo> => ({
  id: row.id,
  nombre: row.nombre,
  marca: row.marca,
  modelo: row.modelo,
  anio: Number(row.anio),
  kilometrajeActual: Number(row.kilometraje_actual),
  imagenUrl: await resolveMotoImage(row.imagen_url),
  ultimoCambioAceite: row.ultimo_cambio_aceite == null
    ? undefined
    : Number(row.ultimo_cambio_aceite),
  fechaUltimoCambioAceite: row.fecha_ultimo_cambio_aceite ?? undefined,
  notas: row.notas ?? undefined,
  created_at: row.created_at,
})

export async function getMoto(): Promise<MotoInfo | null> {
  const { data, error } = await supabase
    .from('moto')
    .select('*')
    .eq('id', 1)
    .maybeSingle()

  if (error) throw error
  return data ? await toMoto(data as MotoRow) : null
}

export async function saveMoto(
  moto: Omit<MotoInfo, 'created_at'>
): Promise<MotoInfo> {
  const { data, error } = await supabase
    .from('moto')
    .upsert({
      id: 1,
      nombre: moto.nombre.trim(),
      marca: moto.marca.trim(),
      modelo: moto.modelo.trim(),
      anio: moto.anio,
      kilometraje_actual: moto.kilometrajeActual,
      imagen_url: storedImagePath(moto.imagenUrl?.trim()) || null,
      ultimo_cambio_aceite: moto.ultimoCambioAceite ?? null,
      fecha_ultimo_cambio_aceite: moto.fechaUltimoCambioAceite || null,
      notas: moto.notas?.trim() || null,
    })
    .select()
    .single()

  if (error) throw error
  return await toMoto(data as MotoRow)
}

export async function uploadMotoImage(file: File): Promise<string> {
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError) throw userError
  if (!user) throw new Error('Inicia sesión para subir la imagen de la moto.')

  const path = `${user.id}/principal`
  const { error } = await supabase.storage
    .from('moto')
    .upload(path, file, {
      cacheControl: '0',
      contentType: file.type,
      upsert: true,
    })

  if (error) throw error

  return getMotoImageUrl(path)
}

export async function updateMotoImage(imagenUrl: string): Promise<MotoInfo> {
  const path = storedImagePath(imagenUrl)
  if (!path) throw new Error('La ruta de la imagen no es válida.')

  const { data, error } = await supabase
    .from('moto')
    .update({ imagen_url: path })
    .eq('id', 1)
    .select()
    .single()

  if (error) throw error
  return await toMoto(data as MotoRow)
}
