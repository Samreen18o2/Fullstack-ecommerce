'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Users, 
  Search,
  Eye,
  Ban,
  Trash2,
  UserCheck,
  UserX
} from 'lucide-react'
import { User, apiClient, UsersResponse } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 10

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [pagination, setPagination] = useState({
    page: DEFAULT_PAGE,
    limit: DEFAULT_LIMIT,
    total: 0,
    pages: 0,
  })
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean
    type: 'block' | 'delete' | null
    userId: string | null
    userName: string | null
    currentStatus?: boolean
  }>({
    isOpen: false,
    type: null,
    userId: null,
    userName: null,
  })
  const [isProcessing, setIsProcessing] = useState(false)

  const router = useRouter()
  const searchParams = useSearchParams()
  const { token } = useAuth()

  useEffect(() => {
    const role = searchParams.get('role')
    const search = searchParams.get('search')
    const status = searchParams.get('status')
    const pageParam = parseInt(searchParams.get('page') || `${DEFAULT_PAGE}`, 10)
    const limitParam = parseInt(searchParams.get('limit') || `${DEFAULT_LIMIT}`, 10)
    const nextPage = Number.isNaN(pageParam) ? DEFAULT_PAGE : Math.max(pageParam, 1)
    const nextLimit = Number.isNaN(limitParam) ? DEFAULT_LIMIT : Math.max(limitParam, 1)
    
    setRoleFilter(role || '')
    setSearchQuery(search || '')
    setStatusFilter(status || '')

    fetchUsers({
      role: role || undefined,
      search: search || undefined,
      isActive: status === 'active' ? true : status === 'blocked' ? false : undefined,
      page: nextPage,
      limit: nextLimit
    })
  }, [searchParams, token])

  const fetchUsers = async (params: {
    role?: string
    search?: string
    isActive?: boolean
    page: number
    limit: number
  }) => {
    if (!token) return
    
    setLoading(true)
    try {
      const data = await apiClient.getUsers({
        page: params.page,
        limit: params.limit,
        role: params.role,
        search: params.search,
        isActive: params.isActive,
      }, token)
      
      setUsers(data.users)
      setPagination(data.pagination)
    } catch (error: any) {
      // Only log in development mode
      if (process.env.NODE_ENV === 'development') {
        console.error('Error fetching users:', error.message || error)
      }
      // Set empty state on error
      setUsers([])
      setPagination({
        page: DEFAULT_PAGE,
        limit: DEFAULT_LIMIT,
        total: 0,
        pages: 0
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = () => {
    const params = new URLSearchParams(searchParams.toString())
    if (searchQuery) {
      params.set('search', searchQuery)
    } else {
      params.delete('search')
    }
    params.delete('page')
    router.push(`/admin/users?${params.toString()}`)
  }

  const handleRoleFilter = (role: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (role) {
      params.set('role', role)
    } else {
      params.delete('role')
    }
    params.delete('page')
    router.push(`/admin/users?${params.toString()}`)
  }

  const handleStatusFilter = (status: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (status) {
      params.set('status', status)
    } else {
      params.delete('status')
    }
    params.delete('page')
    router.push(`/admin/users?${params.toString()}`)
  }

  const openBlockDialog = (userId: string, currentStatus: boolean, userName: string) => {
    setConfirmDialog({
      isOpen: true,
      type: 'block',
      userId,
      userName,
      currentStatus
    })
  }

  const openDeleteDialog = (userId: string, userName: string) => {
    setConfirmDialog({
      isOpen: true,
      type: 'delete',
      userId,
      userName
    })
  }

  const closeDialog = () => {
    if (!isProcessing) {
      setConfirmDialog({
        isOpen: false,
        type: null,
        userId: null,
        userName: null
      })
    }
  }

  const handleToggleStatus = async () => {
    if (!token || !confirmDialog.userId || confirmDialog.currentStatus === undefined) return

    setIsProcessing(true)
    try {
      await apiClient.toggleUserStatus(confirmDialog.userId, !confirmDialog.currentStatus, token)
      closeDialog()
      fetchUsers({
        role: roleFilter || undefined,
        search: searchQuery || undefined,
        isActive: statusFilter === 'active' ? true : statusFilter === 'blocked' ? false : undefined,
        page: pagination.page,
        limit: pagination.limit
      })
    } catch (error) {
      console.error('Error toggling user status:', error)
      alert('Failed to update user status')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleDelete = async () => {
    if (!token || !confirmDialog.userId) return

    setIsProcessing(true)
    try {
      await apiClient.deleteUser(confirmDialog.userId, token)
      closeDialog()
      fetchUsers({
        role: roleFilter || undefined,
        search: searchQuery || undefined,
        isActive: statusFilter === 'active' ? true : statusFilter === 'blocked' ? false : undefined,
        page: pagination.page,
        limit: pagination.limit
      })
    } catch (error: any) {
      console.error('Error deleting user:', error)
      alert(error.message || 'Failed to delete user')
    } finally {
      setIsProcessing(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-600">Manage customers and their accounts</p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters & Search</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Search Bar */}
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Input
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="h-12 text-base pr-10"
                />
                <button
                  onClick={handleSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                  aria-label="Search"
                >
                  <Search className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            {/* Role and Status Filters */}
            <div className="flex gap-3">
              <div className="w-64">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Role
                </label>
                <Select
                  value={roleFilter}
                  onChange={(e) => {
                    setRoleFilter(e.target.value)
                    handleRoleFilter(e.target.value)
                  }}
                  className="h-11"
                >
                  <option value="">All Roles</option>
                  <option value="customer">Customers</option>
                  <option value="admin">Admins</option>
                </Select>
              </div>
              <div className="w-64">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status
                </label>
                <Select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value)
                    handleStatusFilter(e.target.value)
                  }}
                  className="h-11"
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="blocked">Blocked</option>
                </Select>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      {loading ? (
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          <p className="mt-2 text-gray-600">Loading users...</p>
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Role
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Joined
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {users.map((user) => (
                    <tr key={user._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                            <span className="text-sm font-medium text-gray-700">
                              {user.firstName[0]}{user.lastName[0]}
                            </span>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {user.firstName} {user.lastName}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{user.email}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          user.role === 'admin' 
                            ? 'bg-purple-100 text-purple-800' 
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          user.isActive 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {user.isActive ? 'Active' : 'Blocked'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => router.push(`/admin/users/${user._id}`)}
                            className="cursor-pointer"
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openBlockDialog(user._id, user.isActive, `${user.firstName} ${user.lastName}`)}
                            className={user.isActive ? "text-yellow-600 hover:text-yellow-700 cursor-pointer" : "text-green-600 hover:text-green-700 cursor-pointer"}
                          >
                            {user.isActive ? (
                              <>
                                <Ban className="h-3 w-3 mr-1" />
                                Block
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3 w-3 mr-1" />
                                Unblock
                              </>
                            )}
                          </Button>
                          {user.role !== 'admin' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openDeleteDialog(user._id, `${user.firstName} ${user.lastName}`)}
                              className="text-red-600 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3 mr-1" />
                              Delete
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-gray-700">
            Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
            {pagination.total} results
          </p>
          <div className="flex gap-2 justify-center">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page === 1}
              onClick={() => {
                const params = new URLSearchParams(searchParams.toString())
                params.set('page', (pagination.page - 1).toString())
                router.push(`/admin/users?${params.toString()}`)
              }}
              className="cursor-pointer disabled:cursor-not-allowed"
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page === pagination.pages}
              onClick={() => {
                const params = new URLSearchParams(searchParams.toString())
                params.set('page', (pagination.page + 1).toString())
                router.push(`/admin/users?${params.toString()}`)
              }}
              className="cursor-pointer disabled:cursor-not-allowed"
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {users.length === 0 && !loading && (
        <div className="text-center py-12">
          <Users className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No users found</h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchQuery || roleFilter || statusFilter
              ? 'Try adjusting your search criteria.' 
              : 'No users in the system yet.'}
          </p>
        </div>
      )}

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={closeDialog}
        onConfirm={confirmDialog.type === 'block' ? handleToggleStatus : handleDelete}
        title={
          confirmDialog.type === 'block'
            ? confirmDialog.currentStatus
              ? 'Block User'
              : 'Unblock User'
            : 'Delete User'
        }
        message={
          confirmDialog.type === 'block'
            ? `Are you sure you want to ${confirmDialog.currentStatus ? 'block' : 'unblock'} ${confirmDialog.userName}?`
            : `Are you sure you want to delete user "${confirmDialog.userName}"? This action cannot be undone.`
        }
        confirmText={
          confirmDialog.type === 'block'
            ? confirmDialog.currentStatus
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

