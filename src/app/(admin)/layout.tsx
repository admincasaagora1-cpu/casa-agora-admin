'use client'

import { Sidebar } from '@/components/admin/sidebar'
import { NotificationBell } from '@/components/admin/notification-bell'
import { LogoutButton } from '@/components/logout-button'
import { Toaster } from 'sonner'
import { AuthProvider, useAuth } from '@/contexts/auth-context'

function HeaderUser() {
  const { fullName, role, loading } = useAuth()

  if (loading) {
    return <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Cargando...</div>
  }

  return (
    <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
      <span>{fullName}</span>
      <span className="text-muted-foreground/40">·</span>
      <span className="capitalize">{role}</span>
    </div>
  )
}

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <Sidebar />
      <div className="ml-64">
        <header className="h-14 bg-white border-b border-border flex items-center justify-between px-8 sticky top-0 z-10">
          <HeaderUser />
          <div className="flex items-center gap-2">
            <NotificationBell />
            <LogoutButton />
          </div>
        </header>
        <main className="p-8 pt-7 max-w-7xl">
          {children}
        </main>
      </div>
      <Toaster position="top-right" richColors />
    </div>
  )
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </AuthProvider>
  )
}
