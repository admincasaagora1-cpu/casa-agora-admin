import { createClient } from '@/lib/supabase/server'

export default async function AuditoriaPage() {
  const supabase = await createClient()
  const { data: rawLogs } = await supabase
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100)

  const { data: configData } = await supabase
    .from('system_config')
    .select('value')
    .eq('key', 'audit_retention_days')
    .limit(1)

  const logs = rawLogs as Array<{
    id: string; user_email: string | null; action: string
    entity: string; entity_name: string | null; entity_id: string | null
    created_at: string; changes: unknown; metadata: unknown
  }> | null

  const retentionDays = ((configData as any)?.[0]?.value as number) ?? 90

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Auditoría</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Registro de actividades del sistema (retención: {retentionDays} días)
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-5 py-3 font-medium text-muted-foreground">Fecha</th>
                <th className="text-left px-5 py-3 font-medium text-muted-foreground">Usuario</th>
                <th className="text-left px-5 py-3 font-medium text-muted-foreground">Acción</th>
                <th className="text-left px-5 py-3 font-medium text-muted-foreground">Entidad</th>
                <th className="text-left px-5 py-3 font-medium text-muted-foreground">Detalle</th>
              </tr>
            </thead>
            <tbody>
              {logs && logs.length > 0 ? (
                logs.map((log) => (
                  <tr key={log.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                    <td className="px-5 py-2.5 text-muted-foreground whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString('es-CO')}
                    </td>
                    <td className="px-5 py-2.5">{log.user_email}</td>
                    <td className="px-5 py-2.5">
                      <ActionBadge action={log.action} />
                    </td>
                    <td className="px-5 py-2.5">{log.entity}</td>
                    <td className="px-5 py-2.5 text-muted-foreground max-w-xs truncate">
                      {log.entity_name || log.entity_id}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">
                    No hay registros de auditoría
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

function ActionBadge({ action }: { action: string }) {
  const styles: Record<string, string> = {
    create: 'bg-emerald-50 text-emerald-700',
    update: 'bg-blue-50 text-blue-700',
    delete: 'bg-red-50 text-red-700',
    login: 'bg-purple-50 text-purple-700',
    logout: 'bg-gray-50 text-gray-700',
  }
  const labels: Record<string, string> = {
    create: 'Creación',
    update: 'Actualización',
    delete: 'Eliminación',
    login: 'Ingreso',
    logout: 'Salida',
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[action] || 'bg-gray-50 text-gray-700'}`}>
      {labels[action] || action}
    </span>
  )
}
