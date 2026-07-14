'use client'

import { useEffect, useState, useMemo } from 'react'
import { CalendarDays, Search, Filter, Loader2, Inbox } from 'lucide-react'
import { api, type Booking } from '@/lib/api-client'
import { useAppStore } from '@/stores/app-store'
import { PageHeader, GlassCard, StatusBadge } from '../ui-bits'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/format'
import { motion } from 'framer-motion'

export function MyBookingsView() {
  const user = useAppStore((s) => s.user)!
  const openBooking = useAppStore((s) => s.openBooking)
  const setView = useAppStore((s) => s.setView)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  async function load() {
    setLoading(true)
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

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      const matchesSearch =
        !search ||
        b.courseName.toLowerCase().includes(search.toLowerCase()) ||
        b.applicantName.toLowerCase().includes(search.toLowerCase()) ||
        (b.room?.roomName || '').toLowerCase().includes(search.toLowerCase())
      const matchesStatus = statusFilter === 'all' || b.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [bookings, search, statusFilter])

  return (
    <div>
      <PageHeader
        title="Tempahan Saya"
        description="Senarai penuh tempahan bilik kuliah anda."
        action={
          <Button onClick={() => setView('new-booking')}>
            Tempah Baharu
          </Button>
        }
      />

      <GlassCard className="p-4 mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              className="glass-input pl-9"
              placeholder="Cari kursus, bilik, nama..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="glass-input sm:w-52">
              <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem value="pending">Menunggu Kelulusan</SelectItem>
              <SelectItem value="under_review">Disemak</SelectItem>
              <SelectItem value="approved">Diluluskan</SelectItem>
              <SelectItem value="rejected">Ditolak</SelectItem>
              <SelectItem value="cancelled">Dibatalkan</SelectItem>
              <SelectItem value="completed">Selesai</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </GlassCard>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <Inbox className="w-12 h-12 mx-auto mb-3 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">
            {bookings.length === 0 ? 'Anda belum membuat sebarang tempahan.' : 'Tiada tempahan sepadan dengan penapis.'}
          </p>
          {bookings.length === 0 && (
            <Button className="mt-4" onClick={() => setView('new-booking')}>
              Buat tempahan pertama
            </Button>
          )}
        </GlassCard>
      ) : (
        <div className="grid gap-3">
          {filtered.map((b, i) => (
            <motion.button
              key={b.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.03, 0.3) }}
              onClick={() => openBooking(b.id)}
              className="text-left"
            >
              <GlassCard className="p-4 hover:shadow-md hover:border-primary/30 transition-all">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/15 to-emerald-500/15 flex flex-col items-center justify-center shrink-0">
                    <span className="text-[10px] uppercase font-medium text-primary">
                      {new Date(b.startTime).toLocaleString('ms-MY', { month: 'short' })}
                    </span>
                    <span className="text-lg font-bold text-primary leading-none">
                      {new Date(b.startTime).getDate()}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{b.courseName}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {b.room?.roomName} · {b.room?.location}
                        </p>
                      </div>
                      <StatusBadge status={b.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" />
                        {formatDateTime(b.startTime)} → {formatDateTime(b.endTime).split(',')[1]}
                      </span>
                      {b.participantCount && <span>· {b.participantCount} peserta</span>}
                      {b.equipment && b.equipment.length > 0 && <span>· {b.equipment.length} peralatan</span>}
                    </div>
                  </div>
                </div>
              </GlassCard>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  )
}
