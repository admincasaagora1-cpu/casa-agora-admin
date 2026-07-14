'use client'

import { useState, useEffect, useTransition } from 'react'
import { TablesGrid } from './tables-grid'
import { ZoneFormDialog } from './zone-form-dialog'
import { TableFormDialog } from './table-form-dialog'
import { DeleteZoneDialog } from './delete-zone-dialog'
import { getZones, getTables } from '@/lib/actions/tables'
import { LoadingOverlay } from '@/components/admin/loading-overlay'

export default function MesasPage() {
  const [tables, setTables] = useState<Record<string, any>[]>([])
  const [zones, setZones] = useState<{ id: string; name: string }[]>([])
  const [showCreateZone, setShowCreateZone] = useState(false)
  const [editZone, setEditZone] = useState<{ id: string; name: string } | null>(null)
  const [deleteZoneTarget, setDeleteZoneTarget] = useState<{ id: string; name: string } | null>(null)
  const [showCreateTable, setShowCreateTable] = useState(false)

  const load = async () => {
    setTables(await getTables())
    setZones(await getZones())
  }

  useEffect(() => { load() }, [])

  const occupiedCount = tables.filter(t => t.status === 'occupied').length
  const freeCount = tables.filter(t => t.status === 'free').length

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Mesas</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {occupiedCount} ocupadas · {freeCount} libres
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowCreateTable(true)}
            className="bg-accent text-accent-foreground px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90">+ Mesa</button>
        </div>
      </div>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Zonas ({zones.length})</h2>
          <button onClick={() => setShowCreateZone(true)}
            className="text-sm text-accent hover:underline">+ Nueva zona</button>
        </div>

        <div className="bg-white rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-5 py-3 font-medium text-muted-foreground">Nombre</th>
                <th className="text-right px-5 py-3 font-medium text-muted-foreground">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {zones.map(zone => (
                <tr key={zone.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-5 py-3 font-medium">{zone.name}</td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => setEditZone(zone)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-accent hover:bg-accent/10 transition-colors" title="Editar zona">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z" />
                        </svg>
                      </button>
                      <button onClick={() => setDeleteZoneTarget(zone)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" title="Eliminar zona">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {zones.length === 0 && (
                <tr><td colSpan={2} className="px-5 py-8 text-center text-muted-foreground">No hay zonas configuradas</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <TablesGrid tables={tables} zones={zones} onRefresh={load} />
      </section>

      {showCreateZone && (
        <ZoneFormDialog onClose={() => { setShowCreateZone(false); load() }} />
      )}
      {editZone && (
        <ZoneFormDialog editZone={editZone} onClose={() => { setEditZone(null); load() }} />
      )}
      {deleteZoneTarget && (
        <DeleteZoneDialog zone={deleteZoneTarget} onClose={() => setDeleteZoneTarget(null)} onDeleted={load} />
      )}
      {showCreateTable && (
        <TableFormDialog zones={zones} onClose={() => { setShowCreateTable(false); load() }} />
      )}
    </div>
  )
}
