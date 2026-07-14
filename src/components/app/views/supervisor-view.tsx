'use client'

import { useEffect, useState, useMemo } from 'react'
import { CheckSquare, Clock, AlertCircle, Loader2, Search, Calendar, MapPin, Users } from 'lucide-react'
import { api, type Booking } from '@/lib/api-client'
import { useAppStore } from '@/stores/app-store'
import { PageHeader, GlassCard, StatCard, StatusBadge } from '../ui-bits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatDateTime } from '@/lib/format'
import { toast } from 'sonner'
import { motion } from 'framer-motion'

export function SupervisorView() {
  const openBooking = useAppStore((s) => s.openBooking)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [acting, setActing] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    try {
      const data = await api.listBookings('all', 'pending')
      // also include under_review
      const underReview = await api.listBookings('all', 'under_review')
      setBookings([...data.bookings, ...underReview.bookings])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    const onUpdate = () => load()
    window.addEventListener('jtm:booking-update', onUpdate)
    window.addEventListener('jtm:notification', onUpdate)
    return () => {
      window.removeEventListener('jtm:booking-update', onUpdate)
      window.removeEventListener('jtm:notification', onUpdate)
    }
  }, [])

  const filtered = useMemo(
    () =>
      bookings.filter(
        (b) =>
          !search ||
          b.courseName.toLowerCase().includes(search.toLowerCase()) ||
          b.applicantName.toLowerCase().includes(search.toLowerCase()) ||
          (b.room?.roomName || '').toLowerCase().includes(search.toLowerCase())
      ),
    [bookings, search]
  )

  async function quickApprove(id: string) {
    setActing(id)
    try {
      await api.updateBookingStatus(id, 'approved', 'Diluluskan melalui aksi pantas.')
      toast.success('Tempahan diluluskan.')
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal meluluskan.')
    } finally {
      setActing(null)
    }
  }

  const pendingCount = bookings.filter((b) => b.status === 'pending').length
  const reviewCount = bookings.filter((b) => b.status === 'under_review').length
  const overdue = bookings.filter((b) => {
    const hours = (Date.now() - new Date(b.createdAt).getTime()) / 3600000
    return hours > 24
  }).length

  return (
    <div>
      <PageHeader
        title="Tempahan Menunggu Kelulusan"
        description="Sebagai Ketua Bahagian Pusat Sumber, uruskan permohonan tempahan di sini."
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <StatCard icon={Clock} label="Menunggu Kelulusan" value={pendingCount} tone="amber" />
        <StatCard icon={AlertCircle} label="Dikembalikan / Disemak" value={reviewCount} tone="primary" />
        <StatCard icon={AlertCircle} label="Melebihi SLA 24j" value={overdue} tone="rose" hint="Perlu tindakan segera" />
      </div>

      <GlassCard className="p-4 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            className="glass-input pl-9"
            placeholder="Cari permohonan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </GlassCard>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <CheckSquare className="w-12 h-12 mx-auto mb-3 text-emerald-500/40" />
          <p className="text-sm font-medium text-emerald-600">Semua permohonan telah diproses!</p>
          <p className="text-xs text-muted-foreground mt-1">Tiada tempahan menunggu kelulusan.</p>
        </GlassCard>
      ) : (
        <div className="grid gap-3">
          {filtered.map((b, i) => {
            const hoursOld = Math.floor((Date.now() - new Date(b.createdAt).getTime()) / 3600000)
            const isOverdue = hoursOld > 24
            return (
              <motion.div
                key={b.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.04, 0.3) }}
              >
                <GlassCard className={`p-4 ${isOverdue ? 'border-rose-300/60' : ''}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className={`w-14 h-14 rounded-xl flex flex-col items-center justify-center shrink-0 ${isOverdue ? 'bg-rose-100 text-rose-600' : 'bg-primary/10 text-primary'}`}>
                      <span className="text-[10px] uppercase font-medium">
                        {new Date(b.startTime).toLocaleString('ms-MY', { month: 'short' })}
                      </span>
                      <span className="text-lg font-bold leading-none">
                        {new Date(b.startTime).getDate()}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{b.courseName}</p>
                          <p className="text-xs text-muted-foreground">oleh {b.applicantName}</p>
                        </div>
                        <StatusBadge status={b.status} />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {b.room?.roomName}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDateTime(b.startTime)}
                        </span>
                        {b.participantCount && (
                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            {b.participantCount} pax
                          </span>
                        )}
                        {isOverdue && (
                          <span className="text-rose-600 font-medium">⚠ Melebihi SLA ({hoursOld}j)</span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white"
                        onClick={() => quickApprove(b.id)}
                        disabled={acting === b.id}
                      >
                        {acting === b.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Lulus'}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => openBooking(b.id)}>
                        Semak
                      </Button>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
