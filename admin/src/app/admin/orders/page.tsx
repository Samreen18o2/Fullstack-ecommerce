'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { useAuth } from '@/contexts/AuthContext'
import { AdminOrder, OrderSummary, apiClient } from '@/lib/api'
import {
  CheckCircle2,
  CreditCard,
  Package,
  RefreshCw,
  Search,
  Truck,
  XCircle
} from 'lucide-react'

const STATUS_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Processing', value: 'processing' },
  { label: 'Shipped', value: 'shipped' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Cancelled', value: 'cancelled' }
]

const STATUS_BADGE_STYLES: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  processing: 'bg-blue-100 text-blue-800',
  shipped: 'bg-indigo-100 text-indigo-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-rose-100 text-rose-800'
}

const PAYMENT_BADGE_STYLES: Record<string, string> = {
  succeeded: 'bg-emerald-100 text-emerald-800',
  pending: 'bg-amber-100 text-amber-800',
  failed: 'bg-rose-100 text-rose-800',
  refunded: 'bg-purple-100 text-purple-800'
}

const PAYMENT_LABELS: Record<string, string> = {
  online: 'Online payment',
  cod: 'Cash on delivery'
}

const PAYMENT_FILTERS = [
  { label: 'All payment methods', value: 'all' },
  { label: 'Online payments', value: 'online' },
  { label: 'Cash on delivery', value: 'cod' }
]

export default function OrdersPage() {
  const router = useRouter()
  const { token } = useAuth()

  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [summary, setSummary] = useState<OrderSummary | null>(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [paymentFilter, setPaymentFilter] = useState('all')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const limit = 10
  const [totalPages, setTotalPages] = useState(1)
  const [totalOrders, setTotalOrders] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (!token) return
    fetchOrders()
  }, [token, page, statusFilter, paymentFilter, searchQuery, refreshKey])

  const fetchOrders = async () => {
    if (!token) return

    setLoading(true)
    setError(null)

    try {
      const response = await apiClient.getOrders({
        page,
        limit,
        status: statusFilter === 'all' ? undefined : statusFilter,
        paymentMethod: paymentFilter === 'all' ? undefined : paymentFilter,
        search: searchQuery || undefined
      }, token)

      setOrders(response.orders)
      setSummary(response.summary)
      setTotalPages(response.pagination.pages || 1)
      setTotalOrders(response.pagination.total || 0)
    } catch (err: any) {
      setError(err.message || 'Failed to load orders')
      setOrders([])
    } finally {
      setLoading(false)
    }
  }

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setPage(1)
    setSearchQuery(searchInput.trim())
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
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

  const paginatedRange = useMemo(() => {
    if (!orders.length) {
      return { start: 0, end: 0 }
    }
    const start = (page - 1) * limit + 1
    const end = start + orders.length - 1
    return { start, end }
  }, [orders.length, page])

  const statusCards = useMemo(() => ([
    {
      title: 'Pending',
      value: summary?.statusCounts.pending ?? 0,
      description: `Processing: ${summary?.statusCounts.processing ?? 0}`,
      icon: Package,
      accent: 'bg-amber-50 text-amber-600'
    },
    {
      title: 'Shipped',
      value: summary?.statusCounts.shipped ?? 0,
      description: 'In transit to customers',
      icon: Truck,
      accent: 'bg-indigo-50 text-indigo-600'
    },
    {
      title: 'Delivered',
      value: summary?.statusCounts.delivered ?? 0,
      description: 'Completed orders',
      icon: CheckCircle2,
      accent: 'bg-emerald-50 text-emerald-600'
    },
    {
      title: 'Cancelled',
      value: summary?.statusCounts.cancelled ?? 0,
      description: 'Refunded or voided',
      icon: XCircle,
      accent: 'bg-rose-50 text-rose-600'
    }
  ]), [summary])

