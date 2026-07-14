'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { logAudit, diffFields } from '@/lib/audit'
import type { UserRole } from '@/types/database'

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')
  const { data: raw } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  const profile = raw as { role: string } | null
  if (profile?.role !== 'admin') throw new Error('No autorizado')
  return supabase
}

export async function getUsers() {
  await requireAdmin()
  const supabase = await createClient()

  const { data: profiles } = await (supabase
    .from('profiles') as any)
    .select('id, full_name, role, active, created_at')
    .order('created_at', { ascending: false })

  return (profiles ?? []) as Array<{ id: string; full_name: string | null; role: string; active: boolean; created_at: string }>
}

export async function getUser(userId: string) {
  await requireAdmin()
  const supabase = await createClient()

  const { data } = await (supabase
    .from('profiles') as any)
    .select('*')
    .eq('id', userId)
    .single()

  return data as Record<string, unknown> | null
}

export async function updateUser(userId: string, formData: FormData) {
  const supabase = await requireAdmin()
  const fullName = formData.get('full_name') as string
  const role = formData.get('role') as UserRole
  const active = formData.get('active') === 'true'

  const { data: rawBefore } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  const before = rawBefore as Record<string, unknown> | null
  const changes = { full_name: fullName, role, active }

  const { error } = await (supabase
    .from('profiles') as any)
    .update(changes)
    .eq('id', userId)

  if (error) throw new Error(error.message)

  await logAudit({
    action: 'update',
    entity: 'user',
    entityId: userId,
    entityName: fullName,
    changes: diffFields(before || {} as Record<string, unknown>, changes, ['full_name', 'role', 'active']),
  })

  revalidatePath('/admin/usuarios')
}
