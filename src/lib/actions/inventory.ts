'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import { logAudit } from '@/lib/audit'

async function requireAccess() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')
  const { data: raw } = await (supabase.from('profiles') as any).select('role').eq('id', user.id).single()
  const profile = raw as { role: string } | null
  if (!profile || profile.role === 'mesero') throw new Error('No autorizado')
  return supabase
}

export async function getStockMovements(productId?: string, limit = 100) {
  await requireAccess()
  const supabase = await createClient()

  let query = (supabase.from('stock_movements') as any)
    .select('*, products(name)')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (productId) query = query.eq('product_id', productId)

  const { data: raw } = await query
  return (raw ?? []) as Array<Record<string, any>>
}

export async function registerPurchase(formData: FormData) {
  await requireAccess()
  const adminClient = createAdminClient()

  const supplierName = formData.get('supplier_name') as string
  const invoiceNumber = formData.get('invoice_number') as string || null
  const notes = formData.get('notes') as string || null

  const productIds = JSON.parse(formData.get('product_ids') as string) as string[]
  const quantities = JSON.parse(formData.get('quantities') as string) as number[]
  const unitCosts = JSON.parse(formData.get('unit_costs') as string) as number[]

  const items = productIds.map((id, i) => ({
    product_id: id,
    quantity: quantities[i],
    unit_cost: unitCosts[i],
    subtotal: quantities[i] * unitCosts[i],
  }))

  const total = items.reduce((sum, item) => sum + item.subtotal, 0)

  const { data: rawPurchase, error: purchaseError } = await (adminClient.from('purchases') as any).insert({
    supplier_name: supplierName,
    invoice_number: invoiceNumber,
    total,
    notes,
  }).select().single()

  if (purchaseError) throw new Error(purchaseError.message)

  const purchaseId = rawPurchase.id

  for (const item of items) {
    await (adminClient.from('purchase_items') as any).insert({
      purchase_id: purchaseId,
      ...item,
    })

    const { data: rawProduct } = await (adminClient.from('products') as any)
      .select('stock').eq('id', item.product_id).single()
    const currentStock = (rawProduct as { stock: number }).stock

    await (adminClient.from('products') as any)
      .update({ stock: currentStock + item.quantity })
      .eq('id', item.product_id)

    await (adminClient.from('stock_movements') as any).insert({
      product_id: item.product_id,
      movement_type: 'purchase',
      quantity: item.quantity,
      stock_before: currentStock,
      stock_after: currentStock + item.quantity,
      unit_cost: item.unit_cost,
      reference_id: purchaseId,
      reference_type: 'purchase',
      notes: `Compra: ${supplierName}${invoiceNumber ? ` (factura: ${invoiceNumber})` : ''}`,
    })
  }

  await logAudit({
    action: 'create',
    entity: 'purchase',
    entityId: purchaseId,
    entityName: `Compra a ${supplierName}`,
    changes: { supplier_name: supplierName, total, items_count: items.length },
  })

  revalidatePath('/admin/cafeteria/productos')
  return { id: purchaseId, total, items: items.length }
}

export async function registerAdjustment(formData: FormData) {
  await requireAccess()
  const adminClient = createAdminClient()

  const productId = formData.get('product_id') as string
  const quantity = parseInt(formData.get('quantity') as string)
  const movementType = formData.get('movement_type') as string
  const notes = formData.get('notes') as string

  if (!notes) throw new Error('El motivo del ajuste es obligatorio')

  const { data: rawProduct } = await (adminClient.from('products') as any)
    .select('stock').eq('id', productId).single()
  const product = rawProduct as { stock: number }

  const stockBefore = product.stock
  const stockAfter = stockBefore + quantity

  if (stockAfter < 0) throw new Error('El stock no puede ser negativo')

  await (adminClient.from('products') as any)
    .update({ stock: stockAfter })
    .eq('id', productId)

  await (adminClient.from('stock_movements') as any).insert({
    product_id: productId,
    movement_type: movementType,
    quantity,
    stock_before: stockBefore,
    stock_after: stockAfter,
    reference_type: 'manual',
    notes,
  })

  await logAudit({
    action: 'update',
    entity: 'stock',
    entityId: productId,
    entityName: `Ajuste de stock (${movementType})`,
    changes: { stock_before: stockBefore, stock_after: stockAfter, quantity, notes },
  })

  revalidatePath('/admin/cafeteria/productos')
}

export async function getInventoryStatus() {
  const supabase = await createClient()
  const { data: raw } = await (supabase.from('products') as any)
    .select('id, name, stock, stock_alert_threshold, available')
    .order('name')

  const products = (raw ?? []) as Array<{
    id: string; name: string; stock: number
    stock_alert_threshold: number; available: boolean
  }>

  const lowStock = products.filter(p => p.stock > 0 && p.stock <= p.stock_alert_threshold)
  const outOfStock = products.filter(p => p.stock <= 0)
  const ok = products.filter(p => p.stock > p.stock_alert_threshold)

  return { all: products, lowStock, outOfStock, ok }
}
