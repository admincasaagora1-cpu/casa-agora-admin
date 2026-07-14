'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { UserRole } from '@/types/database'

type PermissionGateProps = {
  roles: UserRole[]
  children: React.ReactNode
  fallback?: React.ReactNode
}

export function PermissionGate({ roles, children, fallback = null }: PermissionGateProps) {
  const [hasAccess, setHasAccess] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function check() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }
      const { data: raw } = await supabase.from('profiles').select('role').eq('id', user.id).single()
      const roleData = raw as { role: string } | null
      setHasAccess(roleData ? roles.includes(roleData.role as UserRole) : false)
      setLoading(false)
    }
    check()
  }, [roles])

  if (loading) return null
  return hasAccess ? <>{children}</> : <>{fallback}</>
}
