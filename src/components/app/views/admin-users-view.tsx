'use client'

import { useEffect, useState } from 'react'
import { Users, Shield, Loader2, Power, Search } from 'lucide-react'
import { api } from '@/lib/api-client'
import { useAppStore } from '@/stores/app-store'
import { PageHeader, GlassCard, StatCard } from '../ui-bits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { roleLabel, formatDate } from '@/lib/format'
import { toast } from 'sonner'

interface AdminUser {
  id: string
  email: string
  fullName: string
  phoneNo: string | null
  bahagian: string | null
  role: string
  isActive: boolean
  lastLoginAt: string | null
  createdAt: string
  _count: { bookings: number }
}

export function AdminUsersView() {
  const me = useAppStore((s) => s.user)!
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<AdminUser | null>(null)
  const [form, setForm] = useState({ fullName: '', phoneNo: '', bahagian: '', isActive: true, role: 'user' })

  async function load() {
    setLoading(true)
    try {
      const data = await api.listUsers()
      setUsers(data.users as AdminUser[])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  function openEdit(u: AdminUser) {
    setEditing(u)
    setForm({
      fullName: u.fullName,
      phoneNo: u.phoneNo || '',
      bahagian: u.bahagian || '',
      isActive: u.isActive,
      role: u.role,
    })
  }

  async function save() {
    if (!editing) return
    try {
      if (form.role !== editing.role) {
        await api.changeUserRole(editing.id, form.role)
      }
      await api.updateUser(editing.id, {
        fullName: form.fullName,
        phoneNo: form.phoneNo,
        bahagian: form.bahagian,
        isActive: form.isActive,
      })
      toast.success('Pengguna dikemas kini.')
      setEditing(null)
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal.')
    }
  }

  const filtered = users.filter(
    (u) =>
      !search ||
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.bahagian || '').toLowerCase().includes(search.toLowerCase())
  )

  const admins = users.filter((u) => u.role === 'administrator').length
  const supervisors = users.filter((u) => u.role === 'supervisor').length
  const regularUsers = users.filter((u) => u.role === 'user').length

  return (
    <div>
      <PageHeader
        title="Pengguna & Peranan"
        description="Urus akaun pengguna dan tetapkan peranan RBAC."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={Users} label="Jumlah Pengguna" value={users.length} tone="primary" />
        <StatCard icon={Shield} label="Pentadbir" value={admins} tone="primary" />
        <StatCard icon={Shield} label="Penyelia" value={supervisors} tone="emerald" />
        <StatCard icon={Users} label="Pengguna" value={regularUsers} tone="teal" />
      </div>

      <GlassCard className="p-4 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="glass-input pl-9" placeholder="Cari nama, e-mel, bahagian..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </GlassCard>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : (
        <GlassCard className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Pengguna</th>
                  <th className="text-left px-4 py-3 font-medium hidden md:table-cell">Bahagian</th>
                  <th className="text-left px-4 py-3 font-medium">Peranan</th>
                  <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">Log Masuk Terakhir</th>
                  <th className="text-center px-4 py-3 font-medium">Status</th>
                  <th className="text-right px-4 py-3 font-medium">Tindakan</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id} className="border-t border-border/60 hover:bg-accent/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-emerald-500 flex items-center justify-center text-white text-xs font-bold">
                          {u.fullName.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium truncate">{u.fullName} {u.id === me.id && <span className="text-[10px] text-primary">(Anda)</span>}</p>
                          <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-xs text-muted-foreground">{u.bahagian || '—'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                          u.role === 'administrator'
                            ? 'bg-primary/15 text-primary'
                            : u.role === 'supervisor'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {roleLabel(u.role)}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-xs text-muted-foreground">
                      {u.lastLoginAt ? formatDate(u.lastLoginAt) : 'Belum pernah'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block w-2 h-2 rounded-full ${u.isActive ? 'bg-emerald-500' : 'bg-zinc-300'}`} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="outline" onClick={() => openEdit(u)}>
                        Urus
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="glass-strong">
          <DialogHeader>
            <DialogTitle>Urus Pengguna</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/40">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-emerald-500 flex items-center justify-center text-white text-sm font-bold">
                  {editing.fullName.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                </div>
                <div className="min-w-0">
                  <p className="font-medium truncate">{editing.fullName}</p>
                  <p className="text-xs text-muted-foreground truncate">{editing.email}</p>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Nama Penuh</Label>
                <Input className="glass-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Telefon</Label>
                  <Input className="glass-input" value={form.phoneNo} onChange={(e) => setForm({ ...form, phoneNo: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Bahagian</Label>
                  <Input className="glass-input" value={form.bahagian} onChange={(e) => setForm({ ...form, bahagian: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Peranan</Label>
                  <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                    <SelectTrigger className="glass-input">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">Pengguna</SelectItem>
                      <SelectItem value="supervisor">Penyelia</SelectItem>
                      <SelectItem value="administrator">Pentadbir</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Akaun Aktif</Label>
                  <div className="flex items-center gap-2 h-9">
                    <Switch
                      checked={form.isActive}
                      onCheckedChange={(v) => setForm({ ...form, isActive: v })}
                      disabled={editing.id === me.id}
                    />
                    <span className="text-sm">{form.isActive ? 'Aktif' : 'Dinyahaktifkan'}</span>
                  </div>
                </div>
              </div>
              {editing.id === me.id && (
                <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded p-2">
                  Anda tidak boleh menukar peranan atau menyahaktifkan akaun sendiri.
                </p>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Batal</Button>
            <Button onClick={save}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
