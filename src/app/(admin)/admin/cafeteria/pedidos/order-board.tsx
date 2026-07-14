'use client'

import { useState } from 'react'
import { TableDialog } from './table-dialog'

export function OrderBoard({
  tables, activeTabs, products, categories,
}: {
  tables: Array<Record<string, any>>
  activeTabs: Array<Record<string, any>>
  products: Array<Record<string, any>>
  categories: Array<Record<string, any>>
}) {
  const [selectedTable, setSelectedTable] = useState<Record<string, any> | null>(null)
  const tabMap = new Map(activeTabs.map((t: any) => [t.table_id, t]))

  const selectedTab = selectedTable ? tabMap.get(selectedTable.id) : null

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {tables.filter((t: any) => t.active).map((table: any) => {
          const tab = tabMap.get(table.id)
          const occupied = !!tab
          return (
            <button
              key={table.id}
              onClick={() => setSelectedTable(table)}
              className={`p-4 rounded-xl border text-left text-sm transition-all ${
                occupied
                  ? 'bg-amber-50 border-amber-200 hover:border-amber-400'
                  : 'bg-white border-border hover:border-accent'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="font-bold text-base">{table.number}</p>
                <span className={`w-2.5 h-2.5 rounded-full ${
                  occupied ? 'bg-amber-500' : 'bg-emerald-500'
                }`} />
              </div>
              <p className="text-xs text-muted-foreground">{table.zones?.name || '—'}</p>
              <p className={`text-xs mt-1.5 font-medium ${
                occupied ? 'text-amber-600' : 'text-emerald-600'
              }`}>
                {occupied ? `Cuenta: $${Number(tab.total).toLocaleString('es-CO')}` : 'Libre'}
              </p>
            </button>
          )
        })}
      </div>

      {selectedTable && (
        <TableDialog
          table={selectedTable}
          tab={selectedTab}
          products={products}
          categories={categories}
          onClose={() => setSelectedTable(null)}
        />
      )}
    </>
  )
}
