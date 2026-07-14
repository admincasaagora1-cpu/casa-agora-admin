'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@supabase/supabase-js'

type AuthState = {
  user: User | null
  role: string | null
  fullName: string | null
  loading: boolean
}

const AuthContext = createContext<AuthState>({ user: null, role: null, fullName: null, loading: true })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, role: null, fullName: null, loading: true })

  useEffect(() => {
    const supabase = createClient()
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setState({ user: null, role: null, fullName: null, loading: false })
        return
      }
      const { data: raw } = await supabase
        .from('profiles')
        .select('role, full_name')
        .eq('id', user.id)
        .single()
      const profile = raw as { role: string; full_name: string | null } | null
      setState({
        user,
        role: profile?.role ?? null,
        fullName: profile?.full_name ?? user.email ?? null,
        loading: false,
      })
    }
    load()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      load()
    })
    return () => subscription?.unsubscribe()
  }, [])

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
