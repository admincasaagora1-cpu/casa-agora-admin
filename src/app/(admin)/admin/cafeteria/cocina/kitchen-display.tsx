'use client'

import { useState, useEffect } from 'react'
import { updateOrderStatus } from '@/lib/actions/orders'
import { createClient } from '@/lib/supabase/client'

export function KitchenDisplay({ orders: initialOrders }: { orders: Array<Record<string, any>> }) {
  const [orders, setOrders] = useState(initialOrders)
  const [statusUpdating, setStatusUpdating] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel('kitchen-orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `status=in(pending,in_kitchen)` },
        async () => {
          const { data } = await supabase.from('orders' as any)
            .select('*, order_items(*, products(name, price)), tabs!inner(table_id, tables!inner(number))')
            .in('status', ['pending', 'in_kitchen'])
            .order('created_at', { ascending: true })
          if (data) setOrders(data as any[])
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  const handleStatus = async (orderId: string, status: string) => {
    setStatusUpdating(orderId)
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o))
    try {
      await updateOrderStatus(orderId, status)
    } catch (e) {
      console.error(e)
      const { data } = await createClient().from('orders' as any)
        .select('*, order_items(*, products(name, price)), tabs!inner(table_id, tables!inner(number))')
        .in('status', ['pending', 'in_kitchen'])
        .order('created_at', { ascending: true })
      if (data) setOrders(data as any[])
    }
    setStatusUpdating(null)
  }

  const pending = orders.filter((o: any) => o.status === 'pending')
  const cooking = orders.filter((o: any) => o.status === 'in_kitchen')

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <h2 className="font-semibold text-amber-600 mb-3">Pendientes ({pending.length})</h2>
        <div className="space-y-3">
          {pending.map(order => (
            <OrderCard
              key={order.id}
              order={order}
              onStatus={handleStatus}
              loading={statusUpdating === order.id}
            />
          ))}
          {pending.length === 0 && (
            <p className="text-sm text-muted-foreground bg-white rounded-xl border border-border p-6 text-center">
              No hay pedidos pendientes
            </p>
          )}
        </div>
      </div>

      <div>
        <h2 className="font-semibold text-blue-600 mb-3">En preparación ({cooking.length})</h2>
        <div className="space-y-3">
          {cooking.map(order => (
            <OrderCard
              key={order.id}
              order={order}
              onStatus={handleStatus}
              loading={statusUpdating === order.id}
            />
          ))}
          {cooking.length === 0 && (
            <p className="text-sm text-muted-foreground bg-white rounded-xl border border-border p-6 text-center">
              No hay pedidos en preparación
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function OrderCard({
  order, onStatus, loading,
}: {
  order: Record<string, any>
  onStatus: (id: string, status: string) => void
  loading: boolean
}) {
  const elapsed = Math.floor(
    (Date.now() - new Date(order.created_at).getTime()) / 60000
  )
  const tableNumber = order.tabs?.tables?.number || '—'

  return (
    <div className={`bg-white rounded-xl border p-4 shadow-sm ${
      elapsed > 15 ? 'border-red-300 ring-1 ring-red-200' :
      elapsed > 10 ? 'border-amber-300' : 'border-border'
    }`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="font-bold text-lg">Mesa {tableNumber}</span>
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
            elapsed > 15 ? 'bg-red-50 text-red-700' :
            elapsed > 10 ? 'bg-amber-50 text-amber-700' :
            'bg-gray-50 text-gray-600'
          }`}>
            {elapsed}m
          </span>
        </div>
        <span className="text-xs text-muted-foreground">
          {new Date(order.created_at).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>

      <div className="space-y-1 mb-3">
        {(order.order_items ?? []).map((item: any) => (
          <div key={item.id} className="flex items-center justify-between text-sm">
            <span><strong>{item.quantity}x</strong> {item.products?.name}</span>
          </div>
        ))}
      </div>

      {order.notes && (
        <p className="text-xs text-muted-foreground mb-2 italic">Nota: {order.notes}</p>
      )}

      <div className="flex gap-2">
        {order.status === 'pending' && (
          <button
            onClick={() => onStatus(order.id, 'in_kitchen')}
            disabled={loading}
            className="flex-1 bg-amber-500 text-white py-1.5 rounded-lg text-xs font-medium hover:bg-amber-600 disabled:opacity-50"
          >
            En preparación
          </button>
        )}
        {order.status === 'in_kitchen' && (
          <button
            onClick={() => onStatus(order.id, 'ready')}
            disabled={loading}
            className="flex-1 bg-emerald-600 text-white py-1.5 rounded-lg text-xs font-medium hover:bg-emerald-700 disabled:opacity-50"
          >
            Listo 🍽️
          </button>
        )}
      </div>
    </div>
  )
}
