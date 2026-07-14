'use client'

import { useState, useTransition } from 'react'
import { togglePermission } from '@/lib/actions/permissions'
import { LoadingOverlay } from '@/components/admin/loading-overlay'
import { toast } from 'sonner'

type MenuItem = { id: string; label: string; module: string }
type Permission = { id: string; menu_item_id: string; role: string; can_view: boolean }

export function PermissionsTable({
  menuItems, permissions, roles,
}: {
  menuItems: MenuItem[]
  permissions: Permission[]
  roles: string[]
}) {
  const [isPending, startTransition] = useTransition()
  const [optimistic, setOptimistic] = useState<Map<string, boolean>>(new Map())

  const permissionsByItem = new Map<string, any[]>()
  permissions.forEach(p => {
    const arr = permissionsByItem.get(p.menu_item_id) || []
    arr.push(p)
    permissionsByItem.set(p.menu_item_id, arr)
  })

  const getValue = (menuItemId: string, role: string): boolean => {
    const key = `${menuItemId}-${role}`
    if (optimistic.has(key)) return optimistic.get(key)!
    const perm = permissionsByItem.get(menuItemId)?.find(p => p.role === role)
    return perm?.can_view ?? false
  }

  const handleToggle = (menuItemId: string, role: string) => {
    const key = `${menuItemId}-${role}`
    const current = getValue(menuItemId, role)
    setOptimistic(prev => new Map(prev).set(key, !current))
    startTransition(async () => {
      try {
        await togglePermission(menuItemId, role)
      } catch (e: any) {
        setOptimistic(prev => new Map(prev).set(key, current))
        toast.error(e.message)
      }
    })
  }

  return (
    <>
      <LoadingOverlay pending={isPending} message="Actualizando permisos..." />
      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="text-left px-5 py-3 font-medium">Módulo / Pantalla</th>
              {roles.map(role => (
                <th key={role} className="text-center px-3 py-3 font-medium capitalize">{role}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {menuItems.map(item => (
              <tr key={item.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[0.65rem] font-medium uppercase tracking-wider text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                      {item.module}
                    </span>
                    <span>{item.label}</span>
                  </div>
                </td>
                {roles.map(role => {
                  const isAllowed = getValue(item.id, role)
                  return (
                    <td key={role} className="text-center px-3 py-3">
                      <button
                        onClick={() => handleToggle(item.id, role)}
                        disabled={isPending}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 focus:outline-none ${
                          isAllowed ? 'bg-emerald-500' : 'bg-gray-200'
                        }`}
                      >
                        <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                          isAllowed ? 'translate-x-[18px]' : 'translate-x-[3px]'
                        }`} />
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
