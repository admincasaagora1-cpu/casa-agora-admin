'use client'

import { useState } from 'react'
import { CategoryFormDialog } from './category-form-dialog'
import { DeleteCategoryDialog } from './delete-category-dialog'

export function CategoryList({
  categories, onRefresh,
}: {
  categories: Array<{ id: string; name: string; icon: string | null }>
  onRefresh: () => void
}) {
  const [editCategory, setEditCategory] = useState<{ id: string; name: string; icon: string | null } | null>(null)
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<{ id: string; name: string } | null>(null)
  const [showCreate, setShowCreate] = useState(false)

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Categorías ({categories.length})</h2>
        <button onClick={() => setShowCreate(true)}
          className="text-sm text-accent hover:underline">+ Nueva categoría</button>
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
            {categories.map(cat => (
              <tr key={cat.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-5 py-3 font-medium">{cat.name}</td>
                <td className="px-5 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => setEditCategory(cat)}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-accent hover:bg-accent/10 transition-colors" title="Editar categoría">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z" />
                      </svg>
                    </button>
                    <button onClick={() => setDeleteCategoryTarget(cat)}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" title="Eliminar categoría">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr><td colSpan={2} className="px-5 py-8 text-center text-muted-foreground">No hay categorías configuradas</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <CategoryFormDialog onClose={() => { setShowCreate(false); onRefresh() }} />
      )}
      {editCategory && (
        <CategoryFormDialog editCategory={editCategory} onClose={() => { setEditCategory(null); onRefresh() }} />
      )}
      {deleteCategoryTarget && (
        <DeleteCategoryDialog category={deleteCategoryTarget} onClose={() => setDeleteCategoryTarget(null)} onDeleted={onRefresh} />
      )}
    </div>
  )
}
