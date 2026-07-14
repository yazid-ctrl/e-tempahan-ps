'use client'

import { useEffect, useState, useCallback } from 'react'
import { CalendarPlus, AlertTriangle, CheckCircle2, Loader2, Lightbulb, X } from 'lucide-react'
import { api, type Room, type Equipment } from '@/lib/api-client'
import { useAppStore } from '@/stores/app-store'
import { PageHeader, GlassCard } from '../ui-bits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'

interface ConflictState {
  hasConflict: boolean
  conflicts: Array<{ id: string; applicantName: string; courseName: string; startTime: string; endTime: string; status: string }>
  capacityExceeded: boolean
  roomCapacity: number
  blackoutConflict: boolean
  blackoutReason?: string
  alternatives: Array<{ id: string; roomName: string; location: string; capacity: number }>
}

export function BookingFormView() {
  const user = useAppStore((s) => s.user)!
  const setView = useAppStore((s) => s.setView)
  const openBooking = useAppStore((s) => s.openBooking)

  const [rooms, setRooms] = useState<Room[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [checking, setChecking] = useState(false)
  const [conflict, setConflict] = useState<ConflictState | null>(null)

  const [form, setForm] = useState({
    roomId: '',
    applicantName: user.fullName,
    phoneNo: user.phoneNo || '',
    email: user.email,
    courseName: '',
    date: '',
    startTime: '',
    endTime: '',
    participantCount: '',
    notes: '',
  })
  const [selectedEquipment, setSelectedEquipment] = useState<Record<string, number>>({})

  useEffect(() => {
    Promise.all([api.listRooms(), api.listEquipment()])
      .then(([r, e]) => {
        setRooms(r.rooms.filter((x) => x.isActive))
        setEquipment(e.equipment)
      })
      .catch(() => toast.error('Gagal memuatkan data bilik/peralatan.'))
  }, [])

  const startISO = form.date && form.startTime ? `${form.date}T${form.startTime}` : ''
  const endISO = form.date && form.endTime ? `${form.date}T${form.endTime}` : ''

  const checkConflict = useCallback(async () => {
    if (!form.roomId || !startISO || !endISO) return
    setChecking(true)
    try {
      const result = await api.checkAvailability({
        roomId: form.roomId,
        startTime: startISO,
        endTime: endISO,
        participantCount: form.participantCount ? Number(form.participantCount) : null,
      })
      setConflict(result)
    } catch {
      setConflict(null)
    } finally {
      setChecking(false)
    }
  }, [form.roomId, startISO, endISO, form.participantCount])

  useEffect(() => {
    setConflict(null)
    const t = setTimeout(() => {
      if (form.roomId && startISO && endISO && new Date(startISO) < new Date(endISO)) {
        checkConflict()
      }
    }, 500)
    return () => clearTimeout(t)
  }, [form.roomId, startISO, endISO, form.participantCount, checkConflict])

  const selectedRoom = rooms.find((r) => r.id === form.roomId)
  const canSubmit =
    form.roomId &&
    form.applicantName &&
    form.phoneNo &&
    form.email &&
    form.courseName &&
    startISO &&
    endISO &&
    new Date(startISO) < new Date(endISO) &&
    new Date(startISO) > new Date() &&
    !conflict?.hasConflict &&
    !conflict?.capacityExceeded &&
    !conflict?.blackoutConflict &&
    !submitting

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit) return
    setSubmitting(true)
    try {
      const eqArr = Object.entries(selectedEquipment)
        .filter(([, q]) => q > 0)
        .map(([equipmentId, quantity]) => ({ equipmentId, quantity }))
      const result = await api.createBooking({
        roomId: form.roomId,
        applicantName: form.applicantName,
        phoneNo: form.phoneNo,
        email: form.email,
        courseName: form.courseName,
        startTime: startISO,
        endTime: endISO,
        participantCount: form.participantCount ? Number(form.participantCount) : null,
        notes: form.notes || undefined,
        equipment: eqArr.length > 0 ? eqArr : undefined,
      })
      toast.success('Tempahan berjaya dihantar! Menunggu kelulusan Supervisor.')
      openBooking(result.booking.id)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mencipta tempahan.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Tempah Bilik Kuliah Baharu"
        description="Isi borang di bawah. Sistem akan menyemak pertindihan & kapasiti secara automatik."
      />

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <GlassCard className="p-5 sm:p-6 space-y-4">
            <h2 className="font-semibold flex items-center gap-2">
              <CalendarPlus className="w-4 h-4 text-primary" />
              Maklumat Tempahan
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Bilik Kuliah *</Label>
                <Select value={form.roomId} onValueChange={(v) => setForm({ ...form, roomId: v })}>
                  <SelectTrigger className="glass-input">
                    <SelectValue placeholder="Pilih bilik" />
                  </SelectTrigger>
                  <SelectContent>
                    {rooms.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.roomName} ({r.capacity} pax) — {r.location}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Nama Kursus / Program *</Label>
                <Input
                  className="glass-input"
                  value={form.courseName}
                  onChange={(e) => setForm({ ...form, courseName: e.target.value })}
                  placeholder="Cth: Kursus Asas Keselamatan Siber"
                  required
                />
              </div>
            </div>

            {selectedRoom && (
              <div className="text-xs bg-muted/40 rounded-lg p-3 border border-border/60">
                <strong>{selectedRoom.roomName}</strong> · {selectedRoom.location} · Kapasiti:{' '}
                <span className="text-primary font-medium">{selectedRoom.capacity} peserta</span>
                {selectedRoom.description && <p className="text-muted-foreground mt-1">{selectedRoom.description}</p>}
              </div>
            )}

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>Tarikh *</Label>
                <Input
                  type="date"
                  className="glass-input"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  min={new Date().toISOString().slice(0, 10)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Masa Mula *</Label>
                <Input
                  type="time"
                  className="glass-input"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Masa Tamat *</Label>
                <Input
                  type="time"
                  className="glass-input"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  required
                />
              </div>
            </div>

            {form.startTime && form.endTime && new Date(startISO) >= new Date(endISO) && (
              <p className="text-xs text-destructive flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Masa tamat mesti selepas masa mula.
              </p>
            )}

            {/* Live conflict detection feedback — PRD §FR-3.2 */}
            <AnimatePresence>
              {checking && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="text-xs text-muted-foreground flex items-center gap-2"
                >
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Menyemak ketersediaan bilik...
                </motion.div>
              )}
              {conflict && !checking && conflict.hasConflict && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-rose-50 border border-rose-200 text-rose-800 rounded-lg p-3 text-xs"
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold">Pertindihan Tempahan Dikesan!</p>
                      <p className="mt-1">Bilik ini telah ditempah pada slot masa yang sama:</p>
                      <ul className="mt-1.5 space-y-1">
                        {conflict.conflicts.map((c) => (
                          <li key={c.id}>
                            • {c.courseName} ({c.applicantName}) —{' '}
                            {new Date(c.startTime).toLocaleString('ms-MY', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </motion.div>
              )}
              {conflict && !checking && conflict.blackoutConflict && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-3 text-xs flex items-start gap-2"
                >
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold">Bilik Tidak Tersedia (Blackout)</p>
                    <p className="mt-0.5">{conflict.blackoutReason || 'Penyelenggaraan'}</p>
                  </div>
                </motion.div>
              )}
              {conflict && !checking && conflict.capacityExceeded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-3 text-xs flex items-start gap-2"
                >
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold">Bilik Penuh</p>
                    <p className="mt-0.5">
                      {conflict.requestedParticipants} peserta melebihi kapasiti maksimum ({conflict.roomCapacity}).
                    </p>
                  </div>
                </motion.div>
              )}
              {conflict && !checking && !conflict.hasConflict && !conflict.capacityExceeded && !conflict.blackoutConflict && form.roomId && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg p-3 text-xs flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Bilik tersedia untuk slot masa ini. Tiada pertindihan.
                </motion.div>
              )}
            </AnimatePresence>

            {/* Alternative suggestions — PRD §FR-3.2 */}
            {conflict && (conflict.hasConflict || conflict.capacityExceeded || conflict.blackoutConflict) && conflict.alternatives.length > 0 && (
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 text-xs">
                <p className="font-semibold flex items-center gap-1.5 mb-2">
                  <Lightbulb className="w-4 h-4 text-primary" />
                  Bilik alternatif yang tersedia:
                </p>
                <div className="flex flex-wrap gap-2">
                  {conflict.alternatives.slice(0, 5).map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setForm({ ...form, roomId: a.id })}
                      className="px-2.5 py-1 rounded-md bg-background border border-border hover:border-primary/40 transition-colors"
                    >
                      {a.roomName} ({a.capacity} pax)
                    </button>
                  ))}
                </div>
              </div>
            )}
          </GlassCard>

          <GlassCard className="p-5 sm:p-6 space-y-4">
            <h2 className="font-semibold">Peralatan Diperlukan</h2>
            <p className="text-xs text-muted-foreground -mt-2">Pilih peralatan tambahan untuk tempahan ini.</p>
            <div className="grid sm:grid-cols-2 gap-2">
              {equipment.map((eq) => {
                const qty = selectedEquipment[eq.id] || 0
                return (
                  <div
                    key={eq.id}
                    className={`flex items-center justify-between p-2.5 rounded-lg border transition-colors ${
                      qty > 0 ? 'border-primary/40 bg-primary/5' : 'border-border/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{eq.equipmentName}</p>
                      <p className="text-[10px] text-muted-foreground">Stok: {eq.quantityAvailable}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {qty > 0 ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setSelectedEquipment((p) => ({ ...p, [eq.id]: Math.max(0, qty - 1) }))}
                            className="w-7 h-7 rounded-md border border-border hover:bg-accent flex items-center justify-center"
                          >
                            −
                          </button>
                          <span className="w-6 text-center text-sm font-medium">{qty}</span>
                          <button
                            type="button"
                            onClick={() => setSelectedEquipment((p) => ({ ...p, [eq.id]: Math.min(eq.quantityAvailable, qty + 1) }))}
                            className="w-7 h-7 rounded-md border border-border hover:bg-accent flex items-center justify-center"
                          >
                            +
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedEquipment((p) => { const c = { ...p }; delete c[eq.id]; return c })}
                            className="w-7 h-7 rounded-md text-muted-foreground hover:text-destructive flex items-center justify-center"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <Button type="button" variant="outline" size="sm" onClick={() => setSelectedEquipment((p) => ({ ...p, [eq.id]: 1 }))}>
                          Tambah
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </GlassCard>

          <GlassCard className="p-5 sm:p-6 space-y-4">
            <h2 className="font-semibold">Catatan Tambahan</h2>
            <Textarea
              className="glass-input min-h-[80px]"
              placeholder="Sebarang keperluan atau permintaan khas..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </GlassCard>
        </div>

        {/* Sidebar summary */}
        <div className="space-y-5">
          <GlassCard className="p-5 sticky top-20">
            <h2 className="font-semibold mb-3">Ringkasan Tempahan</h2>
            <dl className="space-y-2.5 text-sm">
              <SummaryRow label="Pemohon" value={form.applicantName || '—'} />
              <SummaryRow label="E-mel" value={form.email || '—'} />
              <SummaryRow label="Bilik" value={selectedRoom?.roomName || '—'} />
              <SummaryRow label="Lokasi" value={selectedRoom?.location || '—'} />
              <SummaryRow label="Kapasiti" value={selectedRoom ? `${selectedRoom.capacity} pax` : '—'} />
              <SummaryRow
                label="Tarikh & Masa"
                value={startISO && endISO ? `${startISO.replace('T', ' ')} → ${endISO.replace('T', ' ')}` : '—'}
              />
              <SummaryRow
                label="Peserta"
                value={form.participantCount ? `${form.participantCount} orang` : 'Tidak dinyatakan'}
              />
              <SummaryRow label="Peralatan" value={Object.keys(selectedEquipment).filter((k) => selectedEquipment[k] > 0).length + ' item'} />
            </dl>

            <div className="mt-4 pt-4 border-t border-border/60 space-y-2">
              <Button type="submit" className="w-full glow-primary" disabled={!canSubmit}>
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Menghantar...
                  </>
                ) : (
                  'Hantar Tempahan'
                )}
              </Button>
              <Button type="button" variant="outline" className="w-full" onClick={() => setView('dashboard')}>
                Batal
              </Button>
            </div>
          </GlassCard>
        </div>
      </form>
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="text-right text-xs font-medium break-words min-w-0">{value}</dd>
    </div>
  )
}
