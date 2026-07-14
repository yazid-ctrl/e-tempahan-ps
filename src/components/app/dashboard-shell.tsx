'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  CalendarPlus,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  DoorOpen,
  Package,
  Users,
  Ban,
  Bell,
  BarChart3,
  ScrollText,
  LogOut,
  Building2,
  Menu,
  X,
  Wifi,
} from 'lucide-react'
import { useAppStore, type ViewKey } from '@/stores/app-store'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { roleLabel } from '@/lib/format'
import { NotificationBell } from './notification-bell'

interface NavItem {
  key: ViewKey
  label: string
  icon: React.ComponentType<{ className?: string }>
  roles: Array<'user' | 'supervisor' | 'administrator'>
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'Utama',
    items: [
      { key: 'dashboard', label: 'Papan Pemuka', icon: LayoutDashboard, roles: ['user', 'supervisor', 'administrator'] },
      { key: 'new-booking', label: 'Tempah Bilik Baharu', icon: CalendarPlus, roles: ['user', 'supervisor', 'administrator'] },
      { key: 'my-bookings', label: 'Tempahan Saya', icon: CalendarDays, roles: ['user', 'supervisor', 'administrator'] },
      { key: 'calendar', label: 'Kalendar Ketersediaan', icon: CalendarRange, roles: ['user', 'supervisor', 'administrator'] },
    ],
  },
  {
    title: 'Kelulusan',
    items: [
      { key: 'supervisor', label: 'Tempahan Menunggu', icon: CheckSquare, roles: ['supervisor', 'administrator'] },
    ],
  },
  {
    title: 'Pentadbiran',
    items: [
      { key: 'admin-rooms', label: 'Bilik Kuliah', icon: DoorOpen, roles: ['administrator'] },
      { key: 'admin-equipment', label: 'Peralatan', icon: Package, roles: ['administrator'] },
      { key: 'admin-users', label: 'Pengguna & Peranan', icon: Users, roles: ['administrator'] },
      { key: 'admin-blackouts', label: 'Tarikh Blackout', icon: Ban, roles: ['supervisor', 'administrator'] },
    ],
  },
  {
    title: 'Laporan',
    items: [
      { key: 'reports', label: 'Laporan Penggunaan', icon: BarChart3, roles: ['supervisor', 'administrator'] },
      { key: 'audit', label: 'Log Audit', icon: ScrollText, roles: ['administrator'] },
    ],
  },
]

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const user = useAppStore((s) => s.user)
  const currentView = useAppStore((s) => s.currentView)
  const setView = useAppStore((s) => s.setView)
  const logout = useAppStore((s) => s.logout)
  const realtimeConnected = useAppStore((s) => s.realtimeConnected)
  const [mobileOpen, setMobileOpen] = useState(false)

  if (!user) return null

  const visibleGroups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((i) => i.roles.includes(user.role)),
  })).filter((g) => g.items.length > 0)

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top bar */}
      <header className="sticky top-0 z-40 glass border-b border-border/60">
        <div className="flex items-center gap-3 px-4 sm:px-6 h-16">
          <button
            className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-accent/50"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Tukar menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-emerald-500 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-bold leading-tight">e-Tempahan PS-JTM</p>
              <p className="text-[10px] text-muted-foreground leading-tight">Pusat Sumber JTM</p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground">
              <Wifi className={`w-3.5 h-3.5 ${realtimeConnected ? 'text-emerald-500' : 'text-zinc-400'}`} />
              <span>{realtimeConnected ? 'Masa nyata' : 'Terputus'}</span>
            </div>
            <NotificationBell />
            <div className="hidden md:flex items-center gap-2 pl-3 border-l border-border/60">
              <div className="text-right">
                <p className="text-xs font-medium leading-tight">{user.fullName}</p>
                <p className="text-[10px] text-muted-foreground leading-tight">{user.bahagian || '—'}</p>
              </div>
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                {roleLabel(user.role)}
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              className="text-muted-foreground hover:text-destructive"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline ml-1.5">Log Keluar</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex">
        {/* Sidebar - desktop */}
        <aside className="hidden lg:flex w-64 flex-col glass border-r border-border/60 sticky top-16 self-start max-h-[calc(100vh-4rem)] overflow-y-auto scrollbar-thin">
          <SidebarContent
            visibleGroups={visibleGroups}
            currentView={currentView}
            onNavigate={(v) => {
              setView(v)
            }}
          />
        </aside>

        {/* Sidebar - mobile drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="lg:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
                onClick={() => setMobileOpen(false)}
              />
              <motion.aside
                initial={{ x: -300 }}
                animate={{ x: 0 }}
                exit={{ x: -300 }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="lg:hidden fixed left-0 top-0 bottom-0 w-72 glass-strong border-r border-border/60 z-50 overflow-y-auto scrollbar-thin pt-16"
              >
                <SidebarContent
                  visibleGroups={visibleGroups}
                  currentView={currentView}
                  onNavigate={(v) => {
                    setView(v)
                    setMobileOpen(false)
                  }}
                />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Footer - sticky to bottom */}
      <footer className="mt-auto glass border-t border-border/60">
        <div className="px-4 sm:px-6 py-4 text-center text-xs text-muted-foreground">
          <p>
            © 2026 Jabatan Tenaga Manusia (JTM) · Pusat Sumber ·{' '}
            <span className="text-primary">e-Tempahan PS-JTM v1.0</span>
          </p>
          <p className="mt-1">Klasifikasi: SULIT — Pematuhan PDPA 2010 & Kerangka Keselamatan Siber Sektor Awam</p>
        </div>
      </footer>
    </div>
  )
}

function SidebarContent({
  visibleGroups,
  currentView,
  onNavigate,
}: {
  visibleGroups: Array<{ title: string; items: NavItem[] }>
  currentView: ViewKey
  onNavigate: (v: ViewKey) => void
}) {
  return (
    <nav className="p-4 space-y-6">
      {visibleGroups.map((group) => (
        <div key={group.title}>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-3 mb-2">
            {group.title}
          </p>
          <div className="space-y-1">
            {group.items.map((item) => {
              const active = currentView === item.key
              return (
                <button
                  key={item.key}
                  onClick={() => onNavigate(item.key)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    active
                      ? 'bg-primary/15 text-primary border border-primary/20'
                      : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground border border-transparent'
                  }`}
                >
                  <item.icon className="w-4.5 h-4.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </nav>
  )
}
