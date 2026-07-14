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

export async function saveConfig(formData: FormData) {
  const supabase = await requireAdmin()

  const entries = [
    ['audit_retention_days', parseInt(formData.get('audit_retention_days') as string) || 90],
    ['business_name', formData.get('business_name') as string],
    ['currency', formData.get('currency') as string],
  ]

  for (const [key, value] of entries) {
    await (supabase.from('system_config') as any).upsert(
      { key, value: JSON.parse(JSON.stringify(value)), description: null },
      { onConflict: 'key' }
    )
  }

  await logAudit({
    action: 'update',
    entity: 'system_config',
    entityId: 'config',
    entityName: 'Configuración del sistema',
    changes: entries.reduce((acc, [k, v]) => ({ ...acc, [k]: v }), {}),
  })

  revalidatePath('/admin/configuracion')
}
