'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { TableFormDialog } from './table-form-dialog'
import { DeleteTableDialog } from './delete-table-dialog'
import { LoadingOverlay } from '@/components/admin/loading-overlay'

export function TablesGrid({
  tables, zones, onRefresh,
}: {
  tables: Array<Record<string, any>>
  zones: Array<{ id: string; name: string }>
  onRefresh?: () => void
}) {
  const router = useRouter()
  const [filterZone, setFilterZone] = useState<string>('all')
  const [editTable, setEditTable] = useState<Record<string, any> | null>(null)
  const [deleteTableTarget, setDeleteTableTarget] = useState<Record<string, any> | null>(null)

  const zoneMap = new Map(zones.map(z => [z.id, z.name]))
  const zoneIds = [...new Set(tables.map((t: any) => t.zone_id).filter(Boolean))]

  const filtered = filterZone === 'all'
    ? tables
    : tables.filter((t: any) => t.zone_id === filterZone)

  return (
    <>
      <div>
        <div className="flex gap-2 mb-4 flex-wrap">
          <button onClick={() => setFilterZone('all')}
            className={`px-3 py-1.5 text-sm rounded-lg ${filterZone === 'all' ? 'bg-accent text-accent-foreground' : 'bg-muted hover:bg-muted/80'}`}>
            Todas
          </button>
          {zoneIds.map(zid => (
            <button key={zid} onClick={() => setFilterZone(zid)}
              className={`px-3 py-1.5 text-sm rounded-lg ${filterZone === zid ? 'bg-accent text-accent-foreground' : 'bg-muted hover:bg-muted/80'}`}>
              {zoneMap.get(zid) || 'Sin zona'}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-border">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-5 py-3 font-medium text-muted-foreground">Número</th>
                  <th className="text-left px-5 py-3 font-medium text-muted-foreground">Zona</th>
                  <th className="text-left px-5 py-3 font-medium text-muted-foreground">Capacidad</th>
                  <th className="text-left px-5 py-3 font-medium text-muted-foreground">Estado</th>
                  <th className="text-right px-5 py-3 font-medium text-muted-foreground">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((table: any) => (
                  <tr key={table.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                    <td className="px-5 py-3">
                      <button onClick={() => router.push(table.status === 'free'
                        ? `/admin/cafeteria/pedidos?open=${table.id}`
                        : `/admin/cafeteria/pedidos?table=${table.id}`
                      )}
                        className="font-medium text-accent hover:underline text-left">
                        {table.number}
                      </button>
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{table.zones?.name || '—'}</td>
                    <td className="px-5 py-3">{table.capacity} pers.</td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        table.status === 'free'
                          ? 'bg-emerald-50 text-emerald-700'
                          : table.status === 'occupied'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-blue-50 text-blue-700'
                      }`}>
                        {table.status === 'free' ? 'Libre' : table.status === 'occupied' ? 'Ocupada' : 'Reservada'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => setEditTable(table)}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-accent hover:bg-accent/10 transition-colors" title="Editar mesa">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z" />
                          </svg>
                        </button>
                        <button onClick={() => setDeleteTableTarget(table)}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" title="Eliminar mesa">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">No hay mesas en esta zona</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {editTable && (
        <TableFormDialog zones={zones} editTable={editTable} onClose={() => setEditTable(null)} />
      )}
      {deleteTableTarget && (
        <DeleteTableDialog table={deleteTableTarget} onClose={() => setDeleteTableTarget(null)} onDeleted={onRefresh ?? (() => {})} />
      )}
    </>
  )
}
