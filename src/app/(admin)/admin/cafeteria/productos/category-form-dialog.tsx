'use client'

import { useTransition } from 'react'
import { createCategory, updateCategory } from '@/lib/actions/products'
import { LoadingOverlay } from '@/components/admin/loading-overlay'
import { toast } from 'sonner'

const ICONS = ['coffee', 'cake', 'utensils', 'wine', 'cup-soda', 'ice-cream', 'sandwich', 'pizza']

export function CategoryFormDialog({
  editCategory, onClose,
}: {
  editCategory?: { id: string; name: string; icon: string | null } | null
  onClose?: () => void
}) {
  const isEdit = !!editCategory
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      try {
        if (isEdit) {
          await updateCategory(editCategory!.id, formData)
          toast.success('Categoría actualizada')
        } else {
          await createCategory(formData)
          toast.success('Categoría creada')
        }
        onClose?.()
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  return (
    <>
      <LoadingOverlay pending={isPending} message={isEdit ? 'Actualizando categoría...' : 'Creando categoría...'} />
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="text-lg font-semibold">{isEdit ? 'Editar categoría' : 'Nueva categoría'}</h2>

            <div>
              <label className="block text-sm font-medium mb-1">Nombre</label>
              <input name="name" defaultValue={editCategory?.name ?? ''} required disabled={isPending}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50" />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Icono</label>
              <select name="icon" defaultValue={editCategory?.icon ?? ''} disabled={isPending}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50">
                <option value="">Sin icono</option>
                {ICONS.map(icon => <option key={icon} value={icon}>{icon}</option>)}
              </select>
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
