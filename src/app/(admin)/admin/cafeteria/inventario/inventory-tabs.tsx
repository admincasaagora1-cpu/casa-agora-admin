'use client'

import { useState } from 'react'
import { PurchaseForm } from './purchase-form'
import { AdjustmentForm } from './adjustment-form'

type Tab = 'stock' | 'movements' | 'purchases' | 'adjustments'

export function InventoryTabs({
  products, movements,
}: {
  products: Array<Record<string, any>>
  movements: Array<Record<string, any>>
}) {
  const [tab, setTab] = useState<Tab>('stock')

  const tabs: { id: Tab; label: string }[] = [
    { id: 'stock', label: 'Stock actual' },
    { id: 'movements', label: 'Movimientos' },
    { id: 'purchases', label: 'Compras' },
    { id: 'adjustments', label: 'Ajustes' },
  ]

  return (
    <div>
      <div className="flex gap-1 bg-muted rounded-lg p-1 mb-4 w-fit">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
              tab === t.id ? 'bg-white shadow-sm font-medium' : 'hover:bg-white/50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'stock' && <StockTable products={products} />}
      {tab === 'movements' && <MovementsTable movements={movements} />}
      {tab === 'purchases' && <PurchaseForm products={products} />}
      {tab === 'adjustments' && <AdjustmentForm products={products} />}
    </div>
  )
}

function StockTable({ products }: { products: Array<Record<string, any>> }) {
  return (
    <div className="bg-white rounded-xl border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left px-5 py-3 font-medium text-muted-foreground">Producto</th>
            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Stock</th>
            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Umbral</th>
            <th className="text-center px-5 py-3 font-medium text-muted-foreground">Estado</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p: any) => {
            const status = p.stock <= 0 ? 'agotado' : p.stock <= p.stock_alert_threshold ? 'bajo' : 'ok'
            return (
              <tr key={p.id} className="border-b border-border last:border-0">
                <td className="px-5 py-3">{p.name}</td>
                <td className={`px-5 py-3 text-right font-medium ${
                  status === 'agotado' ? 'text-destructive' : status === 'bajo' ? 'text-amber-600' : ''
                }`}>{p.stock}</td>
                <td className="px-5 py-3 text-right text-muted-foreground">{p.stock_alert_threshold}</td>
                <td className="px-5 py-3 text-center">
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                    status === 'agotado' ? 'bg-red-50 text-red-700' :
                    status === 'bajo' ? 'bg-amber-50 text-amber-700' :
                    'bg-emerald-50 text-emerald-700'
                  }`}>
                    {status === 'agotado' ? 'Agotado' : status === 'bajo' ? 'Bajo' : 'OK'}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function MovementsTable({ movements }: { movements: Array<Record<string, any>> }) {
  const typeLabels: Record<string, string> = {
    purchase: 'Compra', sale: 'Venta', return: 'Devolución',
    adjustment: 'Ajuste', waste: 'Merma', initial: 'Inicial',
  }

  return (
    <div className="bg-white rounded-xl border border-border">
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
            {movements.map((m: any) => (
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
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
