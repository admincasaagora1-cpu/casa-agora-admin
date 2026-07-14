'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { logAudit } from '@/lib/audit'
import { encrypt, decrypt } from '@/lib/crypto'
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

export async function login(formData: FormData) {
  const supabase = await createClient()
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error(error.message)

  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    await logAudit({
      action: 'login',
      entity: 'user',
      entityId: user.id,
      entityName: user.email,
    })
  }

  redirect('/admin/dashboard')
}

export async function logout() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    await logAudit({
      action: 'logout',
      entity: 'user',
      entityId: user.id,
      entityName: user.email,
    })
  }
  await supabase.auth.signOut()
  redirect('/login')
}

function generatePassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#'
  let pwd = ''
  for (let i = 0; i < 12; i++) {
    pwd += chars[Math.floor(Math.random() * chars.length)]
  }
  return pwd
}

export async function createUser(formData: FormData) {
  await requireAdmin()

  const email = formData.get('email') as string
  const fullName = formData.get('full_name') as string
  const role = formData.get('role') as UserRole
  const password = generatePassword()

  const adminClient = createAdminClient()

  const { data: authUser, error } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  })

  if (error) throw new Error(error.message)

  const { error: profileError } = await (adminClient
    .from('profiles') as any)
    .update({ full_name: fullName, role })
    .eq('id', authUser.user.id)

  if (profileError) throw new Error(profileError.message)

  const encryptedPassword = encrypt(password)
  await (adminClient.from('encrypted_passwords') as any).insert({
    user_id: authUser.user.id,
    encrypted_password: encryptedPassword,
  })

  const { data: { user } } = await createClient().then(s => s.auth.getUser())
  if (user) {
    await logAudit({
      action: 'create',
      entity: 'user',
      entityId: authUser.user.id,
      entityName: email,
      changes: { role, full_name: fullName } as any,
    })
  }

  revalidatePath('/admin/usuarios')
  return { email, password, fullName }
}

export async function getPassword(userId: string) {
  await requireAdmin()
  const supabase = await createClient()

  const { data: raw } = await (supabase
    .from('encrypted_passwords') as any)
    .select('encrypted_password')
    .eq('user_id', userId)
    .single()

  const result = raw as { encrypted_password: string } | null
  if (!result) return null
  return decrypt(result.encrypted_password)
}

export async function updateUser(userId: string, formData: FormData) {
  await requireAdmin()

  const supabase = await createClient()
  const { data: { user: currentUser } } = await supabase.auth.getUser()
  const fullName = formData.get('full_name') as string
  const role = formData.get('role') as UserRole
  const active = formData.get('active') === 'on'

  const { data: rawBefore } = await (supabase
    .from('profiles') as any)
    .select('*')
    .eq('id', userId)
    .single()

  const before = rawBefore as Record<string, unknown> | null

  const { error } = await (supabase
    .from('profiles') as any)
    .update({ full_name: fullName, role, active })
    .eq('id', userId)

  if (error) throw new Error(error.message)

  if (currentUser) {
    await logAudit({
      action: 'update',
      entity: 'user',
      entityId: userId,
      entityName: fullName,
      changes: diffFieldsAny(before, { full_name: fullName, role, active }),
    })
  }

  revalidatePath('/admin/usuarios')
}

export async function updateUserEmail(userId: string, formData: FormData) {
  await requireAdmin()

  const newEmail = formData.get('email') as string
  if (!newEmail) throw new Error('Email requerido')

  const adminClient = createAdminClient()
  const { error } = await adminClient.auth.admin.updateUserById(userId, { email: newEmail })
  if (error) throw new Error(error.message)

  revalidatePath('/admin/usuarios')
  return { email: newEmail }
}

export async function deleteUser(userId: string, formData: FormData) {
  await requireAdmin()

  const supabase = await createClient()
  const adminClient = createAdminClient()
  const { data: { user: currentUser } } = await supabase.auth.getUser()

  const { data: rawProfile } = await (supabase
    .from('profiles') as any)
    .select('full_name')
    .eq('id', userId)
    .single()

  const profile = rawProfile as { full_name: string } | null

  await (supabase.from('encrypted_passwords') as any).delete().eq('user_id', userId)
  await (supabase.from('profiles') as any).delete().eq('id', userId)

  const { error } = await adminClient.auth.admin.deleteUser(userId)
  if (error) throw new Error(error.message)

  if (currentUser) {
    await logAudit({
      action: 'delete',
      entity: 'user',
      entityId: userId,
      entityName: profile?.full_name || userId,
    })
  }

  revalidatePath('/admin/usuarios')
}

export async function resetUserPassword(userId: string) {
  await requireAdmin()

  const supabase = await createClient()
  const adminClient = createAdminClient()
  const newPassword = generatePassword()

  await adminClient.auth.admin.updateUserById(userId, { password: newPassword })

  const encryptedPassword = encrypt(newPassword)
  await (adminClient
    .from('encrypted_passwords') as any)
    .upsert({ user_id: userId, encrypted_password: encryptedPassword })

  return { password: newPassword }
}

function diffFieldsAny(before: any, after: any): any {
  const diff: Record<string, { old: any; new: any }> = {}
  for (const key of Object.keys(after)) {
    if (JSON.stringify(before?.[key]) !== JSON.stringify(after[key])) {
      diff[key] = { old: before?.[key] ?? null, new: after[key] }
    }
  }
  return diff
}
