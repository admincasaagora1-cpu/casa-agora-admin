'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  openTab, createOrder, closeTab, getOrdersForTab, getTabById,
  updateOrderItem, deleteOrderItem, deleteOrder, cancelTab,
} from '@/lib/actions/orders'
import { LoadingOverlay } from '@/components/admin/loading-overlay'
import { toast } from 'sonner'

type Mode = 'viewing' | 'ordering' | 'closing'

export function TableDialog({
  table, tab, products, categories, onClose,
}: {
  table: Record<string, any>
  tab: Record<string, any> | null
  products: Array<Record<string, any>>
  categories: Array<Record<string, any>>
  onClose: () => void
}) {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>(tab ? 'viewing' : 'viewing')
  const [orders, setOrders] = useState<Array<Record<string, any>>>([])
  const [activeTab, setActiveTab] = useState<Record<string, any> | null>(tab)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [cart, setCart] = useState<Array<{ product_id: string; name: string; quantity: number; price: number }>>([])
  const [confirmingItem, setConfirmingItem] = useState<string | null>(null)
  const [confirmingOrder, setConfirmingOrder] = useState<string | null>(null)
  const [confirmingCancelTab, setConfirmingCancelTab] = useState(false)
  const [confirmingSubmitOrder, setConfirmingSubmitOrder] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [initialLoading, setInitialLoading] = useState(!!tab)

  useEffect(() => {
    if (activeTab) {
      setInitialLoading(true)
      loadData().then(() => setInitialLoading(false))
    }
  }, [activeTab?.id])

  async function loadData() {
    const [updatedTab, newOrders] = await Promise.all([
      getTabById(activeTab!.id),
      getOrdersForTab(activeTab!.id),
    ])
    if (updatedTab) setActiveTab(updatedTab)
    setOrders(newOrders)
  }

  const filteredProducts = categoryFilter === 'all'
    ? products
    : products.filter((p: any) => p.category_id === categoryFilter)

  function addToCart(product: any) {
    setCart(prev => {
      const existing = prev.find(i => i.product_id === product.id)
      if (existing) {
        return prev.map(i =>
          i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        )
      }
      return [...prev, { product_id: product.id, name: product.name, quantity: 1, price: product.price }]
    })
  }

  function updateQty(productId: string, delta: number) {
    setCart(prev => prev.map(i =>
      i.product_id === productId ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i
    ).filter(i => i.quantity > 0))
  }

  function removeFromCart(productId: string) {
    setCart(prev => prev.filter(i => i.product_id !== productId))
  }

  const cartTotal = cart.reduce((s, i) => s + i.price * i.quantity, 0)

  async function handleOpenTab() {
    startTransition(async () => {
      try {
        const newTab = await openTab(table.id)
        setActiveTab(newTab ?? tab)
        setMode('ordering')
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  async function handleCreateOrder() {
    if (!activeTab || cart.length === 0) return
    startTransition(async () => {
      try {
        const items = cart.map(i => ({ product_id: i.product_id, quantity: i.quantity }))
        await createOrder(activeTab.id, items)
        toast.success('Pedido enviado a cocina')
        onClose()
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  async function handleUpdateItem(itemId: string, qty: number) {
    startTransition(async () => {
      try {
        await updateOrderItem(itemId, qty)
        await loadData()
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  async function handleConfirmDeleteItem(itemId: string) {
    setConfirmingItem(null)
    startTransition(async () => {
      try {
        await deleteOrderItem(itemId)
        await loadData()
        toast.success('Item eliminado')
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  async function handleConfirmDeleteOrder(orderId: string) {
    setConfirmingOrder(null)
    startTransition(async () => {
      try {
        await deleteOrder(orderId)
        await loadData()
        toast.success('Pedido cancelado')
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  async function handleConfirmCancelTab() {
    if (!activeTab) return
    setConfirmingCancelTab(false)
    startTransition(async () => {
      try {
        await cancelTab(activeTab.id)
        toast.success('Cuenta cancelada')
        setActiveTab(null)
        setOrders([])
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  function handleCloseTab() {
    setMode('closing')
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleString('es-CO', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })
  }

  const canCancelTab = activeTab && orders.every((o: any) => o.status === 'cancelled')

  return (
    <>
      <LoadingOverlay pending={isPending} message="Procesando..." />
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto mx-4"
          onClick={e => e.stopPropagation()}>

          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-white z-10">
            <div>
              <h2 className="text-lg font-semibold">Mesa {table.number}</h2>
              <p className="text-xs text-muted-foreground">
                {table.zones?.name || '—'} · {activeTab
                  ? `Cuenta: $${Number(activeTab.total).toLocaleString('es-CO')}`
                  : 'Libre'}
              </p>
            </div>
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="p-5 space-y-4">
            {/* --- VIEWING MODE --- */}
            {mode === 'viewing' && (
              <>
                {initialLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                      <p className="text-sm text-muted-foreground">Cargando pedidos...</p>
                    </div>
                  </div>
                ) : !activeTab ? (
                  <div className="text-center py-8 space-y-4">
                    <p className="text-muted-foreground">No hay cuenta activa</p>
                    <button onClick={handleOpenTab}
                      className="bg-accent text-accent-foreground px-6 py-2 rounded-lg text-sm font-medium">
                      Abrir cuenta
                    </button>
                  </div>
                ) : (
                  <>
                    {orders.length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-4">No hay pedidos en esta cuenta</p>
                    )}

                    {orders.map((order: any) => {
                      const nonCancelled = order.status !== 'cancelled'
                      return (
                        <div key={order.id} className="bg-muted/30 rounded-xl border border-border px-4 py-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                Pedido #{order.id.slice(0, 6)}
                              </span>
                              <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                                order.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                                order.status === 'in_kitchen' ? 'bg-blue-100 text-blue-700' :
                                order.status === 'ready' ? 'bg-emerald-100 text-emerald-700' :
                                order.status === 'delivered' ? 'bg-gray-100 text-gray-500' :
                                'bg-red-100 text-red-600'
                              }`}>
                                {order.status === 'pending' ? 'Pendiente' :
                                 order.status === 'in_kitchen' ? 'En cocina' :
                                 order.status === 'ready' ? 'Listo' :
                                 order.status === 'delivered' ? 'Entregado' :
                                 'Cancelado'}
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-[10px] text-muted-foreground">
                                {formatDate(order.created_at)}
                              </span>
                              {nonCancelled && order.status !== 'delivered' && (
                                <button onClick={() => setConfirmingOrder(order.id)}
                                  className="text-xs text-destructive hover:underline">
                                  Eliminar pedido
                                </button>
                              )}
                            </div>
                          </div>

                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-border text-xs text-muted-foreground">
                                <th className="text-left py-1 font-medium">Producto</th>
                                <th className="text-center py-1 font-medium">Cant.</th>
                                <th className="text-right py-1 font-medium">Precio</th>
                                <th className="text-right py-1 font-medium"></th>
                              </tr>
                            </thead>
                            <tbody>
                              {(order.order_items ?? []).map((item: any) => {
                                const itemName = item.products?.name || '—'
                                return (
                                  <tr key={item.id} className="border-b border-border/50 last:border-0">
                                    <td className="py-1.5">{itemName}</td>
                                    <td className="py-1.5 text-center">
                                      {nonCancelled ? (
                                        <div className="inline-flex items-center gap-1">
<button onClick={() => item.quantity === 1
  ? setConfirmingItem(item.id)
  : handleUpdateItem(item.id, item.quantity - 1)}
  className="w-5 h-5 rounded bg-muted text-xs font-medium hover:bg-muted/80">−</button>
                                          <span className="w-6 text-center font-medium text-xs">{item.quantity}</span>
                                          <button onClick={() => handleUpdateItem(item.id, item.quantity + 1)}
                                            className="w-5 h-5 rounded bg-muted text-xs font-medium hover:bg-muted/80">+</button>
                                        </div>
                                      ) : (
                                        <span>{item.quantity}</span>
                                      )}
                                    </td>
                                    <td className="py-1.5 text-right font-medium">
                                      ${Number(item.subtotal).toLocaleString('es-CO')}
                                    </td>
                                    <td className="py-1.5 text-right">
                                      {nonCancelled && (
                                        <button onClick={() => setConfirmingItem(item.id)}
                                          className="text-xs text-destructive hover:underline">Eliminar</button>
                                      )}
                                    </td>
                                  </tr>
                                )
                              })}
                            </tbody>
                            <tfoot>
                              <tr className="border-t border-border">
                                <td colSpan={3} className="py-1.5 text-right text-sm font-semibold">
                                  Total pedido: ${Number(
                                    (order.order_items ?? []).reduce((s: number, i: any) => s + Number(i.subtotal), 0)
                                  ).toLocaleString('es-CO')}
                                </td>
                                <td></td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      )
                    })}

                    <div className="flex gap-2 pt-2">
                      <button onClick={() => setMode('ordering')}
                        className="flex-1 bg-accent text-accent-foreground py-2 rounded-lg text-sm font-medium">
                        Agregar productos
                      </button>
                      <button onClick={handleCloseTab}
                        className="flex-1 bg-emerald-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-emerald-700">
                        Cerrar cuenta
                      </button>
                    </div>

                    {canCancelTab && (
                      <div className="pt-1">
                        <button onClick={() => setConfirmingCancelTab(true)}
                          className="text-xs text-destructive hover:underline">
                          Cancelar cuenta (liberar mesa)
                        </button>
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {/* --- ORDERING MODE --- */}
            {mode === 'ordering' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Productos</h3>
                  <button onClick={() => setMode(activeTab ? 'viewing' : 'viewing')}
                    className="text-xs text-muted-foreground hover:text-foreground">
                    ← Volver a pedidos
                  </button>
                </div>

                {/* Category filter */}
                <div className="flex gap-1 flex-wrap">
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

                {/* Product list (always visible) */}
                <div className="space-y-1 max-h-60 overflow-y-auto border border-border rounded-lg p-2">
                  {filteredProducts.map((product: any) => {
                    const inCart = cart.find(i => i.product_id === product.id)
                    return (
                      <button key={product.id} onClick={() => addToCart(product)}
                        disabled={!product.available || product.stock <= 0}
                        className={`w-full flex items-center justify-between p-2 rounded-lg text-sm transition-colors ${
                          !product.available || product.stock <= 0
                            ? 'opacity-40 cursor-not-allowed'
                            : inCart ? 'bg-accent/10 hover:bg-accent/20' : 'hover:bg-muted'
                        }`}>
                        <div className="text-left">
                          <p>{product.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {product.stock <= 0 ? 'Agotado' : `Stock: ${product.stock}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {inCart && <span className="text-[10px] bg-accent text-accent-foreground px-1.5 py-0.5 rounded font-medium">{inCart.quantity}</span>}
                          <p className="font-medium">${Number(product.price).toLocaleString('es-CO')}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>

                {/* Cart summary (always visible when has items) */}
                {cart.length > 0 && (
                  <div className="bg-muted/30 rounded-xl border border-border p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-sm">Carrito ({cart.length} items)</h4>
                      <button onClick={() => setCart([])}
                        className="text-xs text-muted-foreground hover:text-foreground">
                        Limpiar
                      </button>
                    </div>
                    {cart.map(item => (
                      <div key={item.product_id} className="flex items-center justify-between text-sm py-1">
                        <p className="flex-1">{item.name}</p>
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
                    <div className="border-t border-border pt-3 flex items-center justify-between">
                      <span className="font-semibold">Total: ${cartTotal.toLocaleString('es-CO')}</span>
                      <button onClick={() => setConfirmingSubmitOrder(true)}
                        className="bg-accent text-accent-foreground px-5 py-2 rounded-lg text-sm font-medium">
                        Enviar a cocina
                      </button>
                    </div>
                  </div>
                )}

                {cart.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-2">
                    Selecciona productos para agregar al pedido
                  </p>
                )}
              </div>
            )}

            {/* --- CLOSING MODE --- */}
            {mode === 'closing' && activeTab && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Cerrar cuenta</h3>
                  <button onClick={() => setMode('viewing')}
                    className="text-xs text-muted-foreground hover:text-foreground">
                    ← Volver
                  </button>
                </div>

                <p className="text-sm">
                  Total a cobrar: <strong>${Number(activeTab.total).toLocaleString('es-CO')}</strong>
                </p>

                <form action={async (formData: FormData) => {
                  startTransition(async () => {
                    try {
                      await closeTab(activeTab.id, formData)
                      toast.success('Cuenta cerrada')
                      onClose()
                      router.refresh()
                    } catch (e: any) {
                      toast.error(e.message)
                    }
                  })
                }} className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">Método de pago</label>
                    <select name="payment_method" required
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm">
                      <option value="cash">Efectivo</option>
                      <option value="card">Tarjeta</option>
                      <option value="transfer">Transferencia</option>
                      <option value="mixed">Mixto</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Notas</label>
                    <input name="notes"
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm" />
                  </div>
                  <div className="flex gap-2">
                    <button type="submit"
                      className="flex-1 bg-emerald-600 text-white py-2 rounded-lg text-sm font-medium">
                      Confirmar cobro
                    </button>
                    <button type="button" onClick={() => setMode('viewing')}
                      className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-muted">
                      Cancelar
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirm delete item */}
      {confirmingItem && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50" onClick={() => setConfirmingItem(null)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 mx-4" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-destructive">Eliminar item</h2>
            <p className="text-sm text-muted-foreground mt-2 mb-4">
              ¿Eliminar este item del pedido? Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-2">
              <button onClick={() => handleConfirmDeleteItem(confirmingItem)}
                className="flex-1 bg-destructive text-destructive-foreground py-2 rounded-lg text-sm font-medium hover:opacity-90">
                Eliminar
              </button>
              <button onClick={() => setConfirmingItem(null)}
                className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-muted">Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm delete order */}
      {confirmingOrder && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50" onClick={() => setConfirmingOrder(null)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 mx-4" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-destructive">Eliminar pedido</h2>
            <p className="text-sm text-muted-foreground mt-2 mb-4">
              ¿Cancelar este pedido completo? Esta acción no se puede deshacer y se restaurará el stock.
            </p>
            <div className="flex gap-2">
              <button onClick={() => handleConfirmDeleteOrder(confirmingOrder)}
                className="flex-1 bg-destructive text-destructive-foreground py-2 rounded-lg text-sm font-medium hover:opacity-90">
                Eliminar pedido
              </button>
              <button onClick={() => setConfirmingOrder(null)}
                className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-muted">Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm submit order */}
      {confirmingSubmitOrder && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50" onClick={() => setConfirmingSubmitOrder(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 mx-4" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-semibold">Enviar pedido a cocina</h2>
            <div className="mt-3 space-y-1.5 text-sm">
              {cart.map(item => (
                <div key={item.product_id} className="flex justify-between">
                  <span>{item.name} × {item.quantity}</span>
                  <span className="font-medium">${(item.price * item.quantity).toLocaleString('es-CO')}</span>
                </div>
              ))}
              <div className="border-t border-border pt-1.5 mt-1.5 flex justify-between font-semibold">
                <span>Total</span>
                <span>${cartTotal.toLocaleString('es-CO')}</span>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={() => { setConfirmingSubmitOrder(false); handleCreateOrder() }}
                className="flex-1 bg-accent text-accent-foreground py-2 rounded-lg text-sm font-medium">
                Confirmar
              </button>
              <button onClick={() => setConfirmingSubmitOrder(false)}
                className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-muted">Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm cancel tab */}
      {confirmingCancelTab && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50" onClick={() => setConfirmingCancelTab(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 mx-4" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-destructive">Cancelar cuenta</h2>
            <p className="text-sm text-muted-foreground mt-2 mb-4">
              ¿Cancelar esta cuenta y liberar la mesa? Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-2">
              <button onClick={handleConfirmCancelTab}
                className="flex-1 bg-destructive text-destructive-foreground py-2 rounded-lg text-sm font-medium hover:opacity-90">
                Cancelar cuenta
              </button>
              <button onClick={() => setConfirmingCancelTab(false)}
                className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-muted">Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
