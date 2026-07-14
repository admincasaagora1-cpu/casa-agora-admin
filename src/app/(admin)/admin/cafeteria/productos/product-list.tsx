'use client'

import { useState } from 'react'
import { useActionState } from 'react'
import { toggleProductAvailability } from '@/lib/actions/products'
import { EditProductDialog } from './edit-product-dialog'
import { DeleteProductDialog } from './delete-product-dialog'

export function ProductList({
  products, categories, onRefresh,
}: {
  products: Array<Record<string, any>>
  categories: Array<{ id: string; name: string }>
  onRefresh?: () => void
}) {
  const [filterCategory, setFilterCategory] = useState<string>('all')
  const [editProduct, setEditProduct] = useState<Record<string, any> | null>(null)
  const [deleteProductTarget, setDeleteProductTarget] = useState<Record<string, any> | null>(null)
  const categoryNames = new Map(categories.map(c => [c.id, c.name]))

  const filtered = filterCategory === 'all'
    ? products
    : products.filter((p: any) => p.category_id === filterCategory)

  return (
    <div>
      <div className="flex gap-2 mb-3 flex-wrap">
        <button onClick={() => setFilterCategory('all')}
          className={`px-3 py-1.5 text-sm rounded-lg ${filterCategory === 'all' ? 'bg-accent text-accent-foreground' : 'bg-muted hover:bg-muted/80'}`}>
          Todos
        </button>
        {categories.map(cat => (
          <button key={cat.id} onClick={() => setFilterCategory(cat.id)}
            className={`px-3 py-1.5 text-sm rounded-lg ${filterCategory === cat.id ? 'bg-accent text-accent-foreground' : 'bg-muted hover:bg-muted/80'}`}>
            {cat.name}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-border">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-5 py-3 font-medium text-muted-foreground">Nombre</th>
                <th className="text-left px-5 py-3 font-medium text-muted-foreground">Categoría</th>
                <th className="text-right px-5 py-3 font-medium text-muted-foreground">Precio</th>
                <th className="text-right px-5 py-3 font-medium text-muted-foreground">Stock</th>
                <th className="text-center px-5 py-3 font-medium text-muted-foreground">Disponible</th>
                <th className="text-right px-5 py-3 font-medium text-muted-foreground">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((product: any) => (
                <tr key={product.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-5 py-3">
                    <div>
                      <p className="font-medium">{product.name}</p>
                      {product.sku && <p className="text-xs text-muted-foreground">{product.sku}</p>}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <span className="text-xs bg-muted px-2 py-0.5 rounded">
                      {categoryNames.get(product.category_id) || '—'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-medium">
                    ${Number(product.price).toLocaleString('es-CO')}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span className={`${product.stock <= 0 ? 'text-destructive font-medium' : product.stock <= product.stock_alert_threshold ? 'text-amber-600 font-medium' : ''}`}>
                      {product.stock}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-center">
                    <ToggleButton productId={product.id} available={product.available} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => setEditProduct(product)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-accent hover:bg-accent/10 transition-colors" title="Editar producto">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z" />
                        </svg>
                      </button>
                      <button onClick={() => setDeleteProductTarget(product)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" title="Eliminar producto">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">No hay productos en esta categoría</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editProduct && (
        <EditProductDialog product={editProduct} categories={categories} onClose={() => { setEditProduct(null); onRefresh?.() }} />
      )}
      {deleteProductTarget && (
        <DeleteProductDialog product={deleteProductTarget} onClose={() => setDeleteProductTarget(null)} onDeleted={() => onRefresh?.()} />
      )}
    </div>
  )
}

function ToggleButton({ productId, available }: { productId: string; available: boolean }) {
  const [error, formAction] = useActionState(async () => {
    try {
      await toggleProductAvailability(productId)
      return null
    } catch { return 'Error' }
  }, null)

  return (
    <form action={formAction}>
      <button type="submit"
        className={`px-2 py-0.5 rounded-full text-xs font-medium transition-colors ${
          available
            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            : 'bg-red-50 text-red-700 hover:bg-red-100'
        }`}>
        {available ? 'Sí' : 'No'}
      </button>
    </form>
  )
}
