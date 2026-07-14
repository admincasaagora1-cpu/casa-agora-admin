'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { logAudit } from '@/lib/audit'

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')
  const { data: raw } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  const profile = raw as { role: string } | null
  if (profile?.role !== 'admin') throw new Error('No autorizado')
  return supabase
}

export async function getRoles() {
  const supabase = await createClient()
  const { data: raw } = await (supabase.from('roles') as any)
    .select('*')
    .order('name')
  return (raw ?? []) as Array<{ name: string; label: string; description: string | null }>
}

export async function createRole(formData: FormData) {
  await requireAdmin()

  const supabase = await createClient()
  const name = formData.get('name') as string
  const label = formData.get('label') as string
  const description = formData.get('description') as string || null

  const { error } = await (supabase.from('roles') as any).insert({ name, label, description })
  if (error) throw new Error(error.message)

  await logAudit({
      action: 'create', entity: 'role', entityId: name, entityName: label,
      changes: { name, label, description } as any,
    })

  revalidatePath('/admin/roles')
}

export async function updateRole(roleName: string, formData: FormData) {
  await requireAdmin()

  const supabase = await createClient()
  const label = formData.get('label') as string
  const description = formData.get('description') as string || null

  const { data: rawBefore } = await (supabase.from('roles') as any).select('*').eq('name', roleName).single()
  const before = rawBefore as Record<string, unknown> | null

  const { error } = await (supabase.from('roles') as any)
    .update({ label, description })
    .eq('name', roleName)
  if (error) throw new Error(error.message)

  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    await logAudit({
      action: 'update', entity: 'role', entityId: roleName, entityName: label,
      changes: diff(before, { label, description }) as any,
    })
  }

  revalidatePath('/admin/roles')
}

export async function deleteRole(roleName: string) {
  await requireAdmin()

  const supabase = await createClient()

  const { count } = await (supabase.from('profiles') as any)
    .select('*', { count: 'exact', head: true })
    .eq('role', roleName)

  if (count && count > 0) {
    throw new Error(`No se puede eliminar "${roleName}": ${count} usuario(s) tienen este rol asignado`)
  }

  const { data: raw } = await (supabase.from('roles') as any).select('label').eq('name', roleName).single()
  const role = raw as { label: string } | null

  const { error } = await (supabase.from('roles') as any).delete().eq('name', roleName)
  if (error) throw new Error(error.message)

  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    await logAudit({
      action: 'delete', entity: 'role', entityId: roleName, entityName: role?.label ?? roleName,
    })
  }

  revalidatePath('/admin/roles')
}

function diff(before: Record<string, unknown> | null, after: Record<string, unknown>): Record<string, { old: unknown; new: unknown }> {
  const d: Record<string, { old: unknown; new: unknown }> = {}
  for (const key of Object.keys(after)) {
    if (JSON.stringify(before?.[key]) !== JSON.stringify(after[key])) {
      d[key] = { old: before?.[key] ?? null, new: after[key] }
    }
  }
  return d
}
