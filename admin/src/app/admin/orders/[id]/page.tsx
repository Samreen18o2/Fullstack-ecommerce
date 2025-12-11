'use client'

import { useCallback, useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { useAuth } from '@/contexts/AuthContext'
import { AdminOrder, Order, apiClient } from '@/lib/api'
import {
  ArrowLeft,
  Calendar,
  DollarSign,
  MapPin,
  Package,
  RefreshCw,
  Truck
} from 'lucide-react'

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

const BACKEND_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000'

const resolveImageUrl = (url?: string) => {
  if (!url) return undefined
  if (url.startsWith('http')) return url
  if (url.startsWith('/')) return `${BACKEND_BASE_URL}${url}`
  return `${BACKEND_BASE_URL}/${url}`
}

interface OrderDetailPageProps {
  params: Promise<{ id: string }>
}

export default function OrderDetailPage({ params }: OrderDetailPageProps) {
  const resolvedParams = use(params)
  const { token } = useAuth()
  const router = useRouter()

  const [order, setOrder] = useState<AdminOrder | null>(null)
  const [statusValue, setStatusValue] = useState<Order['orderStatus']>('pending')
  const [loading, setLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchOrder = useCallback(async () => {
    if (!token) return

    setLoading(true)
    setError(null)

    try {
      const response = await apiClient.getOrderDetails(resolvedParams.id, token)
      // Process order items to ensure image URLs are resolved
      const processedOrder = {
        ...response.order,
        items: response.order.items.map(item => ({
          ...item,
          imageUrl: resolveImageUrl(item.imageUrl)
        }))
      }
      setOrder(processedOrder)
      setStatusValue(processedOrder.orderStatus)
    } catch (err: any) {
      setError(err.message || 'Unable to load order')
      setOrder(null)
    } finally {
      setLoading(false)
    }
  }, [resolvedParams.id, token])

  useEffect(() => {
    fetchOrder()
  }, [fetchOrder])

  const handleStatusUpdate = async () => {
    if (!token || !order) return
    if (statusValue === order.orderStatus) return

    setIsUpdating(true)
    setError(null)

    try {
      const response = await apiClient.updateOrderStatus(order._id, statusValue, token)
      setOrder(response.order)
      setStatusValue(response.order.orderStatus)
    } catch (err: any) {
      setError(err.message || 'Failed to update status')
    } finally {
      setIsUpdating(false)
    }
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
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className="py-16 text-center text-gray-500">Loading order details…</div>
    )
  }

  if (!order) {
    return (
      <div className="py-16 text-center">
        <p className="text-gray-600 mb-4">{error ?? 'Order not found'}</p>
        <Button
          variant="outline"
          onClick={() => router.push('/admin/orders')}
          className="cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to orders
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            className="cursor-pointer"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Order #{order.orderNumber}</h1>
            <p className="text-gray-600">
              Placed on {formatDate(order.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Select
            value={statusValue}
            onChange={(event) => setStatusValue(event.target.value as Order['orderStatus'])}
            className="w-48"
          >
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </Select>
          <Button
            onClick={handleStatusUpdate}
            disabled={isUpdating || statusValue === order.orderStatus}
            className="cursor-pointer"
          >
            {isUpdating ? 'Updating…' : 'Update Status'}
          </Button>
          <Button
            variant="outline"
            className="cursor-pointer"
            onClick={fetchOrder}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-md bg-rose-50 p-3 text-sm text-rose-700 border border-rose-100">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${STATUS_BADGE_STYLES[order.orderStatus] ?? 'bg-gray-100 text-gray-800'}`}>
                {order.orderStatus}
              </span>
              <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${PAYMENT_BADGE_STYLES[order.paymentStatus] ?? 'bg-gray-100 text-gray-800'}`}>
                Payment: {order.paymentStatus}
              </span>
              <span className="text-sm text-gray-600">
                Last updated {formatDate(order.updatedAt)}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-lg border p-3">
                <div className="text-xs uppercase text-gray-500">Items</div>
                <div className="text-2xl font-semibold text-gray-900">{order.items.length}</div>
              </div>
              <div className="rounded-lg border p-3">
                <div className="text-xs uppercase text-gray-500">Total</div>
                <div className="text-2xl font-semibold text-gray-900">{formatCurrency(order.total)}</div>
              </div>
              <div className="rounded-lg border p-3">
                <div className="text-xs uppercase text-gray-500">Payment Method</div>
                <div className="text-sm font-medium text-gray-900">
                  {PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}
                </div>
              </div>
            </div>

            <div className="rounded-lg border p-4 bg-gray-50">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar className="h-4 w-4" />
                Payment reference: {order.paymentIntentId || 'N/A'}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Customer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {order.user
                  ? `${order.user.firstName} ${order.user.lastName}`
                  : `${order.shippingAddress.firstName} ${order.shippingAddress.lastName}`}
              </p>
              <p className="text-sm text-gray-600">
                {order.user?.email ?? order.shippingAddress.email}
              </p>
            </div>
            <div className="text-sm text-gray-600 flex items-start gap-2">
              <MapPin className="h-4 w-4 mt-0.5 text-gray-400" />
              <div>
                <p>{order.shippingAddress.address}</p>
                <p>{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipCode}</p>
                <p>{order.shippingAddress.country}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Items</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {order.items.map((item, index) => (
              <div key={`${item.productId}-${index}`} className="flex flex-wrap items-center justify-between gap-4 border-b pb-4 last:border-b-0 last:pb-0">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-lg border bg-gray-50 flex items-center justify-center overflow-hidden">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img 
                        src={resolveImageUrl(item.imageUrl)} 
                        alt={item.productName} 
                        className="h-14 w-14 object-cover rounded-lg"
                      />
                    ) : (
                      <Package className="h-6 w-6 text-gray-400" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{item.productName}</p>
                    <p className="text-xs text-gray-500">
                      Qty {item.quantity} • {item.selectedSize ? `Size ${item.selectedSize}` : 'Standard'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">{formatCurrency(item.price)} each</p>
                  <p className="text-sm font-semibold text-gray-900">{formatCurrency(item.price * item.quantity)}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-gray-700">
            <div className="flex items-center justify-between">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Shipping</span>
              <span>{formatCurrency(order.shipping)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Tax</span>
              <span>{formatCurrency(order.tax)}</span>
            </div>
            <div className="border-t pt-3 mt-3 flex items-center justify-between text-base font-semibold text-gray-900">
              <span>Total</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-gray-700">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-gray-400" />
            <span>Order created on {formatDate(order.createdAt)}</span>
          </div>
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-gray-400" />
            <span>Payment status: {order.paymentStatus}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gray-400" />
            <span>Last updated {formatDate(order.updatedAt)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

