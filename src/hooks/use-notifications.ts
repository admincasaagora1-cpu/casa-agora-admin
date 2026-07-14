'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

export type Notification = {
  id: string
  type: string
  payload: any
  read_at: string | null
  created_at: string
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [userId, setUserId] = useState<string | null>(null)
  const [userRole, setUserRole] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createClient()

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return
      setUserId(user.id)

      supabase.from('profiles' as any).select('role').eq('id', user.id).single().then(({ data: raw }) => {
        const profile = raw as { role: string } | null
        if (profile) setUserRole(profile.role)
      })
    })
  }, [])

  useEffect(() => {
    if (!userId) return
    const supabase = createClient()

    const loadInitial = async () => {
      const { data: raw } = await supabase
        .from('notifications' as any)
        .select('*')
        .eq('recipient_id', userId)
        .is('read_at', null)
        .order('created_at', { ascending: false })
        .limit(20)

      const items = (raw as Notification[]) ?? []
      setNotifications(items)
      setUnreadCount(items.length)
    }

    loadInitial()

    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${userId}`,
        },
        (payload: any) => {
          const notif = payload.new as Notification
          setNotifications(prev => [notif, ...prev])
          setUnreadCount(prev => prev + 1)

          if (notif.type === 'order_ready') {
            toast(`🍽️ Pedido listo — Mesa ${notif.payload?.table_number || '—'}`, {
              description: 'El pedido está listo para entregar',
              action: {
                label: 'Ver',
                onClick: () => window.location.href = '/admin/cafeteria/pedidos',
              },
            })
          } else if (notif.type === 'order_modified') {
            const p = notif.payload
            toast(`✏️ Mesa ${p?.table_number || '—'} — modificado`, {
              description: `Se retiró ${p?.quantity_removed || 0}x ${p?.product_name || 'producto'}`,
            })
          } else if (notif.type === 'item_removed') {
            const p = notif.payload
            toast(`🗑️ Mesa ${p?.table_number || '—'} — item eliminado`, {
              description: `Se eliminó ${p?.quantity || 0}x ${p?.product_name || 'producto'}`,
            })
          } else if (notif.type === 'order_cancelled') {
            const p = notif.payload
            toast(`❌ Mesa ${p?.table_number || '—'} — pedido cancelado`, {
              description: `Pedido completo cancelado (${p?.items_count || 0} items)`,
            })
          }
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [userId])

  const markAsRead = async (notificationId: string) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId))
    setUnreadCount(prev => Math.max(0, prev - 1))

    const supabase = createClient()
    await (supabase.from('notifications') as any)
      .update({ read_at: new Date().toISOString() })
      .eq('id', notificationId)
  }

  const markAllAsRead = async () => {
    if (notifications.length === 0) return
    const ids = notifications.map(n => n.id)
    setNotifications([])
    setUnreadCount(0)

    const supabase = createClient()
    await (supabase.from('notifications') as any)
      .update({ read_at: new Date().toISOString() })
      .in('id', ids)
  }

  return { notifications, unreadCount, markAsRead, markAllAsRead }
}
