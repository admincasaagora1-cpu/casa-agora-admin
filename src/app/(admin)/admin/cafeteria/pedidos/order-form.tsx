'use client'

import { useState, useActionState } from 'react'
import { createOrder } from '@/lib/actions/orders'
import { useRouter } from 'next/navigation'

export function OrderForm({
  products, categories, activeTabs, openTableId,
}: {
  products: Array<Record<string, any>>
  categories: Array<Record<string, any>>
  activeTabs: Array<Record<string, any>>
  openTableId: string | null
}) {
  const router = useRouter()
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [cart, setCart] = useState<Array<{ product_id: string; name: string; quantity: number; price: number; notes: string }>>([])
  const [selectedTabId, setSelectedTabId] = useState<string | null>(null)
  const [result, setResult] = useState<{ id: string; total: number } | null>(null)

  const filteredProducts = categoryFilter === 'all'
    ? products
    : products.filter((p: any) => p.category_id === categoryFilter)

  const availableTabs = openTableId
    ? activeTabs.filter((t: any) => t.table_id === openTableId || true)
    : activeTabs

  if (!selectedTabId && availableTabs.length > 0) {
    // Auto-select first tab
  }

  const addToCart = (product: any) => {
    setCart(prev => {
      const existing = prev.find(item => item.product_id === product.id)
      if (existing) {
        return prev.map(item =>
          item.product_id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }
      return [...prev, { product_id: product.id, name: product.name, quantity: 1, price: product.price, notes: '' }]
    })
  }

  const updateQty = (productId: string, delta: number) => {
    setCart(prev => prev.map(item =>
      item.product_id === productId
        ? { ...item, quantity: Math.max(1, item.quantity + delta) }
        : item
    ).filter(item => item.quantity > 0))
  }

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product_id !== productId))
  }

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)

  const handleSubmit = async (formData: FormData) => {
    const tabId = formData.get('tab_id') as string
    if (!tabId) return

    try {
      const items = cart.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity,
        notes: item.notes || undefined,
      }))
      const res = await createOrder(tabId, items)
      setResult(res)
      setCart([])
    } catch (e: any) {
      alert(e.message)
    }
  }

  if (result) {
    return (
      <div className="bg-white rounded-xl border border-border p-5 space-y-3">
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
          <p className="font-medium text-emerald-800">Pedido creado</p>
          <p className="text-sm text-emerald-600">Total: ${result.total.toLocaleString('es-CO')}</p>
        </div>
        <button onClick={() => setResult(null)}
          className="w-full bg-accent text-accent-foreground py-2 rounded-lg text-sm font-medium">
          Nuevo pedido
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-border p-4">
        <h3 className="font-semibold mb-3">Productos</h3>

        <div className="flex gap-1 flex-wrap mb-3">
          <button onClick={() => setCategoryFilter('all')}
            className={`px-2 py-1 text-xs rounded ${categoryFilter === 'all' ? 'bg-accent text-accent-foreground' : 'bg-muted'}`}>
            Todos
          </button>
          {categories.map((c: any) => (
            <button key={c.id} onClick={() => setCategoryFilter(c.id)}
              className={`px-2 py-1 text-xs rounded ${categoryFilter === c.id ? 'bg-accent text-accent-foreground' : 'bg-muted'}`}>
              {c.name}
            </button>
          ))}
        </div>

        <div className="space-y-1 max-h-80 overflow-y-auto">
          {filteredProducts.map((product: any) => (
            <button
              key={product.id}
              onClick={() => addToCart(product)}
              disabled={!product.available || product.stock <= 0}
              className={`w-full flex items-center justify-between p-2 rounded-lg text-sm transition-colors ${
                !product.available || product.stock <= 0
                  ? 'opacity-40 cursor-not-allowed'
                  : 'hover:bg-muted'
              }`}
            >
              <div className="text-left">
                <p>{product.name}</p>
                <p className="text-xs text-muted-foreground">
                  {product.stock <= 0 ? 'Agotado' : `Stock: ${product.stock}`}
                </p>
              </div>
              <p className="font-medium">${Number(product.price).toLocaleString('es-CO')}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border p-4">
        <h3 className="font-semibold mb-3">
          Pedido ({cart.length} items · ${cartTotal.toLocaleString('es-CO')})
        </h3>

        {availableTabs.length === 0 && (
          <p className="text-sm text-muted-foreground mb-3">Selecciona una mesa en el panel de la izquierda</p>
        )}

        {cart.length === 0 ? (
          <p className="text-sm text-muted-foreground">Selecciona productos del menú</p>
        ) : (
          <div className="space-y-2 mb-3">
            {cart.map(item => (
              <div key={item.product_id} className="flex items-center justify-between text-sm py-1">
                <div className="flex-1">
                  <p>{item.name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => updateQty(item.product_id, -1)}
                    className="w-6 h-6 rounded bg-muted text-xs font-medium">−</button>
                  <span className="w-6 text-center font-medium">{item.quantity}</span>
                  <button onClick={() => updateQty(item.product_id, 1)}
                    className="w-6 h-6 rounded bg-muted text-xs font-medium">+</button>
                  <button onClick={() => removeFromCart(item.product_id)}
                    className="text-xs text-destructive hover:underline ml-1">Eliminar</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {cart.length > 0 && (
          <form action={handleSubmit} className="space-y-2">
            <select name="tab_id" required className="w-full px-3 py-2 border border-border rounded-lg text-sm">
              <option value="">Seleccionar cuenta</option>
              {activeTabs.map((t: any) => (
                <option key={t.id} value={t.id}>
                  Mesa {t.tables?.number} — ${Number(t.total).toLocaleString('es-CO')}
                </option>
              ))}
            </select>
            <button type="submit"
              className="w-full bg-accent text-accent-foreground py-2 rounded-lg text-sm font-medium">
              Enviar pedido a cocina
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
