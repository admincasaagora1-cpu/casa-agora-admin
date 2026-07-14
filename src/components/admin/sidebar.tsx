'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/auth-context'

type MenuItem = {
  id: string
  label: string
  route: string
  module: string
  display_order: number
  icon: string | null
}

const ICON_MAP: Record<string, string> = {
  '/admin/dashboard': 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  '/admin/cafeteria/pedidos': 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2',
  '/admin/cafeteria/cocina': 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2',
  '/admin/cafeteria/productos': 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
  '/admin/cafeteria/categorias': 'M4 6h16M4 12h16M4 18h16',
  '/admin/cafeteria/mesas': 'M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-6l-2-2H5a2 2 0 0 0-2 2z',
  '/admin/usuarios': 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2',
  '/admin/perfiles': 'M12 15v2m-6 4h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2zm10-10V7a4 4 0 0 0-8 0v4h8z',
  '/admin/roles': 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
  '/admin/auditoria': 'M12 8v4l3 3M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z',
  '/admin/configuracion': 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z',
}

export function Sidebar() {
  const pathname = usePathname()
  const { role } = useAuth()
  const [items, setItems] = useState<MenuItem[]>([])
  const [kitchenCount, setKitchenCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!role) return

    const supabase = createClient()

    const load = async () => {
      const { data: raw } = await supabase
        .from('menu_items')
        .select('id, label, route, module, display_order, icon')
        .eq('active', true)
        .order('display_order')

      const { data: perms } = await supabase
        .from('menu_permissions')
        .select('menu_item_id')
        .eq('role', role)
        .eq('can_view', true)

      if (!raw || !perms) {
        setItems(raw ?? [])
        setLoading(false)
        return
      }

      const permsData = perms as { menu_item_id: string }[]
      const allowedIds = new Set(permsData.map(p => p.menu_item_id))
      const filtered = (raw as MenuItem[]).filter(item => allowedIds.has(item.id))

      if (filtered.length > 0) {
        setItems(filtered)
      } else {
        setItems(raw as MenuItem[])
      }

      setLoading(false)
    }

    load()

    const channel = supabase
      .channel('sidebar-orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        async () => {
          const { data: raw } = await supabase
            .from('orders')
            .select('id', { count: 'exact', head: true })
            .in('status', ['pending', 'in_kitchen'])
          setKitchenCount(raw?.length ?? 0)
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [role])

  const modules = new Map<string, MenuItem[]>()
  items.forEach(item => {
    const arr = modules.get(item.module) || []
    arr.push(item)
    modules.set(item.module, arr)
  })

  const moduleEntries = Array.from(modules.entries())

  return (
    <aside className="fixed top-0 left-0 w-64 h-screen bg-[#151c2a] border-r border-white/[0.08] z-40 flex flex-col">
      <div className="px-5 py-5 border-b border-white/[0.08]">
        <Link href="/admin/dashboard" className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-white text-sm font-bold">
            CA
          </div>
          <div>
            <span className="text-base font-bold text-white tracking-tight">Casa Ágora</span>
            <p className="text-[0.65rem] text-white/30 leading-tight font-medium uppercase tracking-wider">
              Administración
            </p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 pl-3 pr-0 py-4 space-y-0.5 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="w-5 h-5 border-2 border-white/20 border-t-accent rounded-full animate-spin" />
          </div>
        ) : (
          moduleEntries.map(([mod, moduleItems], modIdx) => (
            <div key={mod}>
              {modIdx > 0 && (
                <div className="border-t border-white/[0.06] my-2 mx-3" />
              )}
              {moduleItems.map(item => (
                <Link
                  key={item.id}
                  href={item.route}
                  className={cn(
                    'flex items-center gap-3 pl-3 pr-3 py-2.5 text-sm transition-all duration-150',
                    pathname === item.route || pathname.startsWith(item.route + '/')
                      ? 'rounded-l-lg bg-accent/[0.12] text-white font-semibold border-r-[3px] border-accent'
                      : 'rounded-lg text-white/45 hover:bg-white/[0.06] hover:text-white/75'
                  )}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={cn(
                      'shrink-0',
                      pathname === item.route || pathname.startsWith(item.route + '/')
                        ? 'text-accent'
                        : 'text-white/30'
                    )}
                  >
                    <path d={ICON_MAP[item.route] || ''} />
                  </svg>
                  <span className="flex-1">{item.label}</span>
                  {item.route === '/admin/cafeteria/cocina' && kitchenCount > 0 && (
                    <span className="bg-destructive text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-tight">
                      {kitchenCount}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          ))
        )}
      </nav>
    </aside>
  )
}
