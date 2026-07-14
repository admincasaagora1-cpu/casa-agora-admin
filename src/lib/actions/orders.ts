'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import { logAudit } from '@/lib/audit'

async function getCurrentUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function openTab(tableId: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error('No autenticado')

  const supabase = await createClient()

  const { data: existingRaw } = await (supabase.from('tabs') as any)
    .select('id')
    .eq('table_id', tableId)
    .eq('status', 'open')
    .maybeSingle()

  if (existingRaw) return existingRaw

  const { data: raw, error } = await (supabase.from('tabs') as any).insert({
    table_id: tableId,
    opened_by: user.id,
  }).select().single()

  if (error) throw new Error(error.message)

  await (supabase.from('tables') as any).update({ status: 'occupied' }).eq('id', tableId)

  await logAudit({
    action: 'create',
    entity: 'tab',
    entityId: raw.id,
    entityName: `Cuenta #${tableId.slice(0, 8)}`,
  })

  revalidatePath('/admin/cafeteria/pedidos')
  return raw
}

export async function createOrder(tabId: string, items: Array<{ product_id: string; quantity: number; notes?: string }>) {
  const user = await getCurrentUser()
  if (!user) throw new Error('No autenticado')

  const adminClient = createAdminClient()

  const productsRaw = await (adminClient.from('products') as any)
    .select('id, name, price, stock, available')
    .in('id', items.map(i => i.product_id))

  const products = (productsRaw.data ?? []) as Array<{
    id: string; name: string; price: number; stock: number; available: boolean
  }>

  for (const item of items) {
    const product = products.find((p: any) => p.id === item.product_id)
    if (!product) throw new Error(`Producto no encontrado: ${item.product_id}`)
    if (!product.available) throw new Error(`Producto no disponible: ${product.name}`)
    if (product.stock < item.quantity) throw new Error(`Stock insuficiente para ${product.name} (disponible: ${product.stock})`)
  }

  const { data: rawOrder, error: orderError } = await (adminClient.from('orders') as any).insert({
    tab_id: tabId,
    waiter_id: user.id,
    status: 'pending',
  }).select().single()

  if (orderError) throw new Error(orderError.message)

  const orderId = rawOrder.id

  for (const item of items) {
    const product = products.find((p: any) => p.id === item.product_id)!
    await (adminClient.from('order_items') as any).insert({
      order_id: orderId,
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: product.price,
      subtotal: product.price * item.quantity,
      notes: item.notes || null,
    })
  }

  const orderTotal = items.reduce((sum, item) => {
    const product = products.find((p: any) => p.id === item.product_id)!
    return sum + product.price * item.quantity
  }, 0)

  await (adminClient.from('tabs') as any)
    .update({ total: (await getTabTotal(adminClient, tabId)) })
    .eq('id', tabId)

  const { data: rawTabInfo } = await (adminClient.from('tabs') as any)
    .select('tables!inner(number)')
    .eq('id', tabId)
    .single()

  const tabInfo = rawTabInfo as { tables: { number: string } } | null
  const tableNumber = tabInfo?.tables?.number || '—'

  await (adminClient.from('notifications') as any).insert({
    recipient_role: 'cocina',
    type: 'new_order',
    payload: { order_id: orderId, tab_id: tabId, table_number: tableNumber, items: items.length },
  })

  await logAudit({
    action: 'create',
    entity: 'order',
    entityId: orderId,
    entityName: `Pedido #${orderId.slice(0, 6)} — Mesa ${tableNumber}`,
    changes: { items: items.length, total: orderTotal },
  })

  revalidatePath('/admin/cafeteria/pedidos')
  revalidatePath('/admin/cafeteria/cocina')
  return { id: orderId, total: orderTotal }
}

async function getTabTotal(client: any, tabId: string): Promise<number> {
  const { data } = await client.from('order_items')
    .select('subtotal')
    .eq('order_id', client.from('orders').select('id').eq('tab_id', tabId))

  const { data: orders } = await client.from('orders').select('id').eq('tab_id', tabId).neq('status', 'cancelled')
  if (!orders || orders.length === 0) return 0

  const orderIds = orders.map((o: any) => o.id)
  const { data: items } = await client.from('order_items').select('subtotal').in('order_id', orderIds)

  return (items ?? []).reduce((sum: number, item: any) => sum + (item.subtotal || 0), 0)
}

