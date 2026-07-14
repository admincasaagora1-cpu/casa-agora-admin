import { createClient } from '@/lib/supabase/server'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = user
    ? await supabase.from('profiles').select('*').eq('id', user.id).single()
    : { data: null }

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const { count: occupiedCount } = await (supabase.from('tables') as any)
    .select('id', { count: 'exact', head: true })
    .eq('status', 'occupied')

  const { count: kitchenCount } = await (supabase.from('orders') as any)
    .select('id', { count: 'exact', head: true })
    .in('status', ['pending', 'in_kitchen'])

  const { data: todaySales } = await (supabase.from('tabs') as any)
    .select('total')
    .eq('status', 'paid')
    .gte('closed_at', todayStart.toISOString())

  const salesTotal = ((todaySales ?? []) as Array<{ total: number }>)
    .reduce((s: number, t: any) => s + Number(t.total ?? 0), 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Bienvenido, {(profile as any)?.full_name || user?.email}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="Mesas ocupadas" value={String(occupiedCount ?? 0)} />
        <StatCard title="Pedidos en cocina" value={String(kitchenCount ?? 0)} />
        <StatCard title="Ventas del día" value={salesTotal.toLocaleString('es-CO')} prefix="$" />
      </div>

      <div className="bg-white rounded-xl border border-border p-6">
        <h2 className="text-lg font-semibold mb-2">Módulo Cafetería</h2>
        <p className="text-sm text-muted-foreground">
          {occupiedCount === 0 && kitchenCount === 0 && salesTotal === 0
            ? 'No hay actividad registrada hoy.'
            : `${occupiedCount} mesa(s) ocupada(s), ${kitchenCount} pedido(s) en cocina, $${salesTotal.toLocaleString('es-CO')} en ventas hoy.`}
        </p>
      </div>
    </div>
  )
}

function StatCard({ title, value, prefix }: { title: string; value: string; prefix?: string }) {
  return (
    <div className="bg-white rounded-xl border border-border p-5">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
      <p className="text-2xl font-semibold text-foreground mt-1">
        {prefix}{value}
      </p>
    </div>
  )
}