const paymentBreakdown = summary?.paymentMethods ?? {
  online: 0,
  cod: 0
}

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Orders & Payments</h1>
          <p className="text-gray-600">Monitor every order stage and payment channel</p>
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            className="cursor-pointer"
            onClick={() => setRefreshKey(key => key + 1)}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {statusCards.map(card => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
              <div className={`rounded-full p-2 ${card.accent}`}>
                <card.icon className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              <p className="text-xs text-muted-foreground">{card.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Total Revenue</CardTitle>
            <p className="text-sm text-muted-foreground">All-time collected payments</p>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-3xl font-semibold text-gray-900">
                {formatCurrency(summary?.totalRevenue ?? 0)}
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <CreditCard className="h-4 w-4" />
                {totalOrders} orders
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment Tracking</CardTitle>
            <p className="text-sm text-muted-foreground">Channel split</p>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.entries(paymentBreakdown).map(([method, count]) => (
              <div key={method} className="flex items-center justify-between">
                <div className="text-sm font-medium text-gray-700">
                  {PAYMENT_LABELS[method] ?? method}
                </div>
                <span className="text-sm font-semibold text-gray-900">{count}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map(filter => (
            <Button
              key={filter.value}
              variant={statusFilter === filter.value ? 'default' : 'outline'}
              size="sm"
              className="cursor-pointer"
              onClick={() => {
                setPage(1)
                setStatusFilter(filter.value)
              }}
            >
              {filter.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <form className="flex flex-1 min-w-[240px] gap-2" onSubmit={handleSearchSubmit}>
          <Input
            placeholder="Search by order number or customer"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
          <Button type="submit" variant="secondary" className="cursor-pointer">
            <Search className="h-4 w-4 mr-2" />
            Search
          </Button>
        </form>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-700">Payment</span>
          <Select
            value={paymentFilter}
            onChange={(event) => {
              setPage(1)
              setPaymentFilter(event.target.value)
            }}
            className="w-48"
          >
            {PAYMENT_FILTERS.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Orders</CardTitle>
          <p className="text-sm text-muted-foreground">
            {loading ? 'Loading orders…' : `${totalOrders} total orders`}
          </p>
        </CardHeader>
        <CardContent className="p-0">
          {error && (
            <div className="px-6 py-4 text-sm text-rose-600 border-b border-rose-100">
              {error}
            </div>
          )}
          {loading ? (
            <div className="p-6 text-sm text-gray-500">Loading latest orders…</div>
          ) : orders.length === 0 ? (
            <div className="p-6 text-center text-sm text-gray-500">
              No orders found for the current filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Order</th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Customer</th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Placed</th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Payment</th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Total</th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Status</th>
                    <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {orders.map(order => (
                    <tr key={order._id}>
                      <td className="px-6 py-4">
                        <div className="text-sm font-semibold text-gray-900">#{order.orderNumber}</div>
                        <div className="text-xs text-gray-500">{order.items.length} items</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {order.user
                          ? `${order.user.firstName} ${order.user.lastName}`
                          : `${order.shippingAddress.firstName} ${order.shippingAddress.lastName}`}
                        <div className="text-xs text-gray-500">{order.user?.email ?? order.shippingAddress.email}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {formatDate(order.createdAt)}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <div className="text-gray-900 font-medium">
                          {PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}
                        </div>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${PAYMENT_BADGE_STYLES[order.paymentStatus] ?? 'bg-gray-100 text-gray-800'}`}
                        >
                          {order.paymentStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                        {formatCurrency(order.total)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_BADGE_STYLES[order.orderStatus] ?? 'bg-gray-100 text-gray-800'}`}
                        >
                          {order.orderStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right text-sm">
                        <Button
                          variant="outline"
                          size="sm"
                          className="cursor-pointer"
                          onClick={() => router.push(`/admin/orders/${order._id}`)}
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600">
        <div>
          {orders.length > 0
            ? `Showing ${paginatedRange.start}-${paginatedRange.end} of ${totalOrders} orders`
            : 'No results to display'}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="cursor-pointer"
            disabled={page === 1}
            onClick={() => setPage(prev => Math.max(prev - 1, 1))}
          >
            Previous
          </Button>
          <span>
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="cursor-pointer"
            disabled={page >= totalPages}
            onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}

