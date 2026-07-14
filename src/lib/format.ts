// ============================================================
// Shared helpers for booking status display, dates, CSV export
// ============================================================

export const STATUS_LABELS: Record<string, string> = {
  draft: 'Draf',
  pending: 'Menunggu Kelulusan',
  under_review: 'Disemak',
  approved: 'Diluluskan',
  rejected: 'Ditolak',
  cancelled: 'Dibatalkan',
  completed: 'Selesai',
}

export const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  under_review: 'bg-purple-100 text-purple-800 border-purple-200',
  approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-100 text-rose-800 border-rose-200',
  cancelled: 'bg-zinc-100 text-zinc-600 border-zinc-200',
  completed: 'bg-teal-100 text-teal-800 border-teal-200',
}

export const NOTIF_LABELS: Record<string, string> = {
  conflict: 'Pertindihan',
  room_full: 'Bilik Penuh',
  cancelled: 'Pembatalan',
  approved: 'Diluluskan',
  rejected: 'Ditolak',
  reminder: 'Peringatan',
  escalation: 'Eskalasi',
  new_booking: 'Permohonan Baharu',
  returned: 'Dikembalikan',
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('ms-MY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDate(iso: string | Date): string {
  const d = new Date(iso)
  return d.toLocaleDateString('ms-MY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatTime(iso: string | Date): string {
  const d = new Date(iso)
  return d.toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' })
}

export function toLocalInputValue(iso: string | Date): string {
  const d = new Date(iso)
  const tzOffset = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16)
}

export function downloadCSV(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const csv = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = row[h]
          const str = val === null || val === undefined ? '' : String(val)
          // Escape quotes and wrap in quotes if contains comma/newline/quote
          if (/[",\n]/.test(str)) {
            return `"${str.replace(/"/g, '""')}"`
          }
          return str
        })
        .join(',')
    ),
  ].join('\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function roleLabel(role: string): string {
  return role === 'administrator' ? 'Pentadbir' : role === 'supervisor' ? 'Penyelia' : 'Pengguna'
}
