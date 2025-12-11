'use client'

import { Button } from './button'
import { AlertCircle, X, Mail } from 'lucide-react'

interface NotificationDialogProps {
  isOpen: boolean
  onClose: () => void
  title: string
  message: string
  contactEmail?: string
}

export function NotificationDialog({
  isOpen,
  onClose,
  title,
  message,
  contactEmail = 'admin@shopmart.com'
}: NotificationDialogProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Dialog */}
      <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full mx-4 z-50">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-start gap-4 mb-4">
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
              <AlertCircle className="h-5 w-5 text-red-600" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900">
                {title}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Message */}
          <div className="mb-6">
            <p className="text-gray-600 mb-4">
              {message}
            </p>
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <Mail className="h-4 w-4 text-gray-500" />
                <span>For assistance, please contact:</span>
              </div>
              <a 
                href={`mailto:${contactEmail}`}
                className="text-blue-600 hover:text-blue-700 font-medium text-sm mt-1 block"
              >
                {contactEmail}
              </a>
            </div>
          </div>

          {/* Action */}
          <div className="flex justify-end">
            <Button
              onClick={onClose}
              className="cursor-pointer"
            >
              I Understand
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

