'use client'

import { useTransition } from 'react'
import { updateProduct } from '@/lib/actions/products'
import { LoadingOverlay } from '@/components/admin/loading-overlay'
import { toast } from 'sonner'

export function EditProductDialog({
  product, categories, onClose,
}: {
  product: Record<string, any>
  categories: Array<{ id: string; name: string }>
  onClose: () => void
}) {
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      try {
        await updateProduct(product.id, formData)
        toast.success('Producto actualizado')
        onClose()
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  return (
    <>
      <LoadingOverlay pending={isPending} message="Actualizando producto..." />
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="text-lg font-semibold">Editar producto</h2>

            <div>
              <label className="block text-sm font-medium mb-1">Nombre *</label>
              <input name="name" defaultValue={product.name} required disabled={isPending}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Categoría *</label>
                <select name="category_id" defaultValue={product.category_id} required disabled={isPending}
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50">
                  <option value="">Seleccionar</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">SKU</label>
                <input name="sku" defaultValue={product.sku ?? ''} disabled={isPending}
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Descripción</label>
              <textarea name="description" rows={2} defaultValue={product.description ?? ''} disabled={isPending}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50" />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Precio *</label>
                <input name="price" type="number" step="0.01" min="0" defaultValue={product.price} required disabled={isPending}
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Stock</label>
                <input name="stock" type="number" min="0" defaultValue={product.stock ?? 0} disabled={isPending}
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Alerta en</label>
                <input name="stock_alert_threshold" type="number" min="1" defaultValue={product.stock_alert_threshold ?? 5} disabled={isPending}
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50" />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input name="available" type="checkbox" defaultChecked={product.available !== false} disabled={isPending}
                className="rounded" />
              Disponible para la venta
            </label>

            <div className="flex gap-2">
              <button type="submit" disabled={isPending}
                className="flex-1 bg-accent text-accent-foreground py-2 rounded-lg text-sm font-medium disabled:opacity-50">
                {isPending ? 'Guardando...' : 'Guardar cambios'}
              </button>
              <button type="button" onClick={onClose}
                className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-muted">Cancelar</button>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
