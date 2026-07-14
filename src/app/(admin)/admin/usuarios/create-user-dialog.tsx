'use client'

import { useState, useEffect, useTransition } from 'react'
import { createUser } from '@/lib/actions/auth'
import { getRoles } from '@/lib/actions/roles'
import { LoadingOverlay } from '@/components/admin/loading-overlay'
import { toast } from 'sonner'

export function CreateUserDialog() {
  const [open, setOpen] = useState(false)
  const [roles, setRoles] = useState<{ name: string; label: string }[]>([])
  const [result, setResult] = useState<{ email: string; password: string; fullName: string } | null>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    if (open) getRoles().then(setRoles).catch(() => {})
  }, [open])

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      try {
        const res = await createUser(formData)
        setResult(res)
      } catch (e: any) {
        toast.error(e.message)
      }
    })
  }

  return (
    <>
      <button onClick={() => setOpen(true)}
        className="bg-accent text-accent-foreground px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity">
        + Nuevo usuario
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <LoadingOverlay pending={isPending} message="Creando usuario..." />
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            {result ? (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Usuario creado</h2>
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 space-y-2">
                  <p className="text-sm"><strong>Email:</strong> {result.email}</p>
                  <p className="text-sm"><strong>Contraseña:</strong> <code className="bg-emerald-100 px-2 py-0.5 rounded">{result.password}</code></p>
                  <p className="text-xs text-emerald-600">Guarda esta contraseña. No se podrá recuperar después.</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => navigator.clipboard.writeText(`${result.email}\n${result.password}`)}
                    className="flex-1 bg-accent text-accent-foreground py-2 rounded-lg text-sm font-medium hover:opacity-90">Copiar datos</button>
                  <button onClick={() => { setOpen(false); setResult(null) }}
                    className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-muted">Cerrar</button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="text-lg font-semibold">Nuevo usuario</h2>

                <div>
                  <label className="block text-sm font-medium mb-1">Nombre completo</label>
                  <input name="full_name" required disabled={isPending}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-50" />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Correo electrónico</label>
                  <input name="email" type="email" required disabled={isPending}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-50" />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Rol</label>
                  <select name="role" required disabled={isPending}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-50">
                    {roles.map(r => (
                      <option key={r.name} value={r.name}>{r.label}</option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-2">
                  <button type="submit" disabled={isPending}
                    className="flex-1 bg-accent text-accent-foreground py-2 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50">
                    {isPending ? 'Creando...' : 'Crear usuario'}
                  </button>
                  <button type="button" onClick={() => setOpen(false)}
                    className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-muted">Cancelar</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
