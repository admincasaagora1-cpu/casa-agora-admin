'use client'

import { useTransition } from 'react'
import { deleteZone } from '@/lib/actions/tables'
import { LoadingOverlay } from '@/components/admin/loading-overlay'
import { toast } from 'sonner'

export function DeleteZoneDialog({
  zone, onClose, onDeleted,
}: {
  zone: { id: string; name: string }
  onClose: () => void
  onDeleted: () => void
}) {
  const [isPending, startTransition] = useTransition()

  function handleDelete() {
    startTransition(async () => {
      try {
        await deleteZone(zone.id)
        toast.success('Zona eliminada')
        onDeleted()
        onClose()
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  return (
    <>
      <LoadingOverlay pending={isPending} message="Eliminando zona..." />
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6">
          <h2 className="text-lg font-semibold text-destructive">Eliminar zona</h2>
          <p className="text-sm text-muted-foreground mt-2 mb-4">
            ¿Eliminar la zona <strong>{zone.name}</strong>? Las mesas asignadas quedarán sin zona.
          </p>
          <div className="flex gap-2">
            <button onClick={handleDelete} disabled={isPending}
              className="flex-1 bg-destructive text-destructive-foreground py-2 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50">
              {isPending ? 'Eliminando...' : 'Eliminar'}
            </button>
            <button onClick={onClose}
              className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-muted">Cancelar</button>
          </div>
        </div>
      </div>
    </>
  )
}
