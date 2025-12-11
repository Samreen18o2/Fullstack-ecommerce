'use client'

import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Ban, UserCheck, Trash2, Package, DollarSign, ShoppingBag, Calendar } from 'lucide-react'
import { UserDetailResponse, Order, apiClient } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

interface UserDetailPageProps {
  params: Promise<{ id: string }>
}

export default function UserDetailPage({ params }: UserDetailPageProps) {
  const [userData, setUserData] = useState<UserDetailResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean
    type: 'block' | 'delete' | null
  }>({
    isOpen: false,
    type: null,
  })
  const [isProcessing, setIsProcessing] = useState(false)
  const router = useRouter()
  const { token } = useAuth()
  const resolvedParams = use(params)

  useEffect(() => {
    fetchUserData()
  }, [resolvedParams.id, token])

  const fetchUserData = async () => {
    if (!token) return
    
    setLoading(true)
    try {
      const data = await apiClient.getUserById(resolvedParams.id, token)
      setUserData(data)
    } catch (error) {
      console.error('Error fetching user data:', error)
    } finally {
      setLoading(false)
    }
  }

  const openBlockDialog = () => {
    setConfirmDialog({
      isOpen: true,
      type: 'block'
    })
  }

  const openDeleteDialog = () => {
    setConfirmDialog({
      isOpen: true,
      type: 'delete'
    })
  }

  const closeDialog = () => {
    if (!isProcessing) {
      setConfirmDialog({
        isOpen: false,
        type: null
      })
    }
  }

  const handleToggleStatus = async () => {
    if (!token || !userData) return

    setIsProcessing(true)
    try {
      await apiClient.toggleUserStatus(resolvedParams.id, !userData.user.isActive, token)
      closeDialog()
      fetchUserData()
    } catch (error) {
      console.error('Error toggling user status:', error)
      alert('Failed to update user status')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleDelete = async () => {
    if (!token || !userData) return

    setIsProcessing(true)
    try {
      await apiClient.deleteUser(resolvedParams.id, token)
      closeDialog()
      router.push('/admin/users')
    } catch (error: any) {
      console.error('Error deleting user:', error)
      alert(error.message || 'Failed to delete user')
    } finally {
      setIsProcessing(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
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

  const getOrderStatusColor = (status: string) => {
    switch (status) {
      case 'delivered':
        return 'bg-green-100 text-green-800'
      case 'shipped':
        return 'bg-blue-100 text-blue-800'
      case 'processing':
        return 'bg-yellow-100 text-yellow-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'succeeded':
        return 'bg-green-100 text-green-800'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'failed':
        return 'bg-red-100 text-red-800'
      case 'refunded':
        return 'bg-purple-100 text-purple-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        <p className="mt-2 text-gray-600">Loading user data...</p>
      </div>
    )
  }

  if (!userData) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">User not found</p>
        <Button onClick={() => router.back()} className="mt-4 cursor-pointer">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Go Back
        </Button>
      </div>
    )
  }

  const { user, orders, statistics } = userData
  const showOrderHistory = user.role === 'customer'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.back()}
            className="cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {user.firstName} {user.lastName}
            </h1>
            <p className="text-gray-600">User details and activity</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={openBlockDialog}
            className={user.isActive ? "text-yellow-600 hover:text-yellow-700 cursor-pointer" : "text-green-600 hover:text-green-700 cursor-pointer"}
          >
            {user.isActive ? (
              <>
                <Ban className="h-4 w-4 mr-2" />
                Block User
              </>
            ) : (
              <>
                <UserCheck className="h-4 w-4 mr-2" />
                Unblock User
              </>
            )}
          </Button>
          {user.role !== 'admin' && (
            <Button
              variant="outline"
              onClick={openDeleteDialog}
              className="text-red-600 hover:text-red-700 cursor-pointer"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete User
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* User Information */}
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>User Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-center mb-4">
                <div className="h-20 w-20 rounded-full bg-gray-200 flex items-center justify-center">
                  <span className="text-2xl font-medium text-gray-700">
                    {user.firstName[0]}{user.lastName[0]}
                  </span>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Name</label>
                <p className="text-base font-semibold text-gray-900">
                  {user.firstName} {user.lastName}
                </p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Email</label>
                <p className="text-base text-gray-900">{user.email}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Role</label>
                <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                  user.role === 'admin' 
                    ? 'bg-purple-100 text-purple-800' 
                    : 'bg-blue-100 text-blue-800'
                }`}>
                  {user.role}
                </span>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Status</label>
                <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                  user.isActive 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {user.isActive ? 'Active' : 'Blocked'}
                </span>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Member Since</label>
                <p className="text-base text-gray-900">{formatDate(user.createdAt)}</p>
              </div>
            </CardContent>
          </Card>

          {/* Statistics */}
          {showOrderHistory && (
            <Card>
              <CardHeader>
                <CardTitle>Statistics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="h-5 w-5 text-gray-400" />
                    <span className="text-sm font-medium text-gray-500">Total Orders</span>
                  </div>
                  <span className="text-lg font-bold text-gray-900">{statistics.totalOrders}</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-gray-400" />
                    <span className="text-sm font-medium text-gray-500">Total Spent</span>
                  </div>
                  <span className="text-lg font-bold text-green-600">
                    {formatCurrency(statistics.totalSpent)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Package className="h-5 w-5 text-gray-400" />
                    <span className="text-sm font-medium text-gray-500">Avg Order Value</span>
                  </div>
                  <span className="text-lg font-bold text-gray-900">
                    {formatCurrency(statistics.averageOrderValue)}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Order History */}
        <div className="lg:col-span-2">
          {showOrderHistory ? (
            <Card>
              <CardHeader>
                <CardTitle>Order History</CardTitle>
              </CardHeader>
              <CardContent>
                {orders.length > 0 ? (
                  <div className="space-y-4">
                    {orders.map((order: Order) => (
                      <div
                        key={order._id}
                        className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-sm font-medium text-gray-900">
                                Order #{order.orderNumber}
                              </span>
                              <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getOrderStatusColor(order.orderStatus)}`}>
                                {order.orderStatus}
                              </span>
                              <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getPaymentStatusColor(order.paymentStatus)}`}>
                                {order.paymentStatus}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <Calendar className="h-3 w-3" />
                              {formatDate(order.createdAt)}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-bold text-gray-900">
                              {formatCurrency(order.total)}
                            </div>
                            <div className="text-xs text-gray-500">
                              {order.items.length} item{order.items.length > 1 ? 's' : ''}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {order.items.map((item, index) => (
                            <div key={index} className="flex items-center gap-3 text-sm">
                              {item.imageUrl && (
                                <img
                                  src={item.imageUrl}
                                  alt={item.productName}
                                  className="h-12 w-12 object-cover rounded"
                                />
                              )}
                              <div className="flex-1">
                                <p className="font-medium text-gray-900">{item.productName}</p>
                                <p className="text-gray-500">
                                  {item.quantity}x {formatCurrency(item.price)}
                                  {item.selectedSize && ` • Size: ${item.selectedSize}`}
                                </p>
                              </div>
                              <div className="text-gray-900 font-medium">
                                {formatCurrency(item.price * item.quantity)}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Subtotal:</span>
                            <span className="text-gray-900">{formatCurrency(order.subtotal)}</span>
                          </div>
                          {order.shipping > 0 && (
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-500">Shipping:</span>
                              <span className="text-gray-900">{formatCurrency(order.shipping)}</span>
                            </div>
                          )}
                          {order.tax > 0 && (
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-500">Tax:</span>
                              <span className="text-gray-900">{formatCurrency(order.tax)}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-sm font-semibold mt-1">
                            <span>Total:</span>
                            <span>{formatCurrency(order.total)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <ShoppingBag className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No orders yet</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      This user hasn't placed any orders.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Order History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <ShoppingBag className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">Not applicable</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Order history is only available for customer accounts.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={closeDialog}
        onConfirm={confirmDialog.type === 'block' ? handleToggleStatus : handleDelete}
        title={
          confirmDialog.type === 'block'
            ? userData?.user.isActive
              ? 'Block User'
              : 'Unblock User'
            : 'Delete User'
        }
        message={
          confirmDialog.type === 'block'
            ? `Are you sure you want to ${userData?.user.isActive ? 'block' : 'unblock'} ${userData?.user.firstName} ${userData?.user.lastName}?`
            : `Are you sure you want to delete user "${userData?.user.firstName} ${userData?.user.lastName}"? This action cannot be undone.`
        }
        confirmText={
          confirmDialog.type === 'block'
            ? userData?.user.isActive
              ? 'Block User'
              : 'Unblock User'
            : 'Delete User'
        }
        variant={confirmDialog.type === 'delete' ? 'destructive' : 'default'}
        isLoading={isProcessing}
      />
    </div>
  )
}

