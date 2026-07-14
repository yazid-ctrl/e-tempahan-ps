'use client'

import { useEffect } from 'react'
import { useAppStore } from '@/stores/app-store'
import { LoginView } from '@/components/app/login-view'
import { DashboardShell } from '@/components/app/dashboard-shell'
import { UserDashboard } from '@/components/app/views/user-dashboard'
import { BookingFormView } from '@/components/app/views/booking-form-view'
import { MyBookingsView } from '@/components/app/views/my-bookings-view'
import { CalendarView } from '@/components/app/views/calendar-view'
import { SupervisorView } from '@/components/app/views/supervisor-view'
import { BookingDetailsView } from '@/components/app/views/booking-details-view'
import { AdminRoomsView } from '@/components/app/views/admin-rooms-view'
import { AdminEquipmentView } from '@/components/app/views/admin-equipment-view'
import { AdminUsersView } from '@/components/app/views/admin-users-view'
import { AdminBlackoutsView } from '@/components/app/views/admin-blackouts-view'
import { NotificationsView } from '@/components/app/views/notifications-view'
import { ReportsView } from '@/components/app/views/reports-view'
import { AuditView } from '@/components/app/views/audit-view'
import { Loader2 } from 'lucide-react'

export default function Home() {
  const user = useAppStore((s) => s.user)
  const loading = useAppStore((s) => s.loading)
  const currentView = useAppStore((s) => s.currentView)
  const bootstrap = useAppStore((s) => s.bootstrap)

  useEffect(() => {
    bootstrap()
  }, [bootstrap])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Memuatkan e-Tempahan PS-JTM...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <LoginView />
  }

  return (
    <DashboardShell>
      {currentView === 'dashboard' && <UserDashboard />}
      {currentView === 'new-booking' && <BookingFormView />}
      {currentView === 'my-bookings' && <MyBookingsView />}
      {currentView === 'calendar' && <CalendarView />}
      {currentView === 'supervisor' && <SupervisorView />}
      {currentView === 'booking-details' && <BookingDetailsView />}
      {currentView === 'admin-rooms' && <AdminRoomsView />}
      {currentView === 'admin-equipment' && <AdminEquipmentView />}
      {currentView === 'admin-users' && <AdminUsersView />}
      {currentView === 'admin-blackouts' && <AdminBlackoutsView />}
      {currentView === 'notifications' && <NotificationsView />}
      {currentView === 'reports' && <ReportsView />}
      {currentView === 'audit' && <AuditView />}
    </DashboardShell>
  )
}
