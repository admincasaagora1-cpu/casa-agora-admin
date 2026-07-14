'use client'

import { useAuth } from '@/contexts/auth-context'
import type { UserRole } from '@/types/database'

type PermissionGateProps = {
  roles: UserRole[]
  children: React.ReactNode
  fallback?: React.ReactNode
}

export function PermissionGate({ roles, children, fallback = null }: PermissionGateProps) {
  const { role, loading } = useAuth()

  if (loading) return null
  return role && roles.includes(role as UserRole) ? <>{children}</> : <>{fallback}</>
}
