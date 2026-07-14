'use client'

import { useEffect, useState } from 'react'
import { Ban, Plus, Loader2, MapPin, Calendar } from 'lucide-react'
import { api, type Room } from '@/lib/api-client'
import { PageHeader, GlassCard } from '../ui-bits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { formatDateTime } from '@/lib/format'
import { toast } from 'sonner'

interface Blackout {
  id: string
  roomId: string
  startTime: string
  endTime: string
  reason: string
  createdAt: string
  room: { id: string; roomName: string; location: string }
}

export function AdminBlackoutsView() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [blackouts, setBlackouts] = useState<Blackout[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ roomId: '', date: '', startTime: '', endTime: '', reason: '' })

  async function load() {
    setLoading(true)
    try {
      const [r, b] = await Promise.all([api.listRooms(), api.listBlackouts()])
      setRooms(r.rooms.filter((x) => x.isActive))
      setBlackouts(b.blackouts as Blackout[])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function save() {
    if (!form.roomId || !form.date || !form.startTime || !form.endTime || !form.reason) {
      toast.error('Sila isi semua medan.')
      return
    }
    const startISO = `${form.date}T${form.startTime}`
    const endISO = `${form.date}T${form.endTime}`
    if (new Date(startISO) >= new Date(endISO)) {
      toast.error('Masa tamat mesti selepas masa mula.')
      return
    }
    try {
      await api.createBlackout({ roomId: form.roomId, startTime: startISO, endTime: endISO, reason: form.reason })
      toast.success('Tarikh blackout ditetapkan.')
      setOpen(false)
      setForm({ roomId: '', date: '', startTime: '', endTime: '', reason: '' })
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal.')
    }
  }

  return (
    <div>
      <PageHeader
        title="Tarikh Blackout"
        description="Tetapkan tarikh/masa bilik tidak tersedia untuk penyelenggaraan."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Blackout Baharu
          </Button>
        }
      />

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : blackouts.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <Ban className="w-12 h-12 mx-auto mb-3 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">Tiada tarikh blackout ditetapkan.</p>
        </GlassCard>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {blackouts.map((b) => (
            <GlassCard key={b.id} className="p-5">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-11 h-11 rounded-xl bg-zinc-100 flex items-center justify-center shrink-0">
                  <Ban className="w-5 h-5 text-zinc-600" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold truncate">{b.room.roomName}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {b.room.location}
                  </p>
                </div>
              </div>
              <div className="text-xs space-y-1">
                <p className="flex items-center gap-1.5 text-muted-foreground">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDateTime(b.startTime)} → {formatDateTime(b.endTime).split(',')[1]}
                </p>
                <p className="bg-muted/40 rounded p-2 mt-2">{b.reason}</p>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass-strong">
          <DialogHeader>
            <DialogTitle>Tetapkan Blackout</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Bilik *</Label>
              <Select value={form.roomId} onValueChange={(v) => setForm({ ...form, roomId: v })}>
                <SelectTrigger className="glass-input">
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
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Tarikh *</Label>
                <Input type="date" className="glass-input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Mula *</Label>
                <Input type="time" className="glass-input" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Tamat *</Label>
                <Input type="time" className="glass-input" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Sebab *</Label>
              <Textarea className="glass-input min-h-[60px]" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Cth: Penyelenggaraan penghawa dingin" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button onClick={save}>Tetapkan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
