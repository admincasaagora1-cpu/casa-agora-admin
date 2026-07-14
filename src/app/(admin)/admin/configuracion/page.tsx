import { createClient } from '@/lib/supabase/server'
import { ConfigForm } from './config-form'

export default async function ConfiguracionPage() {
  const supabase = await createClient()
  const { data: configs } = await supabase
    .from('system_config')
    .select('*')

  const configMap = new Map<string, any>()
  ;(configs as Array<{ key: string; value: any }> | null)?.forEach(c => configMap.set(c.key, c.value))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Configuración</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Ajustes globales del sistema
        </p>
      </div>

      <div className="bg-white rounded-xl border border-border p-6 max-w-lg">
        <ConfigForm configMap={configMap} />
      </div>
    </div>
  )
}
