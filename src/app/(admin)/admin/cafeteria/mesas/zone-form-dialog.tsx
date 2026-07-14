'use client'

import { useTransition } from 'react'
import { createZone, updateZone } from '@/lib/actions/tables'
import { LoadingOverlay } from '@/components/admin/loading-overlay'
import { toast } from 'sonner'

export function ZoneFormDialog({
  editZone, onClose,
}: {
  editZone?: { id: string; name: string } | null
  onClose?: () => void
}) {
  const isEdit = !!editZone
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      try {
        if (isEdit) {
          await updateZone(editZone!.id, formData)
          toast.success('Zona actualizada')
        } else {
          await createZone(formData)
          toast.success('Zona creada')
        }
        onClose?.()
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  return (
    <>
      <LoadingOverlay pending={isPending} message={isEdit ? 'Actualizando zona...' : 'Creando zona...'} />
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="text-lg font-semibold">{isEdit ? 'Editar zona' : 'Nueva zona'}</h2>
            <div>
              <label className="block text-sm font-medium mb-1">Nombre</label>
              <input name="name" defaultValue={editZone?.name ?? ''} required disabled={isPending}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50" />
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
