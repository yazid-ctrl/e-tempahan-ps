'use client'

import { useEffect, useState } from 'react'
import { BarChart3, Download, Loader2, TrendingUp, DoorOpen, CheckCircle2, Users } from 'lucide-react'
import { api } from '@/lib/api-client'
import { PageHeader, GlassCard, StatCard } from '../ui-bits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { STATUS_LABELS, downloadCSV, formatDateTime } from '@/lib/format'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'

const PIE_COLORS = ['#0d9488', '#f59e0b', '#a855f7', '#10b981', '#f43f5e', '#71717a', '#14b8a6']

interface ReportData {
  summary: {
    totalBookings: number
    statusCounts: Record<string, number>
    rooms: Array<{ roomId: string; roomName: string; location: string; capacity: number; total: number; approved: number; completed: number; totalHours: number }>
    byBahagian: Array<{ bahagian: string; total: number }>
  }
  bookings: Array<Record<string, unknown>>
}

export function ReportsView() {
  const [data, setData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(true)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  async function load() {
    setLoading(true)
    try {
      const result = await api.getUtilizationReport(from || undefined, to || undefined)
      setData(result as unknown as ReportData)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [from, to])

  function exportCSV() {
    if (!data) return
    const rows = data.bookings.map((b) => ({
      Kursus: b.courseName,
      Pemohon: b.applicantName,
      Bilik: b.roomName,
      Lokasi: b.location,
      Bahagian: b.bahagian || '',
      MasaMula: formatDateTime(b.startTime as string),
      MasaTamat: formatDateTime(b.endTime as string),
      Status: STATUS_LABELS[b.status as string] || b.status,
      Peserta: b.participantCount || '',
    }))
    downloadCSV(`laporan-tempahan-jtm-${Date.now()}.csv`, rows)
  }

  const statusData = data
    ? Object.entries(data.summary.statusCounts).map(([k, v]) => ({ name: STATUS_LABELS[k] || k, value: v }))
    : []

  const roomData = data?.summary.rooms.sort((a, b) => b.totalHours - a.totalHours).slice(0, 8) || []

  return (
    <div>
      <PageHeader
        title="Laporan Penggunaan Bilik"
        description="Analitik penggunaan bilik kuliah & kadar kelulusan."
        action={
          <Button onClick={exportCSV} disabled={!data || data.bookings.length === 0}>
            <Download className="w-4 h-4 mr-2" />
            Eksport CSV
          </Button>
        }
      />

      <GlassCard className="p-4 mb-6">
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Dari Tarikh</Label>
            <Input type="date" className="glass-input" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Hingga Tarikh</Label>
            <Input type="date" className="glass-input" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
      </GlassCard>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : !data ? null : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard icon={BarChart3} label="Jumlah Tempahan" value={data.summary.totalBookings} tone="primary" />
            <StatCard icon={CheckCircle2} label="Diluluskan" value={data.summary.statusCounts.approved || 0} tone="emerald" />
            <StatCard icon={DoorOpen} label="Bilik Digunakan" value={data.summary.rooms.length} tone="teal" />
            <StatCard icon={Users} label="Bahagian Aktif" value={data.summary.byBahagian.length} tone="amber" />
          </div>

          <div className="grid lg:grid-cols-2 gap-6 mb-6">
            <GlassCard className="p-5">
              <h2 className="font-semibold mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Jam Penggunaan per Bilik (Top 8)
              </h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={roomData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.9 0 0)" />
                  <XAxis dataKey="roomName" tick={{ fontSize: 10 }} angle={-25} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ background: 'rgba(255,255,255,0.95)', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 12 }}
                    formatter={(v: number) => [`${v.toFixed(1)} jam`, 'Penggunaan']}
                  />
                  <Bar dataKey="totalHours" fill="#0d9488" radius={[4, 4, 0, 0]} name="Jam Penggunaan" />
                </BarChart>
              </ResponsiveContainer>
            </GlassCard>

            <GlassCard className="p-5">
              <h2 className="font-semibold mb-4 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                Taburan Status Tempahan
              </h2>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={(e) => `${e.name}: ${e.value}`}
                    labelLine={false}
                  >
                    {statusData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'rgba(255,255,255,0.95)', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </GlassCard>
          </div>

          <GlassCard className="p-0 overflow-hidden">
            <div className="p-4 border-b border-border/60">
              <h2 className="font-semibold">Senarai Tempahan ({data.bookings.length})</h2>
            </div>
            <div className="overflow-x-auto max-h-96 scrollbar-thin">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-xs uppercase text-muted-foreground sticky top-0">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium">Kursus</th>
                    <th className="text-left px-4 py-3 font-medium">Bilik</th>
                    <th className="text-left px-4 py-3 font-medium hidden md:table-cell">Bahagian</th>
                    <th className="text-left px-4 py-3 font-medium">Masa</th>
                    <th className="text-left px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.bookings.slice(0, 50).map((b, i) => (
                    <tr key={i} className="border-t border-border/60 hover:bg-accent/30">
                      <td className="px-4 py-2.5 font-medium truncate max-w-[200px]">{b.courseName as string}</td>
                      <td className="px-4 py-2.5 text-xs">{b.roomName as string}</td>
                      <td className="px-4 py-2.5 text-xs hidden md:table-cell text-muted-foreground">{(b.bahagian as string) || '—'}</td>
                      <td className="px-4 py-2.5 text-xs">{formatDateTime(b.startTime as string)}</td>
                      <td className="px-4 py-2.5">
                        <span className="text-xs">{STATUS_LABELS[b.status as string] || b.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </>
      )}
    </div>
  )
}
