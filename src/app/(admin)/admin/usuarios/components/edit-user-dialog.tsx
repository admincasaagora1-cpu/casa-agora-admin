'use client'

import { useState, useEffect, useTransition } from 'react'
import { updateUser, updateUserEmail, resetUserPassword } from '@/lib/actions/auth'
import { getRoles } from '@/lib/actions/roles'
import { LoadingOverlay } from '@/components/admin/loading-overlay'
import { toast } from 'sonner'

export function EditUserDialog({
  userId, fullName, email, role, active, onClose,
}: {
  userId: string
  fullName: string | null
  email: string
  role: string
  active: boolean
  onClose: () => void
}) {
  const [roles, setRoles] = useState<{ name: string; label: string }[]>([])
  const [showResetPwd, setShowResetPwd] = useState(false)
  const [newPassword, setNewPassword] = useState<string | null>(null)
  const [resetError, setResetError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    getRoles().then(setRoles).catch(() => {})
  }, [])

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      try {
        await updateUser(userId, formData)
        const newEmail = formData.get('email') as string
        if (newEmail && newEmail !== email) {
          await updateUserEmail(userId, formData)
        }
        toast.success('Usuario actualizado')
        onClose()
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  const handleResetPassword = async () => {
    setResetError(null)
    try {
      const res = await resetUserPassword(userId)
      setNewPassword(res.password)
    } catch (e: any) {
      setResetError(e.message)
    }
  }

  return (
    <>
      <LoadingOverlay pending={isPending} message="Guardando cambios..." />
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
          {newPassword ? (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Contraseña reseteada</h2>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="text-sm font-medium mb-1">Nueva contraseña:</p>
                <code className="bg-amber-100 px-3 py-1.5 rounded text-sm font-mono">{newPassword}</code>
              </div>
              <div className="flex gap-2">
                <button onClick={() => { navigator.clipboard.writeText(newPassword) }}
                  className="flex-1 bg-accent text-accent-foreground py-2 rounded-lg text-sm font-medium hover:opacity-90">Copiar</button>
                <button onClick={() => { setShowResetPwd(false); setNewPassword(null) }}
                  className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-muted">Cerrar</button>
              </div>
            </div>
          ) : showResetPwd ? (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Resetear contraseña</h2>
              <p className="text-sm text-muted-foreground">Se generará una nueva contraseña para <strong>{fullName || email}</strong>.</p>
              {resetError && <div className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">{resetError}</div>}
              <div className="flex gap-2">
                <button onClick={handleResetPassword}
                  className="flex-1 bg-accent text-accent-foreground py-2 rounded-lg text-sm font-medium hover:opacity-90">Generar nueva contraseña</button>
                <button onClick={() => setShowResetPwd(false)}
                  className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-muted">Cancelar</button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-lg font-semibold">Editar usuario</h2>

              <div>
                <label className="block text-sm font-medium mb-1">Nombre completo</label>
                <input name="full_name" defaultValue={fullName ?? ''} required disabled={isPending}
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-50" />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input name="email" type="email" defaultValue={email} disabled={isPending}
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-50" />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Rol</label>
                <select name="role" defaultValue={role} required disabled={isPending}
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-50">
                  {roles.map(r => (
                    <option key={r.name} value={r.name}>{r.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <input id="active" name="active" type="checkbox" defaultChecked={active} disabled={isPending}
                  className="rounded border-border" />
                <label htmlFor="active" className="text-sm">Usuario activo</label>
              </div>

              <button type="button" onClick={() => setShowResetPwd(true)}
                className="text-xs text-accent hover:underline">Resetear contraseña</button>

              <div className="flex gap-2">
                <button type="submit" disabled={isPending}
                  className="flex-1 bg-accent text-accent-foreground py-2 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50">
                  {isPending ? 'Guardando...' : 'Guardar cambios'}
                </button>
                <button type="button" onClick={onClose}
                  className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-muted">Cancelar</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  )
}
