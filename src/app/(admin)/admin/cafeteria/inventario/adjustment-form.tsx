'use client'

import { useActionState } from 'react'
import { registerAdjustment } from '@/lib/actions/inventory'

export function AdjustmentForm({ products }: { products: Array<Record<string, any>> }) {
  const [error, formAction, isPending] = useActionState(async (_: string | null, formData: FormData) => {
    try {
      await registerAdjustment(formData)
      return 'ok'
    } catch (e: any) { return e.message }
  }, null)

  return (
    <form action={formAction} className="bg-white rounded-xl border border-border p-6 max-w-lg space-y-4">
      <h3 className="font-semibold">Ajuste manual de inventario</h3>

      <div>
        <label className="block text-sm font-medium mb-1">Producto</label>
        <select name="product_id" required className="w-full px-3 py-2 border border-border rounded-lg text-sm">
          <option value="">Seleccionar</option>
          {products.map((p: any) => (
            <option key={p.id} value={p.id}>{p.name} (stock: {p.stock})</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Cantidad</label>
          <input name="quantity" type="number" required
            className="w-full px-3 py-2 border border-border rounded-lg text-sm"
            placeholder="Positivo o negativo" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Tipo</label>
          <select name="movement_type" required className="w-full px-3 py-2 border border-border rounded-lg text-sm">
            <option value="adjustment">Ajuste</option>
            <option value="waste">Merma / Dañado</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Motivo *</label>
        <textarea name="notes" required rows={2}
          className="w-full px-3 py-2 border border-border rounded-lg text-sm"
          placeholder="Explica por qué se hace este ajuste" />
      </div>

      {error === 'ok' && (
        <div className="text-sm text-emerald-600 bg-emerald-50 rounded-lg px-3 py-2">Ajuste registrado</div>
      )}
      {error && error !== 'ok' && (
        <div className="text-sm text-destructive">{error}</div>
      )}

      <button type="submit" disabled={isPending}
        className="bg-accent text-accent-foreground px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50">
        {isPending ? 'Registrando...' : 'Registrar ajuste'}
      </button>
    </form>
  )
}
