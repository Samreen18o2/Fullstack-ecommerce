'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/contexts/AuthContext'
import { Return, ReturnsResponse, apiClient } from '@/lib/api'
import {
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  DollarSign,
  Package
} from 'lucide-react'

const STATUS_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Refunded', value: 'refunded' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Cancelled', value: 'cancelled' }
]

const STATUS_BADGE_STYLES: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-blue-100 text-blue-800',
  refunded: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-rose-100 text-rose-800',
  cancelled: 'bg-gray-100 text-gray-800'
}

export default function ReturnsPage() {
  const router = useRouter()
  const { token } = useAuth()

  const [returns, setReturns] = useState<Return[]>([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const limit = 10
  const [totalPages, setTotalPages] = useState(1)
  const [totalReturns, setTotalReturns] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const [processingReturn, setProcessingReturn] = useState<string | null>(null)
  const [approveModal, setApproveModal] = useState<{ returnId: string; open: boolean }>({ returnId: '', open: false })
  const [adminNotes, setAdminNotes] = useState('')
  const [rejectModal, setRejectModal] = useState<{ returnId: string; open: boolean }>({ returnId: '', open: false })
  const [rejectionReason, setRejectionReason] = useState('')

  useEffect(() => {
    if (!token) return
    fetchReturns()
  }, [token, page, statusFilter, searchQuery, refreshKey])

  const fetchReturns = async () => {
    if (!token) return

    setLoading(true)
    setError(null)

    try {
      const response: ReturnsResponse = await apiClient.getReturns({
        page,
        limit,
        status: statusFilter === 'all' ? undefined : statusFilter,
      }, token)

      setReturns(response.returns)
      setTotalPages(response.pagination.pages || 1)
      setTotalReturns(response.pagination.total || 0)
    } catch (err: any) {
      setError(err.message || 'Failed to load returns')
      setReturns([])
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async () => {
    setProcessingReturn(approveModal.returnId)
    try {
      await apiClient.approveReturn(approveModal.returnId, adminNotes.trim() || undefined, token)
      setApproveModal({ returnId: '', open: false })
      setAdminNotes('')
      setRefreshKey(prev => prev + 1)
    } catch (err: any) {
      alert(err.message || 'Failed to approve return')
    } finally {
      setProcessingReturn(null)
    }
  }

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      return
    }

    setProcessingReturn(rejectModal.returnId)
    try {
      await apiClient.rejectReturn(rejectModal.returnId, rejectionReason, token)
      setRejectModal({ returnId: '', open: false })
      setRejectionReason('')
      setRefreshKey(prev => prev + 1)
    } catch (err: any) {
      alert(err.message || 'Failed to reject return')
    } finally {
      setProcessingReturn(null)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const filteredReturns = returns.filter(returnRequest => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      returnRequest.returnNumber.toLowerCase().includes(query) ||
      returnRequest.orderNumber.toLowerCase().includes(query) ||
      returnRequest.items.some(item => item.productName.toLowerCase().includes(query))
    )
  })

  const pendingCount = returns.filter(r => r.status === 'pending').length
  const totalRefundAmount = returns
    .filter(r => r.status === 'refunded' || r.status === 'approved')
    .reduce((sum, r) => sum + r.refundAmount, 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Returns & Refunds</h1>
          <p className="text-gray-600 mt-1">Manage return requests and process refunds</p>
        </div>
        <Button
          onClick={() => setRefreshKey(prev => prev + 1)}
          variant="outline"
          className="gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Returns</CardTitle>
            <Package className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalReturns}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
            <RefreshCw className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{pendingCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Refunded</CardTitle>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              ${totalRefundAmount.toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by return number, order number, or product..."
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value)
                    const timeoutId = setTimeout(() => setSearchQuery(e.target.value), 300)
                    return () => clearTimeout(timeoutId)
                  }}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              {STATUS_FILTERS.map((filter) => (
                <Button
                  key={filter.value}
                  variant={statusFilter === filter.value ? 'default' : 'outline'}
                  onClick={() => {
                    setStatusFilter(filter.value)
                    setPage(1)
                  }}
                  className="rounded-full"
                >
                  {filter.label}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <p className="text-red-800">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Returns List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
        </div>
      ) : filteredReturns.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center py-12">
            <p className="text-gray-500">No returns found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredReturns.map((returnRequest) => (
            <Card key={returnRequest._id}>
              <CardContent className="pt-6">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          Return #{returnRequest.returnNumber}
                        </h3>
                        <p className="text-sm text-gray-600">
                          Order #{returnRequest.orderNumber} • Requested {formatDate(returnRequest.requestedAt)}
                        </p>
                        {returnRequest.refundedAt && (
                          <p className="text-sm text-emerald-600 mt-1">
                            Refunded on {formatDate(returnRequest.refundedAt)}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_BADGE_STYLES[returnRequest.status] || STATUS_BADGE_STYLES.pending}`}>
                          {returnRequest.status.charAt(0).toUpperCase() + returnRequest.status.slice(1)}
                        </span>
                        <span className="text-lg font-semibold text-gray-900">
                          ${returnRequest.refundAmount.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <p className="text-sm font-medium text-gray-700">Return Reason:</p>
                        <p className="text-sm text-gray-600 capitalize">{returnRequest.reason.replace('_', ' ')}</p>
                        {returnRequest.reasonDetails && (
                          <p className="text-sm text-gray-600 mt-1">{returnRequest.reasonDetails}</p>
                        )}
                      </div>

                      <div>
                        <p className="text-sm font-medium text-gray-700 mb-2">Items:</p>
                        <div className="space-y-1">
                          {returnRequest.items.map((item, index) => (
                            <div key={index} className="text-sm text-gray-600">
                              • {item.productName}
                              {item.selectedSize && ` (Size: ${item.selectedSize})`}
                              {' '}× {item.quantity} - ${(item.price * item.quantity).toFixed(2)}
                              {' '}({item.reason.replace('_', ' ')})
                            </div>
                          ))}
                        </div>
                      </div>

                      {returnRequest.adminNotes && (
                        <div>
                          <p className="text-sm font-medium text-gray-700">Admin Notes:</p>
                          <p className="text-sm text-gray-600">{returnRequest.adminNotes}</p>
                        </div>
                      )}

                      {returnRequest.rejectionReason && (
                        <div>
                          <p className="text-sm font-medium text-red-700">Rejection Reason:</p>
                          <p className="text-sm text-red-600">{returnRequest.rejectionReason}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {returnRequest.status === 'pending' && (
                    <div className="flex flex-col gap-2 lg:min-w-[200px]">
                      <Button
                        onClick={() => setApproveModal({ returnId: returnRequest._id, open: true })}
                        disabled={processingReturn === returnRequest._id}
                        className="w-full gap-2 bg-emerald-600 hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {processingReturn === returnRequest._id ? 'Processing...' : 'Approve & Refund'}
                      </Button>
                      <Button
                        onClick={() => setRejectModal({ returnId: returnRequest._id, open: true })}
                        disabled={processingReturn === returnRequest._id}
                        variant="outline"
                        className="w-full gap-2 border-red-300 text-red-600 hover:bg-red-50"
                      >
                        <XCircle className="h-4 w-4" />
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            onClick={() => setPage(prev => Math.max(1, prev - 1))}
            disabled={page === 1}
          >
            Previous
          </Button>
          <span className="text-sm text-gray-600">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
            disabled={page === totalPages}
          >
            Next
          </Button>
        </div>
      )}

      {/* Approve Modal */}
      {approveModal.open && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md bg-white">
            <CardHeader className="bg-white">
              <CardTitle className="text-gray-900">Approve Return Request</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 bg-white">
              <div className="text-sm text-gray-600 mb-4">
                <p className="font-medium mb-2">This will:</p>
                <ul className="list-disc list-inside space-y-1 text-gray-600">
                  <li>Approve the return request</li>
                  <li>Process the refund via Stripe</li>
                  <li>Restore product stock</li>
                </ul>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Admin Notes (Optional)
                </label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-gray-900"
                  placeholder="Add any notes about this approval..."
                />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    setApproveModal({ returnId: '', open: false })
                    setAdminNotes('')
                  }}
                  variant="outline"
                  className="flex-1 bg-white"
                  disabled={!!processingReturn}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleApprove}
                  disabled={!!processingReturn}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {processingReturn === approveModal.returnId ? 'Processing...' : 'Approve & Refund'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Reject Modal */}
      {rejectModal.open && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md bg-white">
            <CardHeader className="bg-white">
              <CardTitle className="text-gray-900">Reject Return Request</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 bg-white">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rejection Reason <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 bg-white text-gray-900"
                  placeholder="Please provide a reason for rejecting this return request..."
                />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    setRejectModal({ returnId: '', open: false })
                    setRejectionReason('')
                  }}
                  variant="outline"
                  className="flex-1 bg-white"
                  disabled={!!processingReturn}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleReject}
                  disabled={!rejectionReason.trim() || !!processingReturn}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                >
                  {processingReturn === rejectModal.returnId ? 'Rejecting...' : 'Reject Return'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

