'use client'

import { useEffect, useState } from 'react'
import { Bell, CheckCheck, Loader2, Inbox } from 'lucide-react'
import { api, type NotificationItem } from '@/lib/api-client'
import { useAppStore } from '@/stores/app-store'
import { PageHeader, GlassCard } from '../ui-bits'
import { Button } from '@/components/ui/button'
import { NOTIF_LABELS, formatDateTime } from '@/lib/format'
import { motion } from 'framer-motion'

export function NotificationsView() {
  const openBooking = useAppStore((s) => s.openBooking)
  const [items, setItems] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  async function load() {
    setLoading(true)
    try {
      const data = await api.listNotifications(filter === 'unread')
      setItems(data.notifications)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    const onNotif = () => load()
    window.addEventListener('jtm:notification', onNotif)
    return () => window.removeEventListener('jtm:notification', onNotif)
  }, [filter])

  async function markRead(id: string) {
    try {
      await api.markNotificationRead(id)
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
    } catch {
      // ignore
    }
  }

  async function markAllRead() {
    try {
      await Promise.all(items.filter((n) => !n.isRead).map((n) => api.markNotificationRead(n.id)))
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })))
    } catch {
      // ignore
    }
  }

  const unreadCount = items.filter((n) => !n.isRead).length

  return (
    <div>
      <PageHeader
        title="Pusat Notifikasi"
        description="Semua notifikasi sistem anda di satu tempat."
        action={
          <div className="flex gap-2">
            <div className="flex gap-1 p-1 rounded-lg bg-muted/60">
              <button
                onClick={() => setFilter('all')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium ${filter === 'all' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}
              >
                Semua
              </button>
              <button
                onClick={() => setFilter('unread')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium ${filter === 'unread' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}
              >
                Belum Dibaca ({unreadCount})
              </button>
            </div>
            {unreadCount > 0 && (
              <Button variant="outline" size="sm" onClick={markAllRead}>
                <CheckCheck className="w-4 h-4 mr-1.5" />
                Tanda Semua
              </Button>
            )}
          </div>
        }
      />

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : items.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <Inbox className="w-12 h-12 mx-auto mb-3 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">Tiada notifikasi.</p>
        </GlassCard>
      ) : (
        <div className="grid gap-2">
          {items.map((n, i) => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.02, 0.2) }}
            >
              <GlassCard
                className={`p-4 ${!n.isRead ? 'border-primary/30 bg-primary/5' : ''}`}
              >
                <button
                  onClick={() => {
                    if (!n.isRead) markRead(n.id)
                    if (n.bookingId) openBooking(n.bookingId)
                  }}
                  className="w-full text-left flex gap-3"
                >
                  <div className="relative shrink-0">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      n.type === 'approved' ? 'bg-emerald-100 text-emerald-600'
                      : n.type === 'rejected' ? 'bg-rose-100 text-rose-600'
                      : n.type === 'conflict' || n.type === 'room_full' ? 'bg-amber-100 text-amber-600'
                      : n.type === 'cancelled' ? 'bg-zinc-100 text-zinc-600'
                      : 'bg-primary/10 text-primary'
                    }`}>
                      <Bell className="w-5 h-5" />
                    </div>
                    {!n.isRead && <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-primary border-2 border-background" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                        {NOTIF_LABELS[n.type] || n.type}
                      </span>
                      <span className="text-[10px] text-muted-foreground">{formatDateTime(n.createdAt)}</span>
                      <span className="text-[10px] text-muted-foreground ml-auto capitalize">{n.channel}</span>
                    </div>
                    <p className="text-sm leading-snug">{n.message}</p>
                    {n.booking && (
                      <p className="text-xs text-muted-foreground mt-1">
                        📍 {n.booking.room.roomName} — {n.booking.courseName}
                      </p>
                    )}
                  </div>
                </button>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
