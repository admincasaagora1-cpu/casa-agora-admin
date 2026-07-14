'use client'

import { useState, useEffect, useTransition } from 'react'
import { getRoles, createRole, updateRole, deleteRole } from '@/lib/actions/roles'
import { LoadingOverlay } from '@/components/admin/loading-overlay'
import { toast } from 'sonner'

type Role = { name: string; label: string; description: string | null }

function RoleDialog({ role, onClose }: { role: Role | null; onClose: () => void }) {
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      try {
        if (role) {
          await updateRole(role.name, formData)
          toast.success('Rol actualizado')
        } else {
          await createRole(formData)
          toast.success('Rol creado')
        }
        onClose()
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  return (
    <>
      <LoadingOverlay pending={isPending} message={role ? 'Actualizando rol...' : 'Creando rol...'} />
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="text-lg font-semibold">{role ? 'Editar rol' : 'Nuevo rol'}</h2>

            {!role && (
              <div>
                <label className="block text-sm font-medium mb-1">Identificador *</label>
                <input name="name" required disabled={isPending}
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50" placeholder="ej: supervisor" />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1">Etiqueta *</label>
              <input name="label" defaultValue={role?.label ?? ''} required disabled={isPending}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50" placeholder="ej: Supervisor" />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Descripción</label>
              <input name="description" defaultValue={role?.description ?? ''} disabled={isPending}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-50" placeholder="Qué puede hacer este rol" />
            </div>

            <div className="flex gap-2">
              <button type="submit" disabled={isPending}
                className="flex-1 bg-accent text-accent-foreground py-2 rounded-lg text-sm font-medium disabled:opacity-50">
                {isPending ? 'Guardando...' : role ? 'Guardar cambios' : 'Crear rol'}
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

function DeleteDialog({ role, onClose, onDeleted }: { role: Role; onClose: () => void; onDeleted: () => void }) {
  const [isPending, startTransition] = useTransition()

  const handleDelete = () => {
    startTransition(async () => {
      try {
        await deleteRole(role.name)
        toast.success('Rol eliminado')
        onDeleted()
        onClose()
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  return (
    <>
      <LoadingOverlay pending={isPending} message="Eliminando rol..." />
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6">
          <h2 className="text-lg font-semibold text-destructive mb-2">Eliminar rol</h2>
          <p className="text-sm text-muted-foreground mb-4">
            ¿Eliminar el rol <strong>{role.label}</strong>? Los usuarios con este rol quedarán sin rol asignado.
          </p>
          <div className="flex gap-2">
            <button onClick={handleDelete} disabled={isPending}
              className="flex-1 bg-destructive text-destructive-foreground py-2 rounded-lg text-sm font-medium disabled:opacity-50">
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

export default function RolesPage() {
  const [roles, setRoles] = useState<Role[]>([])
  const [showCreate, setShowCreate] = useState(false)
  const [editRole, setEditRole] = useState<Role | null>(null)
  const [deleteRole_target, setDeleteRoleTarget] = useState<Role | null>(null)

  const load = async () => {
    const data = await getRoles()
    setRoles(data)
  }

  useEffect(() => { load() }, [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Roles</h1>
          <p className="text-sm text-muted-foreground mt-1">Gestiona los roles del sistema</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="bg-accent text-accent-foreground px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90">
          + Nuevo rol
        </button>
      </div>

      <div className="bg-white rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="text-left px-5 py-3 font-medium">Identificador</th>
              <th className="text-left px-5 py-3 font-medium">Etiqueta</th>
              <th className="text-left px-5 py-3 font-medium">Descripción</th>
              <th className="text-right px-5 py-3 font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {roles.map(r => (
              <tr key={r.name} className="border-b border-border last:border-0 hover:bg-muted/20">
                <td className="px-5 py-3 font-mono text-xs">{r.name}</td>
                <td className="px-5 py-3 font-medium">{r.label}</td>
                <td className="px-5 py-3 text-muted-foreground text-xs">{r.description || '—'}</td>
                <td className="px-5 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => setEditRole(r)}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-accent hover:bg-accent/10 transition-colors" title="Editar rol">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z" />
                      </svg>
                    </button>
                    <button onClick={() => setDeleteRoleTarget(r)}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" title="Eliminar rol">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {roles.length === 0 && (
              <tr><td colSpan={4} className="px-5 py-8 text-center text-muted-foreground">No hay roles configurados</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showCreate && <RoleDialog role={null} onClose={() => { setShowCreate(false); load() }} />}
      {editRole && <RoleDialog role={editRole} onClose={() => { setEditRole(null); load() }} />}
      {deleteRole_target && (
        <DeleteDialog role={deleteRole_target} onClose={() => setDeleteRoleTarget(null)} onDeleted={load} />
      )}
    </div>
  )
}
