'use client'

import { useEffect, useState } from 'react'
import { Package, Plus, Pencil, Trash2, Loader2 } from 'lucide-react'
import { api, type Equipment } from '@/lib/api-client'
import { PageHeader, GlassCard } from '../ui-bits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'

export function AdminEquipmentView() {
  const [items, setItems] = useState<Equipment[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Equipment | null>(null)
  const [open, setOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [form, setForm] = useState({ equipmentName: '', quantityAvailable: '1' })

  async function load() {
    setLoading(true)
    try {
      const data = await api.listEquipment()
      setItems(data.equipment)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  function openNew() {
    setEditing(null)
    setForm({ equipmentName: '', quantityAvailable: '1' })
    setOpen(true)
  }

  function openEdit(e: Equipment) {
    setEditing(e)
    setForm({ equipmentName: e.equipmentName, quantityAvailable: String(e.quantityAvailable) })
    setOpen(true)
  }

  async function save() {
    if (!form.equipmentName) {
      toast.error('Nama peralatan diperlukan.')
      return
    }
    try {
      const payload = { equipmentName: form.equipmentName, quantityAvailable: Number(form.quantityAvailable) }
      if (editing) {
        await api.updateEquipment(editing.id, payload)
        toast.success('Peralatan dikemas kini.')
      } else {
        await api.createEquipment(payload)
        toast.success('Peralatan baharu dicipta.')
      }
      setOpen(false)
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan.')
    }
  }

  async function confirmDelete() {
    if (!deleteId) return
    try {
      await api.deleteEquipment(deleteId)
      toast.success('Peralatan dipadam.')
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memadam.')
    } finally {
      setDeleteId(null)
    }
  }

  return (
    <div>
      <PageHeader
        title="Pengurusan Peralatan"
        description="Inventori peralatan yang boleh dipilih semasa tempahan."
        action={
          <Button onClick={openNew}>
            <Plus className="w-4 h-4 mr-2" />
            Peralatan Baharu
          </Button>
        }
      />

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
                  <th className="text-left px-4 py-3 font-medium">Nama Peralatan</th>
                  <th className="text-left px-4 py-3 font-medium">Kuantiti Tersedia</th>
                  <th className="text-right px-4 py-3 font-medium">Tindakan</th>
                </tr>
              </thead>
              <tbody>
                {items.map((e) => (
                  <tr key={e.id} className="border-t border-border/60 hover:bg-accent/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Package className="w-4 h-4 text-primary" />
                        </div>
                        <span className="font-medium">{e.equipmentName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-primary">{e.quantityAvailable}</span> unit
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 justify-end">
                        <Button size="icon" variant="ghost" onClick={() => openEdit(e)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="text-destructive" onClick={() => setDeleteId(e.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass-strong">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Peralatan' : 'Peralatan Baharu'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Nama Peralatan *</Label>
              <Input className="glass-input" value={form.equipmentName} onChange={(e) => setForm({ ...form, equipmentName: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Kuantiti Tersedia *</Label>
              <Input type="number" min={0} className="glass-input" value={form.quantityAvailable} onChange={(e) => setForm({ ...form, quantityAvailable: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button onClick={save}>{editing ? 'Kemas Kini' : 'Cipta'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent className="glass-strong">
          <AlertDialogHeader>
            <AlertDialogTitle>Padam Peralatan?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak boleh diundur. Peralatan akan dialih keluar daripada inventori.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Padam
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