export async function updateOrderStatus(orderId: string, status: string) {
  const supabase = await createClient()

  const updates: Record<string, any> = { status }
  if (status === 'ready') updates.ready_at = new Date().toISOString()
  if (status === 'delivered') updates.delivered_at = new Date().toISOString()
  if (status === 'cancelled') updates.cancelled_at = new Date().toISOString()

  const { error } = await (supabase.from('orders') as any).update(updates).eq('id', orderId)
  if (error) throw new Error(error.message)

  if (status === 'ready') {
    const { data: rawOrder } = await (supabase.from('orders') as any)
      .select('tab_id, waiter_id, tabs!inner(table_id, tables!inner(number))')
      .eq('id', orderId)
      .single()

    const order = rawOrder as { tab_id: string; waiter_id: string | null; tabs: { table_id: string; tables: { number: string } } }
    const tableNumber = order.tabs?.tables?.number || '—'

    if (order.waiter_id) {
      await (supabase.from('notifications') as any).insert({
        recipient_id: order.waiter_id,
        type: 'order_ready',
        payload: { order_id: orderId, tab_id: order.tab_id, table_number: tableNumber },
      })
    }
  }

  revalidatePath('/admin/cafeteria/pedidos')
  revalidatePath('/admin/cafeteria/cocina')
}

export async function closeTab(tabId: string, formData: FormData) {
  const user = await getCurrentUser()
  if (!user) throw new Error('No autenticado')

  const supabase = await createClient()
  const paymentMethod = formData.get('payment_method') as string
  const notes = formData.get('notes') as string || null

  const { data: rawTab } = await (supabase.from('tabs') as any).select('table_id, total').eq('id', tabId).single()
  const tab = rawTab as { table_id: string; total: number }

  const { error } = await (supabase.from('tabs') as any).update({
    status: 'paid',
    closed_at: new Date().toISOString(),
    closed_by: user.id,
    payment_method: paymentMethod,
    notes,
  }).eq('id', tabId)

  if (error) throw new Error(error.message)

  await (supabase.from('tables') as any).update({ status: 'free' }).eq('id', tab.table_id)

  const { data: pendingOrders } = await (supabase.from('orders') as any)
    .select('id')
    .eq('tab_id', tabId)
    .in('status', ['pending', 'in_kitchen'])

  if (pendingOrders && pendingOrders.length > 0) {
    await (supabase.from('orders') as any)
      .update({ status: 'cancelled', cancelled_at: new Date().toISOString() })
      .in('id', pendingOrders.map((o: any) => o.id))
  }

  await logAudit({
    action: 'update',
    entity: 'tab',
    entityId: tabId,
    entityName: `Cuenta #${tabId.slice(0, 8)}`,
    changes: { status: 'paid', payment_method: paymentMethod, total: tab.total },
  })

  revalidatePath('/admin/cafeteria/pedidos')
  revalidatePath('/admin/cafeteria/cocina')
}

export async function getOrdersForTab(tabId: string) {
  const supabase = await createClient()
  const { data: raw } = await (supabase.from('orders') as any)
    .select('*, order_items(*, products(name, price))')
    .eq('tab_id', tabId)
    .order('created_at', { ascending: true })

  return (raw ?? []) as Array<Record<string, any>>
}

export async function updateOrderItem(itemId: string, quantity: number) {
  const user = await getCurrentUser()
  if (!user) throw new Error('No autenticado')

  const supabase = await createClient()

  const { data: rawItem } = await (supabase.from('order_items') as any)
    .select('*, products(name), orders!inner(tab_id, tabs!inner(table_id, tables!inner(number)))')
    .eq('id', itemId)
    .single()

  const item = rawItem as {
    quantity: number; unit_price: number; subtotal: number; products: { name: string } | null
    orders: { tab_id: string; tabs: { table_id: string; tables: { number: string } } }
  } | null
  if (!item) throw new Error('Item no encontrado')

  const tableNumber = item.orders.tabs?.tables?.number || '—'
  const productName = item.products?.name || 'Producto'
  const qtyDiff = quantity - item.quantity

  const subtotal = item.unit_price * quantity

  const { error } = await (supabase.from('order_items') as any)
    .update({ quantity, subtotal })
    .eq('id', itemId)
  if (error) throw new Error(error.message)

  await (supabase.from('tabs') as any)
    .update({ total: await getTabTotal(supabase, item.orders.tab_id) })
    .eq('id', item.orders.tab_id)

  if (qtyDiff < 0) {
    await (supabase.from('notifications') as any).insert({
      recipient_role: 'cocina',
      type: 'order_modified',
      payload: {
        order_item_id: itemId,
        tab_id: item.orders.tab_id,
        table_number: tableNumber,
        product_name: productName,
        quantity_removed: Math.abs(qtyDiff),
      },
    })
  }

  await logAudit({
    action: 'update',
    entity: 'order_item',
    entityId: itemId,
    entityName: `Item #${itemId.slice(0, 6)}`,
    changes: { quantity_old: item.quantity, quantity_new: quantity },
  })

  revalidatePath('/admin/cafeteria/pedidos')
}

