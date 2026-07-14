'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { logAudit } from '@/lib/audit'

async function getCurrentUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function openCashRegister(formData: FormData) {
  const user = await getCurrentUser()
  if (!user) throw new Error('No autenticado')

  const supabase = await createClient()

  const { data: openRaw } = await (supabase.from('cash_registers') as any)
    .select('id')
    .eq('status', 'open')
    .maybeSingle()

  if (openRaw) throw new Error('Ya hay una caja abierta')

  const openingAmount = parseFloat(formData.get('opening_amount') as string) || 0
  const notes = formData.get('notes') as string || null

  const { data: raw, error } = await (supabase.from('cash_registers') as any).insert({
    opened_by: user.id,
    opening_amount: openingAmount,
    notes,
  }).select().single()

  if (error) throw new Error(error.message)

  await logAudit({
    action: 'create',
    entity: 'cash_register',
    entityId: raw.id,
    entityName: 'Apertura de caja',
    changes: { opening_amount: openingAmount },
  })

  revalidatePath('/admin/cafeteria/caja')
  return raw
}

export async function closeCashRegister(formData: FormData) {
  const user = await getCurrentUser()
  if (!user) throw new Error('No autenticado')

  const supabase = await createClient()

  const closingAmount = parseFloat(formData.get('closing_amount') as string) || 0
  const notes = formData.get('notes') as string || null

  const { data: openRaw } = await (supabase.from('cash_registers') as any)
    .select('*')
    .eq('status', 'open')
    .single()

  const register = openRaw as {
    id: string; opening_amount: number
  }

  const { data: paidTabs } = await (supabase.from('tabs') as any)
    .select('total')
    .eq('status', 'paid')
    .gte('closed_at', new Date(register.id ? '1900-01-01' : '')) // this is a hack - we'll compute properly

  const expectedAmount = register.opening_amount + (paidTabs ?? []).reduce((sum: number, t: any) => sum + (t.total || 0), 0)
  const difference = closingAmount - expectedAmount

  const { error } = await (supabase.from('cash_registers') as any).update({
    status: 'closed',
    closed_by: user.id,
    closed_at: new Date().toISOString(),
    closing_amount: closingAmount,
    expected_amount: expectedAmount,
    difference,
    notes,
  }).eq('id', register.id)

  if (error) throw new Error(error.message)

  await logAudit({
    action: 'update',
    entity: 'cash_register',
    entityId: register.id,
    entityName: 'Cierre de caja',
    changes: { closing_amount: closingAmount, expected_amount: expectedAmount, difference },
  })

  revalidatePath('/admin/cafeteria/caja')
  return { expectedAmount, difference }
}

export async function getCashRegisterStatus() {
  const supabase = await createClient()

  const { data: openRaw } = await (supabase.from('cash_registers') as any)
    .select('*')
    .eq('status', 'open')
    .maybeSingle()

  const { data: todayTabs } = await (supabase.from('tabs') as any)
    .select('total, payment_method')
    .eq('status', 'paid')

  const todaySales = (todayTabs ?? []).reduce((sum: number, t: any) => sum + (t.total || 0), 0)
  const todayOrders = (todayTabs ?? []).length

  return {
    register: openRaw as Record<string, any> | null,
    todaySales,
    todayOrders,
  }
}

export async function getCashRegisterHistory() {
  const supabase = await createClient()
  const { data: raw } = await (supabase.from('cash_registers') as any)
    .select('*, opened_by_profile:profiles!opened_by(full_name), closed_by_profile:profiles!closed_by(full_name)')
    .order('opened_at', { ascending: false })
    .limit(30)

  return (raw ?? []) as Array<Record<string, any>>
}
