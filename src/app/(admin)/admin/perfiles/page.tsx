import { createClient } from '@/lib/supabase/server'
import { PermissionsTable } from './permissions-table'

export default async function PerfilesPage() {
  const supabase = await createClient()
  const { data: rawMenuItems } = await supabase
    .from('menu_items')
    .select('id, label, module, route, display_order')
    .order('display_order')
    .order('module')

  const { data: rawPermissions } = await supabase
    .from('menu_permissions')
    .select('id, menu_item_id, role, can_view')

  const { data: rawRoles } = await supabase
    .from('roles')
    .select('name')
    .order('name')

  const menuItems = (rawMenuItems as Array<{
    id: string; label: string; module: string; route: string; display_order: number
  }> | null)?.filter(item => item.label !== 'Caja') ?? []

  const permissions = rawPermissions as Array<{
    id: string; menu_item_id: string; role: string; can_view: boolean
  }> | null

  const roles = ((rawRoles ?? []) as Array<{ name: string }>).map(r => r.name)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Perfiles y permisos</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Activa o desactiva el acceso de cada rol a los módulos del sistema
        </p>
      </div>

      <PermissionsTable
        menuItems={menuItems ?? []}
        permissions={permissions ?? []}
        roles={roles}
      />
    </div>
  )
}
