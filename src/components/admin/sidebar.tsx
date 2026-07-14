'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type NavItem = {
  href: string
  label: string
  icon: string
  badge?: 'warning' | 'danger' | 'count'
}

const NAV_ITEMS: (NavItem | null)[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' },
  { href: '/admin/cafeteria/pedidos', label: 'Pedidos', icon: 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2' },
  { href: '/admin/cafeteria/cocina', label: 'Cocina (KDS)', icon: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2' },
  { href: '/admin/cafeteria/productos', label: 'Productos', icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' },
  { href: '/admin/cafeteria/categorias', label: 'Categorías', icon: 'M4 6h16M4 12h16M4 18h16' },
  { href: '/admin/cafeteria/mesas', label: 'Mesas', icon: 'M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-6l-2-2H5a2 2 0 0 0-2 2z' },
  null,
  { href: '/admin/usuarios', label: 'Usuarios', icon: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2' },
  { href: '/admin/perfiles', label: 'Perfiles', icon: 'M12 15v2m-6 4h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2zm10-10V7a4 4 0 0 0-8 0v4h8z' },
  { href: '/admin/roles', label: 'Roles', icon: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z' },
  { href: '/admin/auditoria', label: 'Auditoría', icon: 'M12 8v4l3 3M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z' },
  { href: '/admin/configuracion', label: 'Configuración', icon: 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z' },
]

export function Sidebar() {
  const pathname = usePathname()
  const [kitchenCount, setKitchenCount] = useState(0)

  useEffect(() => {
    const supabase = createClient()

    const load = async () => {
      const { data: raw } = await supabase
        .from('orders' as any)
        .select('id', { count: 'exact', head: true })
        .in('status', ['pending', 'in_kitchen'])

      setKitchenCount(raw?.length ?? 0)
    }

    load()

    const channel = supabase
      .channel('sidebar-orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        load
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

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
        {NAV_ITEMS.map((item, idx) =>
          item === null ? (
            <div key={`sep-${idx}`} className="border-t border-white/[0.06] my-2 mx-3" />
          ) : (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 pl-3 pr-3 py-2.5 text-sm transition-all duration-150',
                pathname === item.href || pathname.startsWith(item.href + '/')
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
                  pathname === item.href || pathname.startsWith(item.href + '/')
                    ? 'text-accent'
                    : 'text-white/30'
                )}
              >
                <path d={item.icon} />
              </svg>
              <span className="flex-1">{item.label}</span>
              {item.href === '/admin/cafeteria/cocina' && kitchenCount > 0 && (
                <span className="bg-destructive text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-tight">
                  {kitchenCount}
                </span>
              )}
              {item.badge === 'danger' && (
                <span className="w-2 h-2 rounded-full bg-destructive" />
              )}
              {item.badge === 'warning' && (
                <span className="w-2 h-2 rounded-full bg-amber-500" />
              )}
            </Link>
          )
        )}
      </nav>
    </aside>
  )
}
