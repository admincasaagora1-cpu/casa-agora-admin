'use client'

import { useState, useEffect } from 'react'
import { getCategories } from '@/lib/actions/products'
import { CategoryFormDialog } from '../productos/category-form-dialog'
import { DeleteCategoryDialog } from '../productos/delete-category-dialog'

export default function CategoriasPage() {
  const [categories, setCategories] = useState<Array<{ id: string; name: string; icon: string | null }>>([])
  const [showCreate, setShowCreate] = useState(false)
  const [editCategory, setEditCategory] = useState<{ id: string; name: string; icon: string | null } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null)

  const load = async () => setCategories(await getCategories())
  useEffect(() => { load() }, [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Categorías</h1>
          <p className="text-sm text-muted-foreground mt-1">Gestiona las categorías del menú</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="bg-accent text-accent-foreground px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90">+ Categoría</button>
      </div>

      <div className="bg-white rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left px-5 py-3 font-medium text-muted-foreground">Nombre</th>
              <th className="text-left px-5 py-3 font-medium text-muted-foreground">Icono</th>
              <th className="text-right px-5 py-3 font-medium text-muted-foreground">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {categories.map(cat => (
              <tr key={cat.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-5 py-3 font-medium">{cat.name}</td>
                <td className="px-5 py-3 text-muted-foreground">{cat.icon || '—'}</td>
                <td className="px-5 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => setEditCategory(cat)}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-accent hover:bg-accent/10 transition-colors" title="Editar categoría">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z" />
                      </svg>
                    </button>
                    <button onClick={() => setDeleteTarget(cat)}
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
              <tr><td colSpan={3} className="px-5 py-8 text-center text-muted-foreground">No hay categorías configuradas</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showCreate && <CategoryFormDialog onClose={() => { setShowCreate(false); load() }} />}
      {editCategory && <CategoryFormDialog editCategory={editCategory} onClose={() => { setEditCategory(null); load() }} />}
      {deleteTarget && <DeleteCategoryDialog category={deleteTarget} onClose={() => setDeleteTarget(null)} onDeleted={load} />}
    </div>
  )
}
