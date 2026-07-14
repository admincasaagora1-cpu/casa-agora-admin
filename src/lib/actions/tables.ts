'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { logAudit } from '@/lib/audit'

async function requireAccess() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')
  const { data: raw } = await (supabase.from('profiles') as any).select('role').eq('id', user.id).single()
  const profile = raw as { role: string } | null
  if (!profile) throw new Error('No autorizado')
  return supabase
}

export async function getZones() {
  const supabase = await createClient()
  const { data: raw } = await (supabase.from('zones') as any)
    .select('*')
    .order('display_order')
    .order('name')

  return (raw ?? []) as Array<{ id: string; name: string; display_order: number }>
}

export async function getTables() {
  const supabase = await createClient()
  const { data: raw } = await (supabase.from('tables') as any)
    .select('*, zones(name)')
    .order('number')

  return (raw ?? []) as Array<Record<string, any>>
}

export async function createTable(formData: FormData) {
  await requireAccess()

  const supabase = await createClient()
  const table = {
    zone_id: formData.get('zone_id') as string || null,
    number: formData.get('number') as string,
    capacity: parseInt(formData.get('capacity') as string) || 4,
  }

  const { error } = await (supabase.from('tables') as any).insert(table)
  if (error) throw new Error(error.message)

  revalidatePath('/admin/cafeteria/mesas')
}

export async function updateTable(tableId: string, formData: FormData) {
  await requireAccess()

  const supabase = await createClient()
  const updates = {
    zone_id: formData.get('zone_id') as string || null,
    number: formData.get('number') as string,
    capacity: parseInt(formData.get('capacity') as string) || 4,
    active: formData.get('active') !== 'false',
  }

  const { error } = await (supabase.from('tables') as any).update(updates).eq('id', tableId)
  if (error) throw new Error(error.message)

  revalidatePath('/admin/cafeteria/mesas')
}

export async function deleteTable(tableId: string) {
  await requireAccess()
  const supabase = await createClient()
  const { error } = await (supabase.from('tables') as any).delete().eq('id', tableId)
  if (error) throw new Error(error.message)
  revalidatePath('/admin/cafeteria/mesas')
}

export async function createZone(formData: FormData) {
  await requireAccess()

  const supabase = await createClient()
  const name = formData.get('name') as string

  const { error } = await (supabase.from('zones') as any).insert({ name })
  if (error) throw new Error(error.message)

  revalidatePath('/admin/cafeteria/mesas')
}

export async function updateZone(zoneId: string, formData: FormData) {
  await requireAccess()
  const supabase = await createClient()
  const name = formData.get('name') as string
  const { error } = await (supabase.from('zones') as any).update({ name }).eq('id', zoneId)
  if (error) throw new Error(error.message)
  revalidatePath('/admin/cafeteria/mesas')
}

export async function deleteZone(zoneId: string) {
  await requireAccess()
  const supabase = await createClient()
  const { error } = await (supabase.from('zones') as any).delete().eq('id', zoneId)
  if (error) throw new Error(error.message)
  revalidatePath('/admin/cafeteria/mesas')
}

export async function getActiveTabs() {
  const supabase = await createClient()
  const { data: raw } = await (supabase.from('tabs') as any)
    .select('*, tables(number, zone_id, zones(name))')
    .eq('status', 'open')
    .order('opened_at', { ascending: false })

  return (raw ?? []) as Array<Record<string, any>>
}
