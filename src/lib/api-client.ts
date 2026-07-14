'use client'

import type { SessionUser } from '@/stores/app-store'

// ============================================================
// Typed API client for frontend
// ============================================================

export interface Room {
  id: string
  roomName: string
  location: string
  capacity: number
  isActive: boolean
  imageUrl?: string | null
  description?: string | null
}

export interface Equipment {
  id: string
  equipmentName: string
  quantityAvailable: number
}

export interface BookingEquipment {
  id: string
  equipmentId: string
  quantity: number
  equipment: Equipment
}

export interface Booking {
  id: string
  userId: string
  roomId: string
  applicantName: string
  phoneNo: string
  email: string
  courseName: string
  startTime: string
  endTime: string
  participantCount: number | null
  status: string
  approvedBy: string | null
  remarks: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
  room?: Room
  equipment?: BookingEquipment[]
}

export interface NotificationItem {
  id: string
  recipientId: string
  bookingId: string | null
  type: string
  message: string
  isRead: boolean
  channel: string
  createdAt: string
  booking?: { id: string; courseName: string; room: { roomName: string } } | null
}

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  })
  const json = await res.json()
  if (!res.ok || !json.success) {
    throw new Error(json.error || json.message || 'Ralat tidak diketahui.')
  }
  return json.data as T
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    apiFetch<{ user: SessionUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (data: { fullName: string; email: string; password: string; phoneNo?: string; bahagian?: string }) =>
    apiFetch<{ user: SessionUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Rooms
  listRooms: () => apiFetch<{ rooms: Room[] }>('/api/rooms'),
  createRoom: (data: Partial<Room>) =>
    apiFetch<{ room: Room }>('/api/rooms', { method: 'POST', body: JSON.stringify(data) }),
  updateRoom: (id: string, data: Partial<Room>) =>
    apiFetch<{ room: Room }>(`/api/rooms/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRoom: (id: string) =>
    apiFetch<{ message: string }>(`/api/rooms/${id}`, { method: 'DELETE' }),

  // Equipment
  listEquipment: () => apiFetch<{ equipment: Equipment[] }>('/api/equipment'),
  createEquipment: (data: { equipmentName: string; quantityAvailable: number }) =>
    apiFetch<{ equipment: Equipment }>('/api/equipment', { method: 'POST', body: JSON.stringify(data) }),
  updateEquipment: (id: string, data: Partial<Equipment>) =>
    apiFetch<{ equipment: Equipment }>(`/api/equipment/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEquipment: (id: string) =>
    apiFetch<{ message: string }>(`/api/equipment/${id}`, { method: 'DELETE' }),

  // Bookings
  listBookings: (scope?: 'mine' | 'all', status?: string) => {
    const params = new URLSearchParams()
    if (scope) params.set('scope', scope)
    if (status) params.set('status', status)
    const qs = params.toString()
    return apiFetch<{ bookings: Booking[] }>(`/api/bookings${qs ? '?' + qs : ''}`)
  },
  getBooking: (id: string) => apiFetch<{ booking: Booking }>(`/api/bookings/${id}`),
  createBooking: (data: {
    roomId: string
    applicantName: string
    phoneNo: string
    email: string
    courseName: string
    startTime: string
    endTime: string
    participantCount: number | null
    notes?: string
    equipment?: { equipmentId: string; quantity: number }[]
  }) => apiFetch<{ booking: Booking }>('/api/bookings', { method: 'POST', body: JSON.stringify(data) }),
  updateBooking: (id: string, data: Record<string, unknown>) =>
    apiFetch<{ booking: Booking }>(`/api/bookings/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  cancelBooking: (id: string) =>
    apiFetch<{ booking: Booking }>(`/api/bookings/${id}/cancel`, { method: 'POST' }),
  updateBookingStatus: (id: string, status: string, remarks?: string) =>
    apiFetch<{ booking: Booking }>(`/api/bookings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, remarks }),
    }),

  // Availability
  checkAvailability: (data: { roomId: string; startTime: string; endTime: string; participantCount?: number | null; excludeBookingId?: string }) =>
    apiFetch<{
      hasConflict: boolean
      conflicts: Array<{ id: string; applicantName: string; courseName: string; startTime: string; endTime: string; status: string }>
      capacityExceeded: boolean
      roomCapacity: number
      requestedParticipants: number | null
      blackoutConflict: boolean
      blackoutReason?: string
      alternatives: Array<{ id: string; roomName: string; location: string; capacity: number }>
    }>('/api/check-availability', { method: 'POST', body: JSON.stringify(data) }),
  getDaySchedule: (roomId: string, date: string) =>
    apiFetch<{ bookings: Array<{ id: string; startTime: string; endTime: string; status: string; courseName: string; applicantName: string }>; blackouts: Array<{ id: string; startTime: string; endTime: string; reason: string }> }>(
      `/api/check-availability?roomId=${roomId}&date=${date}`
    ),

  // Notifications
  listNotifications: (onlyUnread = false) =>
    apiFetch<{ notifications: NotificationItem[]; unreadCount: number }>(`/api/notifications${onlyUnread ? '?unread=1' : ''}`),
  markNotificationRead: (id: string) =>
    apiFetch<{ notification: NotificationItem }>(`/api/notifications/${id}/read`, { method: 'PATCH' }),

  // Users (admin)
  listUsers: () => apiFetch<{ users: Array<Record<string, unknown>> }>('/api/users'),
  updateUser: (id: string, data: Record<string, unknown>) =>
    apiFetch<{ user: Record<string, unknown> }>(`/api/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  changeUserRole: (id: string, role: string) =>
    apiFetch<{ user: Record<string, unknown> }>(`/api/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),

  // Blackouts
  listBlackouts: (roomId?: string) =>
    apiFetch<{ blackouts: Array<Record<string, unknown>> }>(`/api/blackouts${roomId ? '?roomId=' + roomId : ''}`),
  createBlackout: (data: { roomId: string; startTime: string; endTime: string; reason: string }) =>
    apiFetch<{ blackout: Record<string, unknown> }>('/api/blackouts', { method: 'POST', body: JSON.stringify(data) }),

  // Reports
  getUtilizationReport: (from?: string, to?: string) => {
    const params = new URLSearchParams()
    if (from) params.set('from', from)
    if (to) params.set('to', to)
    const qs = params.toString()
    return apiFetch<{ summary: Record<string, unknown>; bookings: Array<Record<string, unknown>> }>(
      `/api/reports/utilization${qs ? '?' + qs : ''}`
    )
  },
  getAuditLogs: (action?: string) =>
    apiFetch<{ logs: Array<Record<string, unknown>> }>(`/api/reports/audit${action ? '?action=' + action : ''}`),
}
