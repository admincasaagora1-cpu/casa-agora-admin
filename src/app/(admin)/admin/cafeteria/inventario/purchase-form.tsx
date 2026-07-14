'use client'

import { useState, useActionState } from 'react'
import { registerPurchase } from '@/lib/actions/inventory'

export function PurchaseForm({ products }: { products: Array<Record<string, any>> }) {
  const [rows, setRows] = useState([{ product_id: '', quantity: 1, unit_cost: 0 }])
  const [result, setResult] = useState<{ total: number; items: number } | null>(null)

  const addRow = () => setRows([...rows, { product_id: '', quantity: 1, unit_cost: 0 }])
  const updateRow = (i: number, field: string, value: any) => {
    const updated = [...rows]
    ;(updated[i] as any)[field] = value
    setRows(updated)
  }
  const removeRow = (i: number) => setRows(rows.filter((_, idx) => idx !== i))

  const [error, formAction, isPending] = useActionState(async (_: string | null, formData: FormData) => {
    try {
      const res = await registerPurchase(formData)
      setResult(res)
      setRows([{ product_id: '', quantity: 1, unit_cost: 0 }])
      return null
    } catch (e: any) { return e.message }
  }, null)

  if (result) {
    return (
      <div className="bg-white rounded-xl border border-border p-6 max-w-lg">
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
          <p className="font-medium text-emerald-800">Compra registrada</p>
          <p className="text-sm text-emerald-600">{result.items} productos · Total: ${result.total.toLocaleString('es-CO')}</p>
        </div>
        <button onClick={() => setResult(null)} className="mt-4 text-sm text-accent hover:underline">
          Registrar otra compra
        </button>
      </div>
    )
  }

  return (
    <form action={formAction} className="bg-white rounded-xl border border-border p-6 max-w-2xl space-y-4">
      <h3 className="font-semibold">Registrar compra a proveedor</h3>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Proveedor</label>
          <input name="supplier_name" required className="w-full px-3 py-2 border border-border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Factura</label>
          <input name="invoice_number" className="w-full px-3 py-2 border border-border rounded-lg text-sm" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Notas</label>
        <input name="notes" className="w-full px-3 py-2 border border-border rounded-lg text-sm" />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium">Productos</label>
          <button type="button" onClick={addRow} className="text-xs text-accent hover:underline">+ Agregar</button>
        </div>

        {rows.map((row, i) => (
          <div key={i} className="flex gap-2 items-end">
            <div className="flex-1">
              <select
                value={row.product_id}
                onChange={e => updateRow(i, 'product_id', e.target.value)}
                name={`line_product_${i}`}
                required
                className="w-full px-3 py-2 border border-border rounded-lg text-sm"
              >
                <option value="">Seleccionar</option>
                {products.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="w-20">
              <input
                type="number" min="1" value={row.quantity}
                onChange={e => updateRow(i, 'quantity', parseInt(e.target.value) || 1)}
                name={`line_qty_${i}`}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm text-center"
              />
            </div>
            <div className="w-28">
              <input
                type="number" min="0" step="100" value={row.unit_cost}
                onChange={e => updateRow(i, 'unit_cost', parseFloat(e.target.value) || 0)}
                name={`line_cost_${i}`}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm"
                placeholder="Costo unit."
              />
            </div>
            {rows.length > 1 && (
              <button type="button" onClick={() => removeRow(i)}
                className="text-xs text-destructive hover:underline pb-2">Eliminar</button>
            )}
          </div>
        ))}
      </div>

      <input type="hidden" name="product_ids" value={JSON.stringify(rows.map(r => r.product_id))} />
      <input type="hidden" name="quantities" value={JSON.stringify(rows.map(r => r.quantity))} />
      <input type="hidden" name="unit_costs" value={JSON.stringify(rows.map(r => r.unit_cost))} />

      {error && <div className="text-sm text-destructive">{error}</div>}

      <button type="submit" disabled={isPending}
        className="bg-accent text-accent-foreground px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50">
        {isPending ? 'Registrando...' : 'Registrar compra'}
      </button>
    </form>
  )
}
