'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import { logAudit } from '@/lib/audit'

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')
  const { data: raw } = await (supabase.from('profiles') as any).select('role').eq('id', user.id).single()
  const profile = raw as { role: string } | null
  if (!profile || (profile.role !== 'admin' && profile.role !== 'cajero')) throw new Error('No autorizado')
  return supabase
}

export async function getCategories() {
  const supabase = await createClient()
  const { data: raw } = await (supabase.from('product_categories') as any)
    .select('*')
    .order('display_order')
    .order('name')

  return (raw ?? []) as Array<{
    id: string; name: string; icon: string | null
    display_order: number; active: boolean
  }>
}

export async function getProducts(filters?: { category_id?: string; available?: boolean }) {
  const supabase = await createClient()
  let query = (supabase.from('products') as any)
    .select('*, product_categories(name)')
    .order('name')

  if (filters?.category_id) query = query.eq('category_id', filters.category_id)
  if (filters?.available !== undefined) query = query.eq('available', filters.available)

  const { data: raw } = await query
  return (raw ?? []) as Array<Record<string, any>>
}

export async function createProduct(formData: FormData) {
  await requireAdmin()

  const supabase = await createClient()
  const adminClient = createAdminClient()

  const product = {
    category_id: formData.get('category_id') as string,
    name: formData.get('name') as string,
    description: formData.get('description') as string || null,
    price: parseFloat(formData.get('price') as string),
    sku: formData.get('sku') as string || null,
    stock: parseInt(formData.get('stock') as string) || 0,
    stock_alert_threshold: parseInt(formData.get('stock_alert_threshold') as string) || 5,
    available: formData.get('available') !== 'false',
  }

  const { data: raw, error } = await (adminClient.from('products') as any).insert(product).select().single()
  if (error) throw new Error(error.message)

  if (product.stock > 0) {
    await (adminClient.from('stock_movements') as any).insert({
      product_id: raw.id,
      movement_type: 'initial',
      quantity: product.stock,
      stock_before: 0,
      stock_after: product.stock,
      reference_type: 'manual',
      notes: 'Carga inicial de inventario',
    })
  }

  await logAudit({
    action: 'create',
    entity: 'product',
    entityId: raw.id,
    entityName: product.name,
    changes: product as any,
  })

  revalidatePath('/admin/cafeteria/productos')
  return raw
}

export async function updateProduct(productId: string, formData: FormData) {
  await requireAdmin()

  const supabase = await createClient()
  const { data: rawBefore } = await (supabase.from('products') as any).select('*').eq('id', productId).single()

  const updates = {
    category_id: formData.get('category_id') as string,
    name: formData.get('name') as string,
    description: formData.get('description') as string || null,
    price: parseFloat(formData.get('price') as string),
    sku: formData.get('sku') as string || null,
    stock: parseInt(formData.get('stock') as string) || 0,
    stock_alert_threshold: parseInt(formData.get('stock_alert_threshold') as string) || 5,
    available: formData.get('available') !== 'false',
  }

  const { error } = await (supabase.from('products') as any).update(updates).eq('id', productId)
  if (error) throw new Error(error.message)

  await logAudit({
    action: 'update',
    entity: 'product',
    entityId: productId,
    entityName: updates.name,
    changes: { old: rawBefore, new: updates },
  })

  revalidatePath('/admin/cafeteria/productos')
}

export async function toggleProductAvailability(productId: string) {
  await requireAdmin()

  const supabase = await createClient()
  const { data: raw } = await (supabase.from('products') as any).select('id, available').eq('id', productId).single()
  const product = raw as { id: string; available: boolean }

  const { error } = await (supabase.from('products') as any)
    .update({ available: !product.available })
    .eq('id', productId)
  if (error) throw new Error(error.message)

  revalidatePath('/admin/cafeteria/productos')
}

export async function deleteProduct(productId: string) {
  await requireAdmin()
  const supabase = await createClient()

  const { data: raw } = await (supabase.from('products') as any).select('id, name').eq('id', productId).single()
  const product = raw as { id: string; name: string }

  const { error } = await (supabase.from('products') as any).delete().eq('id', productId)
  if (error) throw new Error(error.message)

  await logAudit({
    action: 'delete', entity: 'product', entityId: productId, entityName: product.name,
  })

  revalidatePath('/admin/cafeteria/productos')
}

export async function createCategory(formData: FormData) {
  await requireAdmin()

  const supabase = await createClient()
  const category = {
    name: formData.get('name') as string,
    icon: formData.get('icon') as string || null,
  }

  const { error } = await (supabase.from('product_categories') as any).insert(category)
  if (error) throw new Error(error.message)

  revalidatePath('/admin/cafeteria/productos')
}

export async function updateCategory(categoryId: string, formData: FormData) {
  await requireAdmin()
  const supabase = await createClient()
  const updates = {
    name: formData.get('name') as string,
    icon: formData.get('icon') as string || null,
  }
  const { error } = await (supabase.from('product_categories') as any).update(updates).eq('id', categoryId)
  if (error) throw new Error(error.message)
  revalidatePath('/admin/cafeteria/productos')
}

export async function deleteCategory(categoryId: string) {
  await requireAdmin()
  const supabase = await createClient()

  const { count } = await (supabase.from('products') as any)
    .select('*', { count: 'exact', head: true })
    .eq('category_id', categoryId)

  if (count && count > 0) {
    throw new Error(`No se puede eliminar: ${count} producto(s) usan esta categoría`)
  }

  const { error } = await (supabase.from('product_categories') as any).delete().eq('id', categoryId)
  if (error) throw new Error(error.message)
  revalidatePath('/admin/cafeteria/productos')
}
