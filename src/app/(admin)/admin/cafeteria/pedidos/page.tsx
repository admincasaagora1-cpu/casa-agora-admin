import { createClient } from '@/lib/supabase/server'
import { OrderBoard } from './order-board'

export default async function PedidosPage() {
  const supabase = await createClient()

  const { data: rawTables } = await (supabase.from('tables') as any)
    .select('*, zones(name)')
    .order('number')

  const { data: rawProducts } = await (supabase.from('products') as any)
    .select('id, name, price, stock, available, category_id')
    .eq('available', true)
    .order('name')

  const { data: rawCategories } = await (supabase.from('product_categories') as any)
    .select('*')
    .order('display_order')

  const { data: rawTabs } = await (supabase.from('tabs') as any)
    .select('*, tables(number, zones(name))')
    .eq('status', 'open')
    .order('opened_at', { ascending: false })

  const tables = (rawTables ?? []) as Array<Record<string, any>>
  const products = (rawProducts ?? []) as Array<Record<string, any>>
  const categories = (rawCategories ?? []) as Array<Record<string, any>>
  const activeTabs = (rawTabs ?? []) as Array<Record<string, any>>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Pedidos</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {activeTabs.length} cuenta(s) activa(s)
        </p>
      </div>

      <OrderBoard
        tables={tables}
        activeTabs={activeTabs}
        products={products}
        categories={categories}
      />
    </div>
  )
}
