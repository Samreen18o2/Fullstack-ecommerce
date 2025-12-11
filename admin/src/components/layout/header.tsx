'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Bell, User, LogOut, X, Mail, Shield } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { io, Socket } from 'socket.io-client'
import {
  ADMIN_MESSAGES_STORAGE_KEY,
  ADMIN_MESSAGES_VIEWED_EVENT,
  getAdminMessagesLastViewed,
  markAdminMessagesViewed
} from '@/utils/messageReadTracker'

interface NotificationItem {
  id: string
  conversationId: string
  subject: string
  preview: string
  customerName: string
  createdAt: string
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  API_BASE_URL.replace(/\/api$/, '')

export function Header() {
  const { user, token, logout } = useAuth()
  const router = useRouter()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [hasUnread, setHasUnread] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [userModalOpen, setUserModalOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement | null>(null)

  const computeHasUnread = useCallback((items: NotificationItem[]) => {
    const lastViewed = getAdminMessagesLastViewed()
    return items.some(item => new Date(item.createdAt).getTime() > lastViewed)
  }, [])

  const fetchPendingNotifications = useCallback(async () => {
    if (!token) return

    try {
      const response = await fetch(`${API_BASE_URL}/contact/admin/messages`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache'
        },
        cache: 'no-store'
      })

      if (!response.ok) {
        // Don't throw for non-200 responses, just return empty array
        setNotifications([])
        setHasUnread(false)
        return
      }

      const data = await response.json()
      const pending = (data.conversations || [])
        .filter((conv: any) => conv.status !== 'replied')
        .map((conv: any) => ({
          id: conv.latestMessage?.id ?? conv.conversationId,
          conversationId: conv.conversationId,
          subject: conv.latestMessage?.subject ?? 'Support message',
          preview: conv.latestMessage?.message ?? '',
          customerName: `${conv.customerInfo?.firstName ?? ''} ${conv.customerInfo?.lastName ?? ''}`.trim(),
          createdAt: conv.latestMessage?.createdAt ?? new Date().toISOString()
        }))
        .slice(0, 5)

      setNotifications(pending)
      setHasUnread(computeHasUnread(pending))
    } catch (error: any) {
      // Silently handle errors - notifications are not critical
      // Set empty state to prevent UI issues
      setNotifications([])
      setHasUnread(false)
      
      // Only log in development mode
      if (process.env.NODE_ENV === 'development') {
        if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
          // Backend not running - this is expected in some scenarios
          // Don't spam console with errors
        } else {
          console.warn('Notification fetch error (non-critical):', error.message || error)
        }
      }
    }
  }, [token, computeHasUnread])

  useEffect(() => {
    fetchPendingNotifications()
  }, [fetchPendingNotifications])

  useEffect(() => {
    if (!token) return

    let socket: Socket | null = null

    try {
      socket = io(SOCKET_URL, {
        auth: { token },
        withCredentials: true,
        reconnection: false, // Disable auto-reconnection to prevent spam
        timeout: 5000,
        transports: ['websocket', 'polling'] // Try websocket first
      })

      const upsertNotification = (payload: { conversationId: string; message: any }) => {
        if (!payload?.message) return

        setNotifications(prev => {
          const filtered = prev.filter(item => item.conversationId !== payload.conversationId)

          if (payload.message.status === 'replied') {
            const nextList = filtered
            setHasUnread(computeHasUnread(nextList))
            return nextList
          }

          const next: NotificationItem[] = [
            {
              id: payload.message.id,
              conversationId: payload.conversationId,
              subject: payload.message.subject ?? 'Support message',
              preview: payload.message.message ?? '',
              customerName: `${payload.message.firstName ?? ''} ${payload.message.lastName ?? ''}`.trim(),
              createdAt: payload.message.createdAt ?? new Date().toISOString()
            },
            ...filtered
          ]

          const sliced = next.slice(0, 5)
          setHasUnread(computeHasUnread(sliced))
          return sliced
        })
      }

      const handleReply = (payload: { conversationId: string; message: any }) => {
        if (!payload?.message) return

        if (payload.message.status === 'replied') {
          setNotifications(prev => {
            const filtered = prev.filter(item => item.conversationId !== payload.conversationId)
            setHasUnread(computeHasUnread(filtered))
            return filtered
          })
        } else {
          upsertNotification(payload)
        }
      }

      socket.on('message:new', upsertNotification)
      socket.on('message:update', upsertNotification)
      socket.on('message:reply', handleReply)

      socket.on('connect_error', () => {
        socket?.disconnect()
      })
    } catch (error) {
      // Silently handle initialization errors
    }

    return () => {
      if (socket) {
        socket.off('message:new')
        socket.off('message:update')
        socket.off('message:reply')
        socket.disconnect()
      }
    }
  }, [token, computeHasUnread])

  useEffect(() => {
    if (!dropdownOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [dropdownOpen])

  useEffect(() => {
    if (typeof window === 'undefined') return

    const handleViewed = () => {
      setHasUnread(false)
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === ADMIN_MESSAGES_STORAGE_KEY) {
        setHasUnread(computeHasUnread(notifications))
      }
    }

    window.addEventListener(ADMIN_MESSAGES_VIEWED_EVENT, handleViewed)
    window.addEventListener('storage', handleStorage)

    return () => {
      window.removeEventListener(ADMIN_MESSAGES_VIEWED_EVENT, handleViewed)
      window.removeEventListener('storage', handleStorage)
    }
  }, [notifications, computeHasUnread])

  useEffect(() => {
    if (!userModalOpen) return

    // Lock body scroll when modal is open
    const originalStyle = window.getComputedStyle(document.body).overflow
    document.body.style.overflow = 'hidden'

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleCloseUserModal()
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => {
      document.body.style.overflow = originalStyle
      document.removeEventListener('keydown', handleEscape)
    }
  }, [userModalOpen])

  const handleBellClick = () => {
    setDropdownOpen(prev => !prev)
    if (!dropdownOpen) {
      setHasUnread(false)
    }
  }

  const handleNotificationClick = () => {
    setDropdownOpen(false)
    markAdminMessagesViewed()
    router.push('/admin/messages')
  }

  const handleUserIconClick = () => {
    setUserModalOpen(true)
  }

  const handleCloseUserModal = () => {
    setUserModalOpen(false)
  }

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="flex h-16 items-center justify-between px-6">
        <div className="flex-1">
          <h1 className="text-xl font-semibold text-gray-900">Admin Dashboard</h1>
        </div>
        
        <div className="flex items-center gap-x-4 lg:gap-x-6">
          <div className="relative" ref={dropdownRef}>
            <Button 
              variant="ghost" 
              size="icon" 
              className="cursor-pointer relative"
              onClick={handleBellClick}
              aria-label="Notifications"
            >
              <Bell className="h-6 w-6" />
              {hasUnread && (
                <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-red-500" />
              )}
            </Button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-lg border border-gray-200 bg-white shadow-lg z-50">
                <div className="px-4 py-3 border-b border-gray-100">
                  <p className="text-sm font-semibold text-gray-900">Recent messages</p>
                  <p className="text-xs text-gray-500">Click to open conversation</p>
                </div>

                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-6 text-center text-sm text-gray-500">
                      No new customer messages
                    </div>
                  ) : (
                    <ul className="divide-y divide-gray-100">
                      {notifications.map((notification) => (
                        <li key={notification.id}>
                          <button
                            onClick={handleNotificationClick}
                            className="w-full text-left px-4 py-3 hover:bg-gray-50 focus:outline-none"
                          >
                            <p className="text-sm font-medium text-gray-900 line-clamp-1">
                              {notification.subject}
                            </p>
                            <p className="text-xs text-gray-500">
                              {notification.customerName || 'Customer'} • {new Date(notification.createdAt).toLocaleString()}
                            </p>
                            <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                              {notification.preview || 'View conversation'}
                            </p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="border-t border-gray-100">
                  <button
                    className="w-full px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50"
                    onClick={handleNotificationClick}
                  >
                    View all messages
                  </button>
                </div>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <div className="text-sm text-gray-700">
              Welcome, {user?.firstName}
            </div>
            <Button 
              variant="ghost" 
              size="icon" 
              className="cursor-pointer"
              onClick={handleUserIconClick}
              title="View account details"
            >
              <User className="h-6 w-6" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className="cursor-pointer text-red-600 hover:text-red-700"
              onClick={() => logout()}
              title="Logout"
            >
              <LogOut className="h-6 w-6" />
            </Button>
          </div>
        </div>
      </div>

      {/* User Detail Modal */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={handleCloseUserModal}
          />
          
          {/* Modal */}
          <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full mx-4 z-50">
            <div className="p-6">
              {/* Header */}
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                    <User className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      Account Details
                    </h3>
                    <p className="text-sm text-gray-500">Your profile information</p>
                  </div>
                </div>
                <button
                  onClick={handleCloseUserModal}
                  className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* User Info */}
              {user && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                      <User className="h-5 w-5 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-500">Full Name</p>
                      <p className="text-base font-semibold text-gray-900 truncate">
                        {user.firstName} {user.lastName}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                    <Mail className="h-5 w-5 text-gray-400 mt-2.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-500">Email</p>
                      <p className="text-base text-gray-900 truncate">{user.email}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                    <Shield className="h-5 w-5 text-gray-400 mt-2.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-500">Role</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-base font-semibold text-gray-900 capitalize">
                          {user.role}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          user.isActive 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="mt-6 flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1 cursor-pointer"
                  onClick={() => {
                    handleCloseUserModal()
                    router.push(`/admin/users/${user?.id}`)
                  }}
                >
                  View Full Profile
                </Button>
                <Button
                  variant="outline"
                  className="cursor-pointer text-red-600 hover:text-red-700 hover:bg-red-50"
                  onClick={() => {
                    handleCloseUserModal()
                    logout()
                  }}
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
