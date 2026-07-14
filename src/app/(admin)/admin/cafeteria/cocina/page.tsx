import { createClient } from '@/lib/supabase/server'
import { KitchenDisplay } from './kitchen-display'

export default async function CocinaPage() {
  const supabase = await createClient()
  const { data: raw } = await (supabase.from('orders') as any)
    .select('*, order_items(*, products(name, price)), tabs!inner(table_id, tables!inner(number))')
    .in('status', ['pending', 'in_kitchen'])
    .order('created_at', { ascending: true })

  const orders = (raw ?? []) as Array<Record<string, any>>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Cocina (KDS)</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {orders.filter((o: any) => o.status === 'pending').length} pendientes · {orders.filter((o: any) => o.status === 'in_kitchen').length} en preparación
          </p>
        </div>
      </div>

      <KitchenDisplay orders={orders} />
    </div>
  )
}
