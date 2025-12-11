'use client'

import { useEffect } from 'react'
import { AdminLayout } from '@/components/layout/admin-layout'
import { AuthProvider, useAuth } from '@/contexts/AuthContext'
import { apiClient } from '@/lib/api'
import { LogoutNotification } from '@/components/auth/LogoutNotification'

function AuthChecker({ children }: { children: React.ReactNode }) {
  const { token, logout, checkAuthStatus } = useAuth()

  useEffect(() => {
    if (!token) return

    // Set up unauthorized handler for API client
    apiClient.setUnauthorizedHandler(() => {
      logout({
        type: 'blocked',
        message: 'Your account access has been revoked'
      })
    })

    // Check auth status immediately (silently handle errors)
    checkAuthStatus().catch(() => {
      // Silently handle - backend might not be running
    })

    // Set up periodic auth check (every 30 seconds)
    const interval = setInterval(() => {
      checkAuthStatus().catch(() => {
        // Silently handle - backend might not be running
      })
    }, 30000) // Check every 30 seconds

    return () => {
      clearInterval(interval)
    }
  }, [token, logout, checkAuthStatus])

  return <>{children}</>
}

export default function Layout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthProvider>
      <LogoutNotification />
      <AuthChecker>
        <AdminLayout>{children}</AdminLayout>
      </AuthChecker>
    </AuthProvider>
  )
}
