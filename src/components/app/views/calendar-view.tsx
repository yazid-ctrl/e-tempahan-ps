'use client'

import { useEffect, useState } from 'react'
import { CalendarRange, ChevronLeft, ChevronRight, Loader2, MapPin, Ban } from 'lucide-react'
import { api, type Room } from '@/lib/api-client'
import { useAppStore } from '@/stores/app-store'
import { PageHeader, GlassCard, StatusBadge } from '../ui-bits'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { formatTime } from '@/lib/format'

const STATUS_DOT: Record<string, string> = {
  pending: 'bg-amber-400',
  under_review: 'bg-purple-400',
  approved: 'bg-emerald-500',
  rejected: 'bg-rose-400',
  cancelled: 'bg-zinc-300',
  completed: 'bg-teal-500',
}

interface DayBooking {
  id: string
  startTime: string
  endTime: string
  status: string
  courseName: string
  applicantName: string
}
interface DayBlackout {
  id: string
  startTime: string
  endTime: string
  reason: string
}

export function CalendarView() {
  const openBooking = useAppStore((s) => s.openBooking)
  const setView = useAppStore((s) => s.setView)
  const [rooms, setRooms] = useState<Room[]>([])
  const [roomId, setRoomId] = useState('')
  const [month, setMonth] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [daySchedule, setDaySchedule] = useState<{ bookings: DayBooking[]; blackouts: DayBlackout[] } | null>(null)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.listRooms().then((r) => {
      setRooms(r.rooms.filter((x) => x.isActive))
      if (r.rooms.length > 0) setRoomId(r.rooms[0].id)
    })
  }, [])

  const days = buildCalendarDays(month)

  useEffect(() => {
    if (!roomId || !selectedDate) return
    let cancelled = false
    Promise.resolve()
      .then(() => {
        if (cancelled) return null
        setLoading(true)
        return api.getDaySchedule(roomId, selectedDate)
      })
      .then((d) => {
        if (cancelled || !d) return
        setDaySchedule(d)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [roomId, selectedDate])

  function prevMonth() {
    setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
    setSelectedDate(null)
  }
  function nextMonth() {
    setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
    setSelectedDate(null)
  }

  return (
    <div>
      <PageHeader
        title="Kalendar Ketersediaan Bilik"
        description="Pilih bilik dan lihat slot yang telah ditempah atau blackout."
        action={
          <Button onClick={() => setView('new-booking')}>
            Tempah Bilik
          </Button>
        }
      />

      <GlassCard className="p-4 mb-4">
        <Select value={roomId} onValueChange={(v) => { setRoomId(v); setSelectedDate(null) }}>
          <SelectTrigger className="glass-input">
            <MapPin className="w-4 h-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder="Pilih bilik" />
          </SelectTrigger>
          <SelectContent>
            {rooms.map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {r.roomName} — {r.location}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </GlassCard>

      <div className="grid lg:grid-cols-3 gap-6">
        <GlassCard className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold capitalize">
              {month.toLocaleString('ms-MY', { month: 'long', year: 'numeric' })}
            </h2>
            <div className="flex gap-1">
              <Button variant="outline" size="icon" onClick={prevMonth}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={nextMonth}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 mb-2">
            {['Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Aha'].map((d) => (
              <div key={d} className="text-center text-[10px] font-medium text-muted-foreground py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {days.map((day, i) => {
              const dateStr = day ? day.toISOString().slice(0, 10) : ''
              const isToday = day && day.toDateString() === new Date().toDateString()
              const isSelected = day && selectedDate === dateStr
              return (
                <button
                  key={i}
                  disabled={!day}
                  onClick={() => day && setSelectedDate(dateStr)}
                  className={`aspect-square rounded-lg text-sm flex items-center justify-center transition-all relative ${
                    !day
                      ? 'opacity-30 cursor-default'
                      : isSelected
                      ? 'bg-primary text-primary-foreground font-bold'
                      : isToday
                      ? 'bg-primary/15 text-primary font-semibold border border-primary/30'
                      : 'hover:bg-accent/60 border border-transparent'
                  }`}
                >
                  {day?.getDate() || ''}
                </button>
              )
            })}
          </div>

          <div className="mt-4 pt-4 border-t border-border/60 flex flex-wrap gap-3 text-xs">
            {Object.entries(STATUS_DOT).map(([s, c]) => (
              <span key={s} className="flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${c}`} />
                <span className="text-muted-foreground capitalize">{s.replace('_', ' ')}</span>
              </span>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <h2 className="font-semibold mb-3">
            {selectedDate
              ? new Date(selectedDate).toLocaleDateString('ms-MY', { weekday: 'long', day: 'numeric', month: 'long' })
              : 'Pilih tarikh'}
          </h2>
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            </div>
          ) : !selectedDate ? (
            <p className="text-sm text-muted-foreground text-center py-10">
              <CalendarRange className="w-10 h-10 mx-auto mb-2 opacity-30" />
              Klik tarikh pada kalendar untuk melihat jadual.
            </p>
          ) : (daySchedule?.bookings.length || 0) === 0 && (daySchedule?.blackouts.length || 0) === 0 ? (
            <div className="text-center py-10">
              <p className="text-sm text-emerald-600 font-medium">Bilik tersedia sepanjang hari.</p>
              <Button size="sm" className="mt-3" onClick={() => setView('new-booking')}>
                Tempah slot
              </Button>
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto scrollbar-thin">
              {daySchedule?.blackouts.map((bl) => (
                <div key={bl.id} className="bg-zinc-100 border border-zinc-300 rounded-lg p-3 text-xs">
                  <div className="flex items-center gap-1.5 font-medium text-zinc-700">
                    <Ban className="w-3.5 h-3.5" />
                    Blackout
                  </div>
                  <p className="text-muted-foreground mt-0.5">
                    {formatTime(bl.startTime)} - {formatTime(bl.endTime)}
                  </p>
                  <p className="mt-1">{bl.reason}</p>
                </div>
              ))}
              {daySchedule?.bookings.map((b) => (
                <button
                  key={b.id}
                  onClick={() => openBooking(b.id)}
                  className="w-full text-left p-3 rounded-lg border border-border/60 hover:bg-accent/40 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-medium">
                      {formatTime(b.startTime)} - {formatTime(b.endTime)}
                    </span>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="text-sm font-medium truncate">{b.courseName}</p>
                  <p className="text-xs text-muted-foreground truncate">{b.applicantName}</p>
                </button>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  )
}

function buildCalendarDays(month: Date): (Date | null)[] {
  const year = month.getFullYear()
  const m = month.getMonth()
  const firstDay = new Date(year, m, 1)
  const lastDay = new Date(year, m + 1, 0)
  // Monday = 0
  const startOffset = (firstDay.getDay() + 6) % 7
  const days: (Date | null)[] = []
  for (let i = 0; i < startOffset; i++) days.push(null)
  for (let d = 1; d <= lastDay.getDate(); d++) days.push(new Date(year, m, d))
  while (days.length % 7 !== 0) days.push(null)
  return days
}
