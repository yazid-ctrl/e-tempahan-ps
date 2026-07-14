'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Building2, Lock, Mail, User, Phone, Briefcase, ShieldCheck, Loader2, CalendarCheck } from 'lucide-react'
import { useAppStore } from '@/stores/app-store'
import { api } from '@/lib/api-client'
import { toast } from 'sonner'

export function LoginView() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phoneNo, setPhoneNo] = useState('')
  const [bahagian, setBahagian] = useState('')
  const bootstrap = useAppStore((s) => s.bootstrap)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      if (mode === 'login') {
        await api.login(email, password)
      } else {
        await api.register({ fullName, email, password, phoneNo, bahagian })
      }
      await bootstrap()
      toast.success(mode === 'login' ? 'Berjaya log masuk.' : 'Pendaftaran berjaya. Selamat datang!')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Ralat tidak diketahui.')
    } finally {
      setLoading(false)
    }
  }

  function fillDemo(role: 'admin' | 'supervisor' | 'user') {
    const map = {
      admin: 'admin@jtm.gov.my',
      supervisor: 'supervisor@jtm.gov.my',
      user: 'kumar@jtm.gov.my',
    }
    setEmail(map[role])
    setPassword('JTM@pass2026')
    setMode('login')
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-5xl grid lg:grid-cols-2 gap-6 lg:gap-8 items-stretch"
      >
        {/* Branding panel */}
        <div className="hidden lg:flex flex-col justify-between glass-card p-8 xl:p-10 relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-primary/20 blur-3xl" />
          <div className="absolute -bottom-24 -left-10 w-72 h-72 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-emerald-500 flex items-center justify-center glow-primary">
                <Building2 className="w-8 h-8 text-white" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Jabatan Tenaga Manusia</p>
                <p className="text-lg font-bold">Pusat Sumber JTM</p>
              </div>
            </div>
            <h1 className="text-3xl xl:text-4xl font-bold leading-tight mb-4">
              <span className="gradient-text">e-Tempahan PS-JTM</span>
            </h1>
            <p className="text-muted-foreground text-base leading-relaxed mb-6">
              Sistem Tempahan Bilik Kuliah Pusat Sumber. Tempah bilik kuliah secara atas talian dengan pengesanan pertindihan automatik, aliran kelulusan berperingkat, dan notifikasi masa nyata.
            </p>
            <div className="space-y-3">
              {[
                { icon: CalendarCheck, text: 'Pengesanan pertindihan & kapasiti masa nyata' },
                { icon: ShieldCheck, text: 'Kawalan akses berperingkat (RBAC) & jejak audit' },
                { icon: Lock, text: 'Autentikasi selamat dengan kata laluan terenkripsi' },
              ].map((f, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <f.icon className="w-5 h-5 text-primary" />
                  </div>
                  <span className="text-sm">{f.text}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="relative z-10 text-xs text-muted-foreground mt-8">
            Klasifikasi: SULIT — Untuk Kegunaan Dalaman JTM · PDPA 2010
          </p>
        </div>

        {/* Auth form */}
        <div className="glass-card p-6 sm:p-8 xl:p-10">
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-emerald-500 flex items-center justify-center">
              <Building2 className="w-7 h-7 text-white" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">JTM</p>
              <p className="font-bold">e-Tempahan PS-JTM</p>
            </div>
          </div>

          <div className="flex gap-1 p-1 rounded-xl bg-muted/60 mb-6">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                mode === 'login' ? 'bg-background shadow-sm text-primary' : 'text-muted-foreground'
              }`}
            >
              Log Masuk
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                mode === 'register' ? 'bg-background shadow-sm text-primary' : 'text-muted-foreground'
              }`}
            >
              Daftar Baharu
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <Field icon={User} label="Nama Penuh" required>
                <input
                  className="glass-input w-full rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/40"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Cth: Ahmad bin Ali"
                  required
                  minLength={3}
                />
              </Field>
            )}
            <Field icon={Mail} label="E-mel" required>
              <input
                type="email"
                className="glass-input w-full rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/40"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@jtm.gov.my"
                required
              />
            </Field>
            {mode === 'register' && (
              <>
                <Field icon={Phone} label="No. Telefon" required>
                  <input
                    className="glass-input w-full rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/40"
                    value={phoneNo}
                    onChange={(e) => setPhoneNo(e.target.value)}
                    placeholder="01X-XXXXXXX"
                    required
                  />
                </Field>
                <Field icon={Briefcase} label="Bahagian / Unit">
                  <input
                    className="glass-input w-full rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/40"
                    value={bahagian}
                    onChange={(e) => setBahagian(e.target.value)}
                    placeholder="Cth: Bahagian Latihan Teknologikal"
                  />
                </Field>
              </>
            )}
            <Field icon={Lock} label="Kata Laluan" required>
              <input
                type="password"
                className="glass-input w-full rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/40"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
              {mode === 'register' && (
                <p className="text-xs text-muted-foreground mt-1.5">
                  Min 8 aksara dengan huruf besar, huruf kecil, nombor & aksara khas.
                </p>
              )}
            </Field>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-lg py-2.5 transition-colors disabled:opacity-60 flex items-center justify-center gap-2 glow-primary"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : mode === 'login' ? (
                'Log Masuk'
              ) : (
                'Daftar Akaun'
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-border/60">
            <p className="text-xs text-muted-foreground mb-2 text-center">Akaun demo (klik untuk auto-isi):</p>
            <div className="grid grid-cols-3 gap-2">
              {(['admin', 'supervisor', 'user'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => fillDemo(r)}
                  className="text-xs py-2 px-2 rounded-lg border border-border/60 hover:bg-accent/50 transition-colors capitalize"
                >
                  {r === 'admin' ? 'Pentadbir' : r === 'supervisor' ? 'Penyelia' : 'Pengguna'}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground mt-2 text-center">Kata laluan: JTM@pass2026</p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

function Field({
  icon: Icon,
  label,
  required,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-sm font-medium mb-1.5">
        <Icon className="w-4 h-4 text-muted-foreground" />
        {label}
        {required && <span className="text-destructive">*</span>}
      </label>
      {children}
    </div>
  )
}
