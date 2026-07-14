'use client'

import { useTransition } from 'react'
import { deleteCategory } from '@/lib/actions/products'
import { LoadingOverlay } from '@/components/admin/loading-overlay'
import { toast } from 'sonner'

export function DeleteCategoryDialog({
  category, onClose, onDeleted,
}: {
  category: { id: string; name: string }
  onClose: () => void
  onDeleted: () => void
}) {
  const [isPending, startTransition] = useTransition()

  function handleDelete() {
    startTransition(async () => {
      try {
        await deleteCategory(category.id)
        toast.success('Categoría eliminada')
        onDeleted()
        onClose()
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  return (
    <>
      <LoadingOverlay pending={isPending} message="Eliminando categoría..." />
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6">
          <h2 className="text-lg font-semibold text-destructive">Eliminar categoría</h2>
          <p className="text-sm text-muted-foreground mt-2 mb-4">
            ¿Eliminar la categoría <strong>{category.name}</strong>? Los productos asignados quedarán sin categoría.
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
