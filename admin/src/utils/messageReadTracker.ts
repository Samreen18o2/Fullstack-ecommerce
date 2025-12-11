'use client'

const STORAGE_KEY = 'adminMessages:lastViewedAt'
export const ADMIN_MESSAGES_VIEWED_EVENT = 'admin-messages-viewed'

export const getAdminMessagesLastViewed = (): number => {
  if (typeof window === 'undefined') return 0
  const rawValue = window.localStorage.getItem(STORAGE_KEY)
  const parsed = rawValue ? Number(rawValue) : 0
  return Number.isFinite(parsed) ? parsed : 0
}

export const markAdminMessagesViewed = (timestamp?: number) => {
  if (typeof window === 'undefined') return
  const value = String(timestamp ?? Date.now())
  window.localStorage.setItem(STORAGE_KEY, value)
  window.dispatchEvent(new Event(ADMIN_MESSAGES_VIEWED_EVENT))
}

export const ADMIN_MESSAGES_STORAGE_KEY = STORAGE_KEY

