'use client'

import { useAuth } from '@/contexts/AuthContext'
import { NotificationDialog } from '@/components/ui/notification-dialog'

export function LogoutNotification() {
  const { logoutReason, clearLogoutReason } = useAuth()

  if (!logoutReason) return null

  const getTitle = () => {
    if (logoutReason.type === 'blocked') {
      return 'Account Blocked'
    }
    return 'Account Deleted'
  }

  const getMessage = () => {
    if (logoutReason.type === 'blocked') {
      return 'Your account has been blocked by the administrator. You are no longer able to access your account or make purchases.'
    }
    return 'Your account has been deleted. You are no longer able to access your account or make purchases.'
  }

  return (
    <NotificationDialog
      isOpen={!!logoutReason}
      onClose={clearLogoutReason}
      title={getTitle()}
      message={getMessage()}
      contactEmail="admin@shopmart.com"
    />
  )
}

