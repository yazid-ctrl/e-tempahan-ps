'use client'

import { useEffect, useState, useCallback } from 'react'
import { Bell, Check } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { api, type NotificationItem } from '@/lib/api-client'
import { useAppStore } from '@/stores/app-store'
import { NOTIF_LABELS, formatDateTime } from '@/lib/format'
import { toast } from 'sonner'

export function NotificationBell() {
  const user = useAppStore((s) => s.user)
  const setView = useAppStore((s) => s.setView)
  const openBooking = useAppStore((s) => s.openBooking)
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<NotificationItem[]>([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    try {
      const data = await api.listNotifications(false)
      setItems(data.notifications)
      setUnread(data.unreadCount)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    if (!user) return
    load()
    const interval = setInterval(load, 30000)
    const onNotif = () => {
      load()
      toast.info('Notifikasi baharu diterima.')
    }
    window.addEventListener('jtm:notification', onNotif)
    return () => {
      clearInterval(interval)
      window.removeEventListener('jtm:notification', onNotif)
    }
  }, [user, load])

  async function markRead(id: string) {
    try {
      await api.markNotificationRead(id)
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
      setUnread((u) => Math.max(0, u - 1))
    } catch {
      // ignore
    }
  }

  async function markAllRead() {
    setLoading(true)
    try {
      await Promise.all(items.filter((n) => !n.isRead).map((n) => api.markNotificationRead(n.id)))
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })))
      setUnread(0)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative p-2 rounded-lg hover:bg-accent/50 transition-colors"
        aria-label="Notifikasi"
      >
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center"
          >
            {unread > 9 ? '9+' : unread}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 mt-2 w-[360px] max-w-[calc(100vw-2rem)] glass-strong rounded-xl border border-border/60 shadow-xl z-50 overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-border/60">
                <div>
                  <p className="font-semibold text-sm">Notifikasi</p>
                  <p className="text-[10px] text-muted-foreground">{unread} belum dibaca</p>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={markAllRead}
                    disabled={loading || unread === 0}
                    className="text-xs text-primary hover:underline disabled:opacity-50"
                  >
                    Tanda semua dibaca
                  </button>
                </div>
              </div>
              <div className="max-h-96 overflow-y-auto scrollbar-thin">
                {items.length === 0 ? (
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    Tiada notifikasi.
                  </div>
                ) : (
                  items.slice(0, 20).map((n) => (
                    <button
                      key={n.id}
                      onClick={() => {
                        if (!n.isRead) markRead(n.id)
                        if (n.bookingId) {
                          openBooking(n.bookingId)
                          setOpen(false)
                        } else {
                          setView('notifications')
                          setOpen(false)
                        }
                      }}
                      className={`w-full text-left px-4 py-3 border-b border-border/40 hover:bg-accent/40 transition-colors flex gap-3 ${
                        !n.isRead ? 'bg-primary/5' : ''
                      }`}
                    >
                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                      )}
                      <div className={`min-w-0 ${n.isRead ? 'pl-5' : ''}`}>
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                            {NOTIF_LABELS[n.type] || n.type}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {formatDateTime(n.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs leading-snug line-clamp-2">{n.message}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
              <div className="border-t border-border/60 p-2">
                <button
                  onClick={() => {
                    setView('notifications')
                    setOpen(false)
                  }}
                  className="w-full text-center text-xs py-1.5 rounded-lg hover:bg-accent/50 text-primary font-medium"
                >
                  Lihat semua notifikasi
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