export async function deleteOrderItem(itemId: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error('No autenticado')

  const supabase = await createClient()

  const { data: rawItem } = await (supabase.from('order_items') as any)
    .select('*, products(name), orders!inner(tab_id, tabs!inner(table_id, tables!inner(number)))')
    .eq('id', itemId)
    .single()

  const item = rawItem as {
    order_id: string
    quantity: number; products: { name: string } | null
    orders: { tab_id: string; tabs: { table_id: string; tables: { number: string } } }
  } | null
  if (!item) throw new Error('Item no encontrado')

  const orderId = item.order_id
  const tableNumber = item.orders.tabs?.tables?.number || '—'
  const productName = item.products?.name || 'Producto'

  const { error } = await (supabase.from('order_items') as any)
    .delete()
    .eq('id', itemId)
  if (error) throw new Error(error.message)

  const { data: remaining } = await (supabase.from('order_items') as any)
    .select('id')
    .eq('order_id', orderId)

  if (!remaining || remaining.length === 0) {
    await (supabase.from('orders') as any)
      .update({ status: 'cancelled', cancelled_at: new Date().toISOString() })
      .eq('id', orderId)
  }

  await (supabase.from('tabs') as any)
    .update({ total: await getTabTotal(supabase, item.orders.tab_id) })
    .eq('id', item.orders.tab_id)

  await (supabase.from('notifications') as any).insert({
    recipient_role: 'cocina',
    type: remaining && remaining.length > 0 ? 'item_removed' : 'order_cancelled',
    payload: remaining && remaining.length > 0
      ? { order_item_id: itemId, tab_id: item.orders.tab_id, table_number: tableNumber, product_name: productName, quantity: item.quantity }
      : { order_id: orderId, tab_id: item.orders.tab_id, table_number: tableNumber, items_count: item.quantity },
  })

  await logAudit({
    action: 'delete',
    entity: 'order_item',
    entityId: itemId,
  })

  revalidatePath('/admin/cafeteria/pedidos')
}

export async function deleteOrder(orderId: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error('No autenticado')

  const supabase = await createClient()

  const { data: rawOrder } = await (supabase.from('orders') as any)
    .select('tab_id, order_items(*, products(name)), tabs!inner(table_id, tables!inner(number))')
    .eq('id', orderId)
    .single()

  const order = rawOrder as {
    tab_id: string
    order_items: Array<{ quantity: number; products: { name: string } | null }>
    tabs: { table_id: string; tables: { number: string } }
  } | null
  if (!order) throw new Error('Orden no encontrada')

  const tableNumber = order.tabs?.tables?.number || '—'
  const itemCount = (order.order_items ?? []).reduce((s, i) => s + i.quantity, 0)

  const { error } = await (supabase.from('orders') as any)
    .update({
      status: 'cancelled',
      cancelled_at: new Date().toISOString(),
    })
    .eq('id', orderId)
  if (error) throw new Error(error.message)

  await (supabase.from('tabs') as any)
    .update({ total: await getTabTotal(supabase, order.tab_id) })
    .eq('id', order.tab_id)

  await (supabase.from('notifications') as any).insert({
    recipient_role: 'cocina',
    type: 'order_cancelled',
    payload: {
      order_id: orderId,
      tab_id: order.tab_id,
      table_number: tableNumber,
      items_count: itemCount,
    },
  })

  await logAudit({
    action: 'update',
    entity: 'order',
    entityId: orderId,
    entityName: `Pedido #${orderId.slice(0, 6)}`,
    changes: { status: 'cancelled' },
  })

  revalidatePath('/admin/cafeteria/pedidos')
  revalidatePath('/admin/cafeteria/cocina')
}

export async function cancelTab(tabId: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error('No autenticado')

  const supabase = await createClient()

  const { data: rawTab } = await (supabase.from('tabs') as any)
    .select('table_id')
    .eq('id', tabId)
    .single()

  const tab = rawTab as { table_id: string } | null
  if (!tab) throw new Error('Cuenta no encontrada')

  const { error } = await (supabase.from('tabs') as any)
    .update({ status: 'cancelled', closed_at: new Date().toISOString(), closed_by: user.id })
    .eq('id', tabId)
  if (error) throw new Error(error.message)

  await (supabase.from('tables') as any).update({ status: 'free' }).eq('id', tab.table_id)

  await logAudit({
    action: 'update',
    entity: 'tab',
    entityId: tabId,
    entityName: `Cuenta #${tabId.slice(0, 8)}`,
    changes: { status: 'cancelled' },
  })

  revalidatePath('/admin/cafeteria/pedidos')
}

export async function getTabById(tabId: string) {
  const supabase = await createClient()
  const { data: raw } = await (supabase.from('tabs') as any)
    .select('*, tables(number, zones(name))')
    .eq('id', tabId)
    .single()
  return raw as Record<string, any> | null
}

export async function getKitchenOrders() {
  const supabase = await createClient()
  const { data: raw } = await (supabase.from('orders') as any)
    .select('*, order_items(*, products(name)), tabs!inner(table_id, tables!inner(number))')
    .in('status', ['pending', 'in_kitchen'])
    .order('created_at', { ascending: true })

  return (raw ?? []) as Array<Record<string, any>>
}
