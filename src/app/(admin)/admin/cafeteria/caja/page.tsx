import { createClient } from '@/lib/supabase/server'
import { CashRegister } from './cash-register'

export default async function CajaPage() {
  const supabase = await createClient()

  const { data: rawRegister } = await (supabase.from('cash_registers') as any)
    .select('*, opened_by_profile:profiles!opened_by(full_name)')
    .eq('status', 'open')
    .maybeSingle()

  const { data: rawTabs } = await (supabase.from('tabs') as any)
    .select('total, payment_method, closed_at')
    .eq('status', 'paid')

  const { data: rawHistory } = await (supabase.from('cash_registers') as any)
    .select('*')
    .order('opened_at', { ascending: false })
    .limit(20)

  const openRegister = rawRegister as Record<string, any> | null
  const todayTabs = (rawTabs ?? []) as Array<Record<string, any>>
  const history = (rawHistory ?? []) as Array<Record<string, any>>

  const todaySales = todayTabs.reduce((sum: number, t: any) => sum + (t.total || 0), 0)
  const todayOrders = todayTabs.length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Caja</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {openRegister ? 'Caja abierta' : 'Caja cerrada'} · ${todaySales.toLocaleString('es-CO')} en ventas hoy · {todayOrders} pedidos
        </p>
      </div>

      <CashRegister openRegister={openRegister} history={history} />
    </div>
  )
}
