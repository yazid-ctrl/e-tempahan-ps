'use client'

import { useEffect, useState } from 'react'
import { ScrollText, Download, Loader2, Shield, Filter } from 'lucide-react'
import { api } from '@/lib/api-client'
import { PageHeader, GlassCard, StatCard } from '../ui-bits'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadCSV, formatDateTime, roleLabel } from '@/lib/format'

interface AuditLog {
  id: string
  actorId: string | null
  action: string
  targetTable: string
  targetId: string | null
  metadata: Record<string, unknown> | null
  ipAddress: string | null
  createdAt: string
  actor: { id: string; fullName: string; email: string; role: string } | null
}

const ACTION_LABELS: Record<string, string> = {
  LOGIN_SUCCESS: 'Log Masuk Berjaya',
  LOGIN_FAILED: 'Log Masuk Gagal',
  LOGOUT: 'Log Keluar',
  REGISTER: 'Pendaftaran',
  CREATE_BOOKING: 'Cipta Tempahan',
  UPDATE_BOOKING: 'Kemas Kini Tempahan',
  CANCEL_BOOKING: 'Batalkan Tempahan',
  APPROVED_BOOKING: 'Luluskan Tempahan',
  REJECTED_BOOKING: 'Tolak Tempahan',
  CREATE_ROOM: 'Cipta Bilik',
  UPDATE_ROOM: 'Kemas Kini Bilik',
  DEACTIVATE_ROOM: 'Nyahaktif Bilik',
  CREATE_EQUIPMENT: 'Cipta Peralatan',
  UPDATE_EQUIPMENT: 'Kemas Kini Peralatan',
  DELETE_EQUIPMENT: 'Padam Peralatan',
  UPDATE_USER: 'Kemas Kini Pengguna',
  CHANGE_ROLE: 'Tukar Peranan',
  CREATE_BLACKOUT: 'Tetapkan Blackout',
  SYSTEM_SEED: 'Seed Sistem',
}

export function AuditView() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [actionFilter, setActionFilter] = useState('all')

  async function load() {
    setLoading(true)
    try {
      const data = await api.getAuditLogs(actionFilter === 'all' ? undefined : actionFilter)
      setLogs(data.logs as AuditLog[])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [actionFilter])

  function exportCSV() {
    const rows = logs.map((l) => ({
      Tarikh: formatDateTime(l.createdAt),
      Tindakan: ACTION_LABELS[l.action] || l.action,
      Pengguna: l.actor?.fullName || 'Sistem',
      Peranan: l.actor ? roleLabel(l.actor.role) : '',
      Jadual: l.targetTable,
      ID: l.targetId || '',
      IP: l.ipAddress || '',
    }))
    downloadCSV(`log-audit-jtm-${Date.now()}.csv`, rows)
  }

  const uniqueActions = Array.from(new Set(logs.map((l) => l.action)))

  return (
    <div>
      <PageHeader
        title="Log Audit Sistem"
        description="Jejak audit semua tindakan kritikal dalam sistem (PRD §FR-7.2)."
        action={
          <Button onClick={exportCSV} disabled={logs.length === 0}>
            <Download className="w-4 h-4 mr-2" />
            Eksport CSV
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <StatCard icon={ScrollText} label="Jumlah Log" value={logs.length} tone="primary" />
        <StatCard icon={Shield} label="Jenis Tindakan" value={uniqueActions.length} tone="emerald" />
        <StatCard icon={Filter} label="Penapis Aktif" value={actionFilter === 'all' ? 'Semua' : ACTION_LABELS[actionFilter] || actionFilter} tone="teal" />
      </div>

      <GlassCard className="p-4 mb-4">
        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="glass-input sm:w-72">
            <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Tindakan</SelectItem>
            {Object.entries(ACTION_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>
                {v}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </GlassCard>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : logs.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <ScrollText className="w-12 h-12 mx-auto mb-3 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">Tiada log audit.</p>
        </GlassCard>
      ) : (
        <GlassCard className="p-0 overflow-hidden">
          <div className="overflow-x-auto max-h-[600px] scrollbar-thin">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs uppercase text-muted-foreground sticky top-0">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Tarikh/Masa</th>
                  <th className="text-left px-4 py-3 font-medium">Tindakan</th>
                  <th className="text-left px-4 py-3 font-medium">Pengguna</th>
                  <th className="text-left px-4 py-3 font-medium hidden md:table-cell">Jadual</th>
                  <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">IP</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id} className="border-t border-border/60 hover:bg-accent/30">
                    <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateTime(l.createdAt)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="text-xs font-medium px-2 py-0.5 rounded bg-primary/10 text-primary">
                        {ACTION_LABELS[l.action] || l.action}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      {l.actor ? (
                        <div>
                          <p className="text-xs font-medium">{l.actor.fullName}</p>
                          <p className="text-[10px] text-muted-foreground">{roleLabel(l.actor.role)}</p>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Sistem</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-xs hidden md:table-cell text-muted-foreground">{l.targetTable}</td>
                    <td className="px-4 py-2.5 text-xs hidden lg:table-cell text-muted-foreground font-mono">{l.ipAddress || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}
    </div>
  )
}
