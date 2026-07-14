'use client'

import { useActionState } from 'react'
import { saveConfig } from '@/lib/actions/config'
import type { Json } from '@/types/database'

export function ConfigForm({ configMap }: { configMap: Map<string, Json> }) {
  const [error, formAction, isPending] = useActionState(async (_: string | null, formData: FormData) => {
    try {
      await saveConfig(formData)
      return null
    } catch (e: any) {
      return e.message
    }
  }, null)

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Días de retención de auditoría</label>
        <input
          name="audit_retention_days"
          type="number"
          defaultValue={configMap.get('audit_retention_days') as number ?? 90}
          className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent"
          min={30}
          max={365}
        />
        <p className="text-xs text-muted-foreground mt-1">Los registros más antiguos se eliminarán automáticamente</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Nombre del negocio</label>
        <input
          name="business_name"
          defaultValue={configMap.get('business_name') as string ?? 'Casa Ágora'}
          className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Moneda</label>
        <select
          name="currency"
          defaultValue={configMap.get('currency') as string ?? 'COP'}
          className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent"
        >
          <option value="COP">COP ($)</option>
          <option value="USD">USD ($)</option>
        </select>
      </div>

      {error && (
        <div className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">{error}</div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="bg-accent text-accent-foreground px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50"
      >
        {isPending ? 'Guardando...' : 'Guardar configuración'}
      </button>
    </form>
  )
}
