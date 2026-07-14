'use client'

import { useState } from 'react'
import { getPassword } from '@/lib/actions/auth'
import { EditUserDialog } from './components/edit-user-dialog'
import { DeleteUserDialog } from './components/delete-user-dialog'

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrador',
  cajero: 'Cajero',
  mesero: 'Mesero',
  cocina: 'Cocina',
}

type UserListProps = {
  profile: {
    id: string
    full_name: string | null
    role: string
    active: boolean
    created_at: string
  }
}

export function UserList({ profile, email }: UserListProps & { email: string }) {
  const [showEdit, setShowEdit] = useState(false)
  const [showDelete, setShowDelete] = useState(false)

  return (
    <>
      <tr className="border-b border-border last:border-0 hover:bg-muted/30">
        <td className="px-5 py-3">{profile.full_name || '—'}</td>
        <td className="px-5 py-3 text-muted-foreground text-xs">{email || '—'}</td>
        <td className="px-5 py-3">
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-accent/10 text-accent">
            {ROLE_LABELS[profile.role] || profile.role}
          </span>
        </td>
        <td className="px-5 py-3">
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
            profile.active
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-red-50 text-red-700'
          }`}>
            {profile.active ? 'Activo' : 'Inactivo'}
          </span>
        </td>
        <td className="px-5 py-3 text-muted-foreground">
          {new Date(profile.created_at).toLocaleDateString('es-CO')}
        </td>
        <td className="px-5 py-3 text-right">
          <div className="flex items-center justify-end gap-1">
            <button onClick={() => setShowEdit(true)}
              className="p-1.5 rounded-md text-muted-foreground hover:text-accent hover:bg-accent/10 transition-colors" title="Editar usuario">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z" />
              </svg>
            </button>
            <button onClick={async () => {
              const pwd = await getPassword(profile.id)
              if (pwd) { await navigator.clipboard.writeText(pwd); alert('Contraseña copiada al portapapeles') }
              else { alert('No se encontró contraseña guardada') }
            }}
              className="p-1.5 rounded-md text-muted-foreground hover:text-accent hover:bg-accent/10 transition-colors" title="Ver contraseña">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" />
              </svg>
            </button>
            <button onClick={() => setShowDelete(true)}
              className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" title="Eliminar usuario">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
              </svg>
            </button>
          </div>
        </td>
      </tr>
      {showEdit && (
        <tr><td colSpan={6}>
          <EditUserDialog
            userId={profile.id}
            fullName={profile.full_name}
            email={email}
            role={profile.role}
            active={profile.active}
            onClose={() => setShowEdit(false)}
          />
        </td></tr>
      )}
      {showDelete && (
        <tr><td colSpan={6}>
          <DeleteUserDialog
            userId={profile.id}
            fullName={profile.full_name}
            onClose={() => setShowDelete(false)}
          />
        </td></tr>
      )}
    </>
  )
}
