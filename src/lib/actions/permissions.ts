'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function togglePermission(menuItemId: string, role: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')
  const { data: raw } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  const profile = raw as { role: string } | null
  if (profile?.role !== 'admin') throw new Error('No autorizado')

  const { data: rawPerm } = await (supabase
    .from('menu_permissions') as any)
    .select('id, can_view')
    .eq('menu_item_id', menuItemId)
    .eq('role', role)
    .maybeSingle()

  const perm = rawPerm as { id: string; can_view: boolean } | null

  if (perm) {
    await (supabase.from('menu_permissions') as any)
      .update({ can_view: !perm.can_view })
      .eq('id', perm.id)
  } else {
    await (supabase.from('menu_permissions') as any).insert({
      menu_item_id: menuItemId,
      role,
      can_view: true,
      can_create: false,
      can_edit: false,
      can_delete: false,
    })
  }

  revalidatePath('/admin/perfiles')
}
