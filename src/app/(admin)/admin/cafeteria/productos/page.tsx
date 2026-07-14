'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ProductList } from './product-list'
import { ProductFormDialog } from './product-form-dialog'
import { getStockMovements } from '@/lib/actions/inventory'
import { getProducts, getCategories } from '@/lib/actions/products'

export default function ProductosPage() {
  const [products, setProducts] = useState<Record<string, any>[]>([])
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([])
  const [movements, setMovements] = useState<Record<string, any>[]>([])
  const [showCreateProduct, setShowCreateProduct] = useState(false)
  const [showMovements, setShowMovements] = useState(false)

  const load = async () => {
    setProducts(await getProducts())
    setCategories(await getCategories())
    setMovements(await getStockMovements())
  }

  useEffect(() => { load() }, [])

  const lowStock = products.filter(p => p.stock > 0 && p.stock <= p.stock_alert_threshold)
  const outOfStock = products.filter(p => p.stock <= 0)

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Productos</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {lowStock.length > 0 && <span className="text-amber-600 font-medium">{lowStock.length} bajos · </span>}
            {outOfStock.length > 0 && <span className="text-destructive font-medium">{outOfStock.length} agotados · </span>}
            {products.length} productos
          </p>
        </div>
        <button onClick={() => setShowCreateProduct(true)}
          className="bg-accent text-accent-foreground px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90">+ Producto</button>
      </div>

      <div className="flex items-center justify-between">
        <div />
        <Link href="/admin/cafeteria/categorias"
          className="text-sm text-accent hover:underline">Gestionar categorías →</Link>
      </div>

      <ProductList products={products} categories={categories} onRefresh={load} />

      <div>
        <button onClick={() => setShowMovements(!showMovements)}
          className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
          <svg className={`w-3 h-3 transition-transform ${showMovements ? 'rotate-90' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 18l6-6-6-6" />
          </svg>
          Movimientos ({movements.length})
        </button>

        {showMovements && (
          <div className="mt-3 bg-white rounded-xl border border-border">
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-white">
                  <tr className="border-b border-border">
                    <th className="text-left px-5 py-3 font-medium text-muted-foreground">Fecha</th>
                    <th className="text-left px-5 py-3 font-medium text-muted-foreground">Producto</th>
                    <th className="text-left px-5 py-3 font-medium text-muted-foreground">Tipo</th>
                    <th className="text-right px-5 py-3 font-medium text-muted-foreground">Cantidad</th>
                    <th className="text-right px-5 py-3 font-medium text-muted-foreground">Stock</th>
                    <th className="text-left px-5 py-3 font-medium text-muted-foreground">Notas</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((m: any) => {
                    const typeLabels: Record<string, string> = {
                      purchase: 'Compra', sale: 'Venta', return: 'Devolución',
                      adjustment: 'Ajuste', waste: 'Merma', initial: 'Inicial',
                    }
                    return (
                      <tr key={m.id} className="border-b border-border last:border-0 text-xs">
                        <td className="px-5 py-2 text-muted-foreground whitespace-nowrap">
                          {new Date(m.created_at).toLocaleString('es-CO')}
                        </td>
                        <td className="px-5 py-2">{m.products?.name || '—'}</td>
                        <td className="px-5 py-2">
                          <span className="px-1.5 py-0.5 rounded bg-muted">{typeLabels[m.movement_type] || m.movement_type}</span>
                        </td>
                        <td className={`px-5 py-2 text-right font-medium ${m.quantity < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                          {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                        </td>
                        <td className="px-5 py-2 text-right">{m.stock_before} → {m.stock_after}</td>
                        <td className="px-5 py-2 text-muted-foreground max-w-[200px] truncate">{m.notes || '—'}</td>
                      </tr>
                    )
                  })}
                  {movements.length === 0 && (
                    <tr><td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">Sin movimientos</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {showCreateProduct && (
        <ProductFormDialog categories={categories} onClose={() => { setShowCreateProduct(false); load() }} />
      )}
    </div>
  )
}
