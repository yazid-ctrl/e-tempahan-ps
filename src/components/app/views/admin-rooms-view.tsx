'use client'

import { useEffect, useState } from 'react'
import { DoorOpen, Plus, Pencil, Power, Loader2, MapPin, Users } from 'lucide-react'
import { api, type Room } from '@/lib/api-client'
import { PageHeader, GlassCard, StatCard } from '../ui-bits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { toast } from 'sonner'

export function AdminRoomsView() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Room | null>(null)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ roomName: '', location: '', capacity: '30', isActive: true, description: '' })

  async function load() {
    setLoading(true)
    try {
      const data = await api.listRooms()
      setRooms(data.rooms)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  function openNew() {
    setEditing(null)
    setForm({ roomName: '', location: '', capacity: '30', isActive: true, description: '' })
    setOpen(true)
  }

  function openEdit(r: Room) {
    setEditing(r)
    setForm({
      roomName: r.roomName,
      location: r.location,
      capacity: String(r.capacity),
      isActive: r.isActive,
      description: r.description || '',
    })
    setOpen(true)
  }

  async function save() {
    if (!form.roomName || !form.location || !form.capacity) {
      toast.error('Sila isi semua medan mandatori.')
      return
    }
    try {
      const payload = {
        roomName: form.roomName,
        location: form.location,
        capacity: Number(form.capacity),
        isActive: form.isActive,
        description: form.description || undefined,
      }
      if (editing) {
        await api.updateRoom(editing.id, payload)
        toast.success('Bilik dikemas kini.')
      } else {
        await api.createRoom(payload)
        toast.success('Bilik baharu dicipta.')
      }
      setOpen(false)
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan.')
    }
  }

  async function toggleActive(r: Room) {
    try {
      await api.updateRoom(r.id, { isActive: !r.isActive })
      toast.success(r.isActive ? 'Bilik dinyahaktifkan.' : 'Bilik diaktifkan.')
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal.')
    }
  }

  const activeCount = rooms.filter((r) => r.isActive).length

  return (
    <div>
      <PageHeader
        title="Pengurusan Bilik Kuliah"
        description="CRUD data induk bilik kuliah Pusat Sumber."
        action={
          <Button onClick={openNew}>
            <Plus className="w-4 h-4 mr-2" />
            Bilik Baharu
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <StatCard icon={DoorOpen} label="Jumlah Bilik" value={rooms.length} tone="primary" />
        <StatCard icon={Power} label="Bilik Aktif" value={activeCount} tone="emerald" />
        <StatCard icon={Power} label="Tidak Aktif" value={rooms.length - activeCount} tone="amber" />
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rooms.map((r) => (
            <GlassCard key={r.id} className={`p-5 ${!r.isActive ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between mb-3">
                <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center">
                  <DoorOpen className="w-5.5 h-5.5 text-primary" />
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                    r.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-zinc-100 text-zinc-600'
                  }`}
                >
                  {r.isActive ? 'Aktif' : 'Tidak Aktif'}
                </span>
              </div>
              <p className="font-semibold">{r.roomName}</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                <MapPin className="w-3 h-3" />
                {r.location}
              </p>
              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                <Users className="w-3 h-3" />
                Kapasiti: {r.capacity} peserta
              </p>
              {r.description && <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{r.description}</p>}
              <div className="flex gap-2 mt-4">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => openEdit(r)}>
                  <Pencil className="w-3.5 h-3.5 mr-1" />
                  Edit
                </Button>
                <Button size="sm" variant="ghost" onClick={() => toggleActive(r)}>
                  <Power className="w-3.5 h-3.5" />
                </Button>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass-strong">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Bilik' : 'Bilik Baharu'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Nama Bilik *</Label>
              <Input className="glass-input" value={form.roomName} onChange={(e) => setForm({ ...form, roomName: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Lokasi *</Label>
              <Input className="glass-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Kapasiti *</Label>
                <Input type="number" min={1} className="glass-input" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Status Aktif</Label>
                <div className="flex items-center gap-2 h-9">
                  <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
                  <span className="text-sm">{form.isActive ? 'Aktif' : 'Tidak Aktif'}</span>
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Penerangan</Label>
              <Textarea className="glass-input min-h-[60px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button onClick={save}>{editing ? 'Kemas Kini' : 'Cipta'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
