import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { UserList } from './user-list'
import { CreateUserDialog } from './create-user-dialog'

type UserProfile = {
  id: string
  full_name: string | null
  role: string
  active: boolean
  created_at: string
}

export default async function UsuariosPage() {
  const supabase = await createClient()
  const { data: rawProfiles } = await supabase
    .from('profiles')
    .select('id, full_name, role, active, created_at')
    .order('created_at', { ascending: false })

  const profiles = rawProfiles as UserProfile[] | null

  const adminClient = createAdminClient()
  const { data: authUsers } = await adminClient.auth.admin.listUsers()
  const emailMap = new Map<string, string>()
  authUsers?.users?.forEach(u => emailMap.set(u.id, u.email ?? ''))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Usuarios</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gestiona los usuarios del sistema
          </p>
        </div>
        <CreateUserDialog />
      </div>

      <div className="bg-white rounded-xl border border-border">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-5 py-3 font-medium text-muted-foreground">Nombre</th>
                <th className="text-left px-5 py-3 font-medium text-muted-foreground">Email</th>
                <th className="text-left px-5 py-3 font-medium text-muted-foreground">Rol</th>
                <th className="text-left px-5 py-3 font-medium text-muted-foreground">Estado</th>
                <th className="text-left px-5 py-3 font-medium text-muted-foreground">Creado</th>
                <th className="text-right px-5 py-3 font-medium text-muted-foreground">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {profiles && profiles.length > 0 ? (
                profiles.map((profile) => (
                  <UserList key={profile.id} profile={profile} email={emailMap.get(profile.id) ?? ''} />
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">
                    No hay usuarios registrados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
