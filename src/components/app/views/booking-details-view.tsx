'use client'

import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Calendar,
  MapPin,
  User,
  Phone,
  Mail,
  Users,
  Package,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Ban,
  Loader2,
  MessageSquare,
  History,
} from 'lucide-react'
import { api, type Booking } from '@/lib/api-client'
import { useAppStore } from '@/stores/app-store'
import { PageHeader, GlassCard, StatusBadge } from '../ui-bits'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { formatDateTime } from '@/lib/format'
import { toast } from 'sonner'

interface FullBooking extends Booking {
  user?: { id: string; fullName: string; email: string; phoneNo: string | null; bahagian: string | null }
  approvedByRel?: { id: string; fullName: string } | null
  statusHistory?: Array<{
    id: string
    oldStatus: string | null
    newStatus: string
    changedAt: string
    remarks: string | null
    changedByRel: { id: string; fullName: string }
  }>
  equipment?: Array<{ id: string; quantity: number; equipment: { id: string; equipmentName: string } }>
}

export function BookingDetailsView() {
  const user = useAppStore((s) => s.user)!
  const bookingId = useAppStore((s) => s.selectedBookingId)
  const setView = useAppStore((s) => s.setView)
  const [booking, setBooking] = useState<FullBooking | null>(null)
  const [loading, setLoading] = useState(true)
  const [action, setAction] = useState<null | 'approve' | 'reject' | 'return' | 'cancel'>(null)
  const [remarks, setRemarks] = useState('')
  const [acting, setActing] = useState(false)

  async function load() {
    if (!bookingId) return
    setLoading(true)
    try {
      const data = await api.getBooking(bookingId)
      setBooking(data.booking as FullBooking)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuatkan tempahan.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [bookingId])

  async function handleAction() {
    if (!booking || !action) return
    setActing(true)
    try {
      if (action === 'approve') {
        await api.updateBookingStatus(booking.id, 'approved', remarks)
        toast.success('Tempahan telah diluluskan.')
      } else if (action === 'reject') {
        if (!remarks.trim()) {
          toast.error('Sila berikan sebab penolakan.')
          setActing(false)
          return
        }
        await api.updateBookingStatus(booking.id, 'rejected', remarks)
        toast.success('Tempahan telah ditolak.')
      } else if (action === 'return') {
        await api.updateBookingStatus(booking.id, 'under_review', remarks)
        toast.success('Tempahan dikembalikan untuk pindaan.')
      } else if (action === 'cancel') {
        await api.cancelBooking(booking.id)
        toast.success('Tempahan telah dibatalkan.')
      }
      setAction(null)
      setRemarks('')
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Tindakan gagal.')
    } finally {
      setActing(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    )
  }

  if (!booking) {
    return (
      <div className="text-center py-20">
        <p className="text-sm text-muted-foreground">Tempahan tidak dijumpai.</p>
        <Button className="mt-4" onClick={() => setView('my-bookings')}>
          Kembali
        </Button>
      </div>
    )
  }

  const isSupervisor = user.role === 'supervisor' || user.role === 'administrator'
  const isOwner = booking.userId === user.id
  const canCancel =
    booking.status === 'pending' ||
    booking.status === 'under_review' ||
    booking.status === 'approved'
  const canApprove = isSupervisor && (booking.status === 'pending' || booking.status === 'under_review')
  const canEdit = isOwner && ['pending', 'under_review'].includes(booking.status)

  return (
    <div>
      <button
        onClick={() => setView(user.role === 'user' ? 'my-bookings' : 'dashboard')}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali
      </button>

      <PageHeader
        title={booking.courseName}
        description={`ID Tempahan: ${booking.id.slice(-8).toUpperCase()}`}
        action={<StatusBadge status={booking.status} />}
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <GlassCard className="p-5 sm:p-6">
            <h2 className="font-semibold mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              Butiran Tempahan
            </h2>
            <dl className="grid sm:grid-cols-2 gap-4">
              <Detail icon={MapPin} label="Bilik" value={`${booking.room?.roomName} (${booking.room?.location})`} />
              <Detail icon={Clock} label="Masa" value={`${formatDateTime(booking.startTime)} → ${formatDateTime(booking.endTime)}`} />
              <Detail icon={User} label="Pemohon" value={booking.applicantName} />
              <Detail icon={Phone} label="Telefon" value={booking.phoneNo} />
              <Detail icon={Mail} label="E-mel" value={booking.email} />
              <Detail icon={Users} label="Peserta" value={booking.participantCount ? `${booking.participantCount} orang` : 'Tidak dinyatakan'} />
              {booking.user?.bahagian && <Detail icon={User} label="Bahagian" value={booking.user.bahagian} />}
              <Detail icon={MapPin} label="Kapasiti Bilik" value={`${booking.room?.capacity} peserta`} />
            </dl>
            {booking.notes && (
              <div className="mt-4 pt-4 border-t border-border/60">
                <p className="text-xs text-muted-foreground mb-1">Catatan Pemohon</p>
                <p className="text-sm">{booking.notes}</p>
              </div>
            )}
          </GlassCard>

          {booking.equipment && booking.equipment.length > 0 && (
            <GlassCard className="p-5 sm:p-6">
              <h2 className="font-semibold mb-3 flex items-center gap-2">
                <Package className="w-4 h-4 text-primary" />
                Peralatan Dipohon
              </h2>
              <div className="grid sm:grid-cols-2 gap-2">
                {booking.equipment.map((eq) => (
                  <div key={eq.id} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40 text-sm">
                    <span>{eq.equipment.equipmentName}</span>
                    <span className="font-medium text-primary">×{eq.quantity}</span>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {/* Status history — PRD §FR-1.5 */}
          {booking.statusHistory && booking.statusHistory.length > 0 && (
            <GlassCard className="p-5 sm:p-6">
              <h2 className="font-semibold mb-4 flex items-center gap-2">
                <History className="w-4 h-4 text-primary" />
                Sejarah Status
              </h2>
              <div className="space-y-3">
                {booking.statusHistory.map((h, idx) => (
                  <div key={h.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-primary ring-4 ring-primary/15" />
                      {idx < booking.statusHistory!.length - 1 && <div className="w-0.5 flex-1 bg-border mt-1" />}
                    </div>
                    <div className="pb-3 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <StatusBadge status={h.newStatus} />
                        {h.oldStatus && <span className="text-xs text-muted-foreground">dari {h.oldStatus}</span>}
                        <span className="text-xs text-muted-foreground ml-auto">{formatDateTime(h.changedAt)}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        oleh {h.changedByRel.fullName}
                        {h.remarks && ` · ${h.remarks}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}
        </div>

        {/* Action panel */}
        <div className="space-y-5">
          <GlassCard className="p-5">
            <h2 className="font-semibold mb-3">Tindakan</h2>
            {booking.status === 'rejected' && booking.remarks && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-lg p-3 text-xs mb-3">
                <p className="font-semibold mb-1">Sebab Penolakan</p>
                {booking.remarks}
              </div>
            )}
            {booking.status === 'approved' && booking.approvedByRel && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg p-3 text-xs mb-3">
                <p>Diluluskan oleh <strong>{booking.approvedByRel.fullName}</strong></p>
              </div>
            )}

            <div className="space-y-2">
              {canApprove && (
                <>
                  <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => setAction('approve')}>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Luluskan
                  </Button>
                  <Button className="w-full bg-rose-600 hover:bg-rose-700 text-white" onClick={() => setAction('reject')}>
                    <XCircle className="w-4 h-4 mr-2" />
                    Tolak
                  </Button>
                  <Button variant="outline" className="w-full" onClick={() => setAction('return')}>
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Kembalikan untuk Pindaan
                  </Button>
                </>
              )}
              {canCancel && (
                <Button variant="outline" className="w-full text-destructive hover:bg-destructive/5" onClick={() => setAction('cancel')}>
                  <Ban className="w-4 h-4 mr-2" />
                  {isSupervisor && !isOwner ? 'Batalkan (Override)' : 'Batalkan Tempahan'}
                </Button>
              )}
              {canEdit && (
                <Button variant="outline" className="w-full" onClick={() => setView('new-booking')}>
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Edit Tempahan
                </Button>
              )}
              {!canApprove && !canCancel && !canEdit && (
                <p className="text-xs text-muted-foreground text-center py-4">
                  Tiada tindakan tersedia untuk status semasa.
                </p>
              )}
            </div>
          </GlassCard>

          {isSupervisor && booking.user && (
            <GlassCard className="p-5">
              <h2 className="font-semibold mb-3">Maklumat Pemohon</h2>
              <dl className="space-y-2 text-sm">
                <Detail icon={User} label="Nama" value={booking.user.fullName} />
                <Detail icon={Mail} label="E-mel" value={booking.user.email} />
                <Detail icon={Phone} label="Telefon" value={booking.user.phoneNo || '—'} />
                <Detail icon={User} label="Bahagian" value={booking.user.bahagian || '—'} />
              </dl>
            </GlassCard>
          )}
        </div>
      </div>

      {/* Action dialog */}
      <Dialog open={action !== null} onOpenChange={(o) => !o && setAction(null)}>
        <DialogContent className="glass-strong">
          <DialogHeader>
            <DialogTitle>
              {action === 'approve' && 'Luluskan Tempahan'}
              {action === 'reject' && 'Tolak Tempahan'}
              {action === 'return' && 'Kembalikan untuk Pindaan'}
              {action === 'cancel' && 'Batalkan Tempahan'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>
                {action === 'reject' ? 'Sebab Penolakan *' : action === 'return' ? 'Catatan untuk Pemohon' : action === 'cancel' ? 'Catatan Pembatalan' : 'Catatan (opsyenal)'}
              </Label>
              <Textarea
                className="glass-input min-h-[80px]"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder={
                  action === 'reject'
                    ? 'Nyatakan sebab penolakan...'
                    : 'Sebarang catatan tambahan...'
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAction(null)}>
              Batal
            </Button>
            <Button
              onClick={handleAction}
              disabled={acting}
              className={
                action === 'approve'
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : action === 'reject'
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : ''
              }
            >
              {acting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Sahkan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Detail({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  return (
    <div className="flex items-start gap-2.5">
      <div className="w-8 h-8 rounded-lg bg-muted/50 flex items-center justify-center shrink-0 mt-0.5">
        <Icon className="w-4 h-4 text-muted-foreground" />
      </div>
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="text-sm font-medium break-words">{value}</dd>
      </div>
    </div>
  )
}
