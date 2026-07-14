'use client'

import { create } from 'zustand'
import { io, Socket } from 'socket.io-client'

export type Role = 'user' | 'supervisor' | 'administrator'

export interface SessionUser {
  id: string
  email: string
  fullName: string
  role: Role
  bahagian?: string | null
  phoneNo?: string | null
}

export type ViewKey =
  | 'dashboard'
  | 'new-booking'
  | 'my-bookings'
  | 'calendar'
  | 'supervisor'
  | 'booking-details'
  | 'admin-rooms'
  | 'admin-equipment'
  | 'admin-users'
  | 'admin-blackouts'
  | 'notifications'
  | 'reports'
  | 'audit'

interface AppState {
  user: SessionUser | null
  loading: boolean
  currentView: ViewKey
  selectedBookingId: string | null
  realtimeConnected: boolean
  socket: Socket | null

  setUser: (user: SessionUser | null) => void
  setLoading: (loading: boolean) => void
  setView: (view: ViewKey) => void
  openBooking: (id: string) => void
  connectRealtime: (userId: string) => void
  disconnectRealtime: () => void
  bootstrap: () => Promise<void>
  logout: () => Promise<void>
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  loading: true,
  currentView: 'dashboard',
  selectedBookingId: null,
  realtimeConnected: false,
  socket: null,

  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),

  setView: (view) => set({ currentView: view }),

  openBooking: (id) => set({ selectedBookingId: id, currentView: 'booking-details' }),

  connectRealtime: (userId) => {
    const existing = get().socket
    if (existing) {
      existing.disconnect()
    }
    // Connect via gateway path with XTransformPort for the realtime service (port 3003)
    const socket = io('/?XTransformPort=3003', {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
    })
    socket.on('connect', () => {
      socket.emit('authenticate', userId)
      set({ realtimeConnected: true })
    })
    socket.on('disconnect', () => set({ realtimeConnected: false }))
    socket.on('notification', () => {
      window.dispatchEvent(new CustomEvent('jtm:notification'))
    })
    socket.on('booking_update', () => {
      window.dispatchEvent(new CustomEvent('jtm:booking-update'))
    })
    set({ socket })
  },

  disconnectRealtime: () => {
    const socket = get().socket
    if (socket) {
      socket.disconnect()
      set({ socket: null, realtimeConnected: false })
    }
  },

  bootstrap: async () => {
    set({ loading: true })
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' })
      if (res.ok) {
        const json = await res.json()
        const user = json.data?.user ?? null
        set({ user })
        if (user) {
          get().connectRealtime(user.id)
        }
      } else {
        set({ user: null })
      }
    } catch {
      set({ user: null })
    } finally {
      set({ loading: false })
    }
  },

  logout: async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // ignore
    }
    get().disconnectRealtime()
    set({ user: null, currentView: 'dashboard' })
  },
}))
