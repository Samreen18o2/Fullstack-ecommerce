'use client'

import { useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

export function AuthChecker({ children }: { children: React.ReactNode }) {
  const { token, logout, checkAuthStatus } = useAuth()

  useEffect(() => {
    if (!token) return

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

