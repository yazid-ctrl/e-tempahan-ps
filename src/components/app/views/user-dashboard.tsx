'use client'

import { useEffect, useState } from 'react'
import { CalendarPlus, Clock, CheckCircle2, XCircle, Hourglass, CalendarDays, TrendingUp, Users as UsersIcon } from 'lucide-react'
import { api, type Booking } from '@/lib/api-client'
import { useAppStore } from '@/stores/app-store'
import { PageHeader, StatCard, GlassCard, StatusBadge } from '../ui-bits'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/format'
import { motion } from 'framer-motion'

export function UserDashboard() {
  const user = useAppStore((s) => s.user)!
  const setView = useAppStore((s) => s.setView)
  const openBooking = useAppStore((s) => s.openBooking)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    try {
      const data = await api.listBookings('mine')
      setBookings(data.bookings)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    const onUpdate = () => load()
    window.addEventListener('jtm:booking-update', onUpdate)
    return () => window.removeEventListener('jtm:booking-update', onUpdate)
  }, [])

  const pending = bookings.filter((b) => b.status === 'pending' || b.status === 'under_review')
  const approved = bookings.filter((b) => b.status === 'approved')
  const rejected = bookings.filter((b) => b.status === 'rejected')
  const completed = bookings.filter((b) => b.status === 'completed')

  const upcoming = bookings
    .filter((b) => ['approved', 'pending'].includes(b.status) && new Date(b.endTime) > new Date())
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 5)

  const recent = bookings.slice(0, 6)

  return (
    <div>
      <PageHeader
        title={`Selamat datang, ${user.fullName.split(' ')[0]}!`}
        description={`Ringkasan tempahan bilik kuliah anda di Pusat Sumber JTM${user.bahagian ? ` · ${user.bahagian}` : ''}.`}
        action={
          <Button onClick={() => setView('new-booking')} className="glow-primary">
            <CalendarPlus className="w-4 h-4 mr-2" />
            Tempah Bilik Baharu
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={Hourglass} label="Menunggu Kelulusan" value={pending.length} tone="amber" hint="Tempahan aktif" />
        <StatCard icon={CheckCircle2} label="Diluluskan" value={approved.length} tone="emerald" hint="Akan datang / semasa" />
        <StatCard icon={XCircle} label="Ditolak" value={rejected.length} tone="rose" />
        <StatCard icon={CalendarDays} label="Selesai" value={completed.length} tone="teal" hint="Sesi lampau" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Upcoming bookings */}
        <GlassCard className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              Tempahan Akan Datang
            </h2>
            <button onClick={() => setView('my-bookings')} className="text-xs text-primary hover:underline">
              Lihat semua
            </button>
          </div>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-lg bg-muted/40 animate-pulse" />
              ))}
            </div>
          ) : upcoming.length === 0 ? (
            <div className="text-center py-10 text-sm text-muted-foreground">
              <CalendarDays className="w-10 h-10 mx-auto mb-2 opacity-30" />
              Tiada tempahan akan datang.
              <div className="mt-3">
                <Button size="sm" variant="outline" onClick={() => setView('new-booking')}>
                  Buat tempahan pertama
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {upcoming.map((b, i) => (
                <motion.button
                  key={b.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => openBooking(b.id)}
                  className="w-full text-left p-3 rounded-lg border border-border/60 hover:bg-accent/40 transition-colors flex items-center gap-3"
                >
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex flex-col items-center justify-center shrink-0">
                    <span className="text-[10px] uppercase font-medium text-primary">
                      {new Date(b.startTime).toLocaleString('ms-MY', { month: 'short' })}
                    </span>
                    <span className="text-base font-bold text-primary leading-none">
                      {new Date(b.startTime).getDate()}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate">{b.courseName}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {b.room?.roomName} · {formatDateTime(b.startTime)}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </motion.button>
              ))}
            </div>
          )}
        </GlassCard>

        {/* Quick actions + recent activity */}
        <div className="space-y-6">
          <GlassCard className="p-5">
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Tindakan Pantas
            </h2>
            <div className="space-y-2">
              <QuickAction icon={CalendarPlus} label="Tempah Bilik Baharu" onClick={() => setView('new-booking')} />
              <QuickAction icon={CalendarDays} label="Lihat Tempahan Saya" onClick={() => setView('my-bookings')} />
              <QuickAction icon={UsersIcon} label="Kalendar Ketersediaan" onClick={() => setView('calendar')} />
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <h2 className="font-semibold mb-3">Aktiviti Terkini</h2>
            {recent.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Tiada aktiviti.</p>
            ) : (
              <div className="space-y-2">
                {recent.slice(0, 4).map((b) => (
                  <button
                    key={b.id}
                    onClick={() => openBooking(b.id)}
                    className="w-full text-left text-xs p-2 rounded-lg hover:bg-accent/40 transition-colors"
                  >
                    <p className="font-medium truncate">{b.courseName}</p>
                    <p className="text-muted-foreground">{b.room?.roomName}</p>
                  </button>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  )
}

function QuickAction({
  icon: Icon,
  label,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-2.5 rounded-lg border border-border/60 hover:bg-accent/40 hover:border-primary/30 transition-all text-left"
    >
      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4 text-primary" />
      </div>
      <span className="text-sm font-medium">{label}</span>
    </button>
  )
}
