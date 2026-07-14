'use client'

import { useTransition } from 'react'
import { createTable, updateTable } from '@/lib/actions/tables'
import { LoadingOverlay } from '@/components/admin/loading-overlay'
import { toast } from 'sonner'

export function TableFormDialog({
  zones, editTable, onClose,
}: {
  zones: Array<{ id: string; name: string }>
  editTable?: Record<string, any> | null
  onClose?: () => void
}) {
  const isEdit = !!editTable
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      try {
        if (isEdit) {
          await updateTable(editTable.id, formData)
          toast.success('Mesa actualizada')
        } else {
          await createTable(formData)
          toast.success('Mesa creada')
        }
        onClose?.()
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  return (
    <>
      <LoadingOverlay pending={isPending} message={isEdit ? 'Actualizando mesa...' : 'Creando mesa...'} />
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="text-lg font-semibold">{isEdit ? 'Editar mesa' : 'Nueva mesa'}</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Número *</label>
                <input name="number" defaultValue={editTable?.number ?? ''} required disabled={isPending}
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50" placeholder="M1" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Capacidad</label>
                <input name="capacity" type="number" min="1" defaultValue={editTable?.capacity ?? 4} disabled={isPending}
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Zona</label>
              <select name="zone_id" defaultValue={editTable?.zone_id ?? ''} disabled={isPending}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50">
                <option value="">Sin zona</option>
                {zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input id="table-active" name="active" type="checkbox" defaultChecked={editTable?.active !== false} disabled={isPending}
                className="rounded border-border" />
              <label htmlFor="table-active" className="text-sm">Activa</label>
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={isPending}
                className="flex-1 bg-accent text-accent-foreground py-2 rounded-lg text-sm font-medium disabled:opacity-50">
                {isPending ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear'}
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
