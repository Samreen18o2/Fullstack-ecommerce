'use client'

import { useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ProductImage } from '@/components/ui/product-image'
import { Package, DollarSign, TrendingUp, AlertTriangle } from 'lucide-react'
import { apiClient, Product, AdminOrder, User } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import type { ApexOptions } from 'apexcharts'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

interface DashboardStats {
  totalProducts: number
  activeProducts: number
  inactiveProducts: number
  lowStockProducts: number
  outOfStockProducts: number
  totalInventoryValue: number
  averagePrice: number
  recentProducts: number
  monthlyProducts: number
  categoryStats: Record<string, { count: number; totalValue: number }>
}

interface RecentProduct {
  id: string
  name: string
  price: number
  category: string
  stock: number
  isActive: boolean
  createdAt: string
  image: string | null
}

interface SalesSummary {
  daily: number
  weekly: number
  monthly: number
}

interface RevenueTrend {
  categories: string[]
  data: number[]
}

interface TopProductStat {
  name: string
  quantity: number
  revenue: number
}

interface UserActivityStats {
  totalUsers: number
  activeUsers: number
  newThisWeek: number
  newThisMonth: number
  customerAccounts: number
}

export default function AdminDashboard() {
  const router = useRouter()
  const { token } = useAuth()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentProducts, setRecentProducts] = useState<RecentProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [salesSummary, setSalesSummary] = useState<SalesSummary | null>(null)
  const [revenueTrend, setRevenueTrend] = useState<RevenueTrend>({ categories: [], data: [] })
  const [topProducts, setTopProducts] = useState<TopProductStat[]>([])
  const [userStats, setUserStats] = useState<UserActivityStats | null>(null)
  const [analyticsError, setAnalyticsError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    fetchDashboardData()
  }, [token])

  const fetchDashboardData = async () => {
    try {
      setAnalyticsError(null)
      // Fetch all products to calculate stats
      const allProductsResponse = await apiClient.getProducts({ limit: 1000 })
      const products = allProductsResponse.products

      // Calculate statistics
      const totalProducts = products.length
      const activeProducts = products.filter(p => p.isActive).length
      const lowStockProducts = products.filter(p => p.stock < 10).length
      const outOfStockProducts = products.filter(p => p.stock === 0).length
      
      // Calculate total inventory value
      const totalInventoryValue = products.reduce((sum, product) => {
        return sum + (product.price * product.stock)
      }, 0)

      // Calculate average price
      const averagePrice = totalProducts > 0 ? products.reduce((sum, p) => sum + p.price, 0) / totalProducts : 0

      // Get category distribution
      const categoryStats = products.reduce((acc: Record<string, { count: number; totalValue: number }>, product) => {
        const category = product.category
        if (!acc[category]) {
          acc[category] = { count: 0, totalValue: 0 }
        }
        acc[category].count += 1
        acc[category].totalValue += product.price * product.stock
        return acc
      }, {})

      // Get recent products (last 7 days)
      const sevenDaysAgo = new Date()
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
      
      const recentProductsCount = products.filter(p => {
        const createdAt = new Date(p.createdAt)
        return createdAt >= sevenDaysAgo
      }).length

      // Get products created this month
      const startOfMonth = new Date()
      startOfMonth.setDate(1)
      startOfMonth.setHours(0, 0, 0, 0)
      
      const monthlyProducts = products.filter(p => {
        const createdAt = new Date(p.createdAt)
        return createdAt >= startOfMonth
      }).length

      const statsData: DashboardStats = {
        totalProducts,
        activeProducts,
        inactiveProducts: totalProducts - activeProducts,
        lowStockProducts,
        outOfStockProducts,
        totalInventoryValue,
        averagePrice,
        recentProducts: recentProductsCount,
        monthlyProducts,
        categoryStats,
      }

      setStats(statsData)

      // Recent products derived from existing list
      const recentProductsData = [...products]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5)
        .map(product => ({
        id: product._id,
        name: product.name,
        price: product.price,
        category: product.category,
        stock: product.stock,
        isActive: product.isActive,
        createdAt: product.createdAt,
        image: product.images?.find(img => img.isPrimary)?.url || product.images?.[0]?.url || null,
      }))

      setRecentProducts(recentProductsData)

      if (token) {
        await fetchAnalyticsData(token)
      }
    } catch (error: any) {
      console.error('Error fetching dashboard data:', error)
      // Show user-friendly error message if backend is not available
      if (error.message && error.message.includes('Unable to connect')) {
        console.warn('Backend server may not be running. Please start the backend server.')
      }
    } finally {
      setLoading(false)
    }
  }

  const fetchAnalyticsData = async (authToken: string) => {
    try {
      const [ordersResponse, usersResponse] = await Promise.all([
        apiClient.getOrders({ limit: 500 }, authToken),
        apiClient.getUsers({ limit: 500 }, authToken)
      ])

      const orders = ordersResponse.orders || []
      const users = usersResponse.users || []

      computeSalesSummary(orders)
      computeTopProducts(orders)
      computeRevenueTrend(orders)
      computeUserStats(users)
    } catch (error: any) {
      console.error('Analytics fetch error:', error)
      setAnalyticsError(error.message || 'Failed to load analytics data.')
    }
  }

  const computeSalesSummary = (orders: AdminOrder[]) => {
    const now = new Date()
    const startOfDay = new Date(now)
    startOfDay.setHours(0, 0, 0, 0)
    const sevenDaysAgo = new Date(now)
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    let daily = 0
    let weekly = 0
    let monthly = 0

    orders.forEach(order => {
      const createdAt = new Date(order.createdAt)
      const total = order.total
      if (createdAt >= startOfDay) {
        daily += total
      }
      if (createdAt >= sevenDaysAgo) {
        weekly += total
      }
      if (createdAt >= startOfMonth) {
        monthly += total
      }
    })

    setSalesSummary({
      daily: Number(daily.toFixed(2)),
      weekly: Number(weekly.toFixed(2)),
      monthly: Number(monthly.toFixed(2))
    })
  }

  const computeTopProducts = (orders: AdminOrder[]) => {
    const map = new Map<string, TopProductStat>()

    orders.forEach(order => {
      order.items.forEach(item => {
        const key = item.productId || item.productName
        if (!map.has(key)) {
          map.set(key, {
            name: item.productName,
            quantity: 0,
            revenue: 0
          })
        }
        const entry = map.get(key)!
        entry.quantity += item.quantity
        entry.revenue += item.price * item.quantity
      })
    })

    const sorted = Array.from(map.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5)

    setTopProducts(sorted)
  }

  const computeRevenueTrend = (orders: AdminOrder[]) => {
    const trendMap = new Map<string, number>()
    const isoDates: string[] = []

    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const key = date.toISOString().slice(0, 10)
      isoDates.push(key)
      trendMap.set(key, 0)
    }

    orders.forEach(order => {
      const key = new Date(order.createdAt).toISOString().slice(0, 10)
      if (trendMap.has(key)) {
        trendMap.set(key, (trendMap.get(key) || 0) + order.total)
      }
    })

    setRevenueTrend({
      categories: isoDates.map(date =>
        new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      ),
      data: isoDates.map(date => Number((trendMap.get(date) || 0).toFixed(2)))
    })
  }

  const computeUserStats = (users: User[]) => {
    const now = new Date()
    const sevenDaysAgo = new Date(now)
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const totals = {
      totalUsers: users.length,
      activeUsers: users.filter(u => u.isActive).length,
      newThisWeek: users.filter(u => new Date(u.createdAt) >= sevenDaysAgo).length,
      newThisMonth: users.filter(u => new Date(u.createdAt) >= startOfMonth).length,
      customerAccounts: users.filter(u => u.role === 'customer').length
    }

    setUserStats(totals)
  }

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('en-US').format(value)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - date.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays === 1) return '1 day ago'
    if (diffDays < 7) return `${diffDays} days ago`
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`
    return date.toLocaleDateString()
  }

  const statCards = stats ? [
    {
      title: 'Total Products',
      value: stats.totalProducts,
      description: `${stats.activeProducts} active, ${stats.inactiveProducts} inactive`,
      icon: Package,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Low Stock Alert',
      value: stats.lowStockProducts,
      description: `${stats.outOfStockProducts} out of stock`,
      icon: AlertTriangle,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
    },
    {
      title: 'Inventory Value',
      value: formatCurrency(stats.totalInventoryValue),
      description: `Avg: ${formatCurrency(stats.averagePrice)}`,
      icon: DollarSign,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'New This Month',
      value: stats.monthlyProducts,
      description: `${stats.recentProducts} added this week`,
      icon: TrendingUp,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
  ] : []

  const revenueChartOptions = useMemo<ApexOptions>(() => ({
    chart: {
      type: 'area',
      toolbar: { show: false },
      fontFamily: 'inherit'
    },
    dataLabels: { enabled: false },
    stroke: {
      curve: 'smooth',
      width: 2,
      colors: ['#0ea5e9']
    },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 0.4,
        opacityFrom: 0.45,
        opacityTo: 0.05
      }
    },
    xaxis: {
      categories: revenueTrend.categories,
      labels: { style: { colors: '#6b7280' } }
    },
    yaxis: {
      labels: {
        formatter: (val: number) => `$${val.toFixed(0)}`
      }
    },
    tooltip: {
      y: {
        formatter: (val?: number) => formatCurrency(val || 0)
      }
    }
  }), [revenueTrend])

  const revenueChartSeries = useMemo(() => [{
    name: 'Revenue',
    data: revenueTrend.data
  }], [revenueTrend])

  const topProductsChartOptions = useMemo<ApexOptions>(() => ({
    chart: {
      type: 'bar',
      toolbar: { show: false },
      fontFamily: 'inherit'
    },
    plotOptions: {
      bar: {
        borderRadius: 6,
        columnWidth: '45%'
      }
    },
    dataLabels: { enabled: false },
    xaxis: {
      categories: topProducts.map(item => item.name),
      labels: {
        rotate: -35,
        style: { colors: '#6b7280' }
      }
    },
    yaxis: {
      title: { text: 'Units Sold' },
      labels: { style: { colors: '#6b7280' } }
    },
    tooltip: {
      y: {
        formatter: (val?: number) => `${val ?? 0} units`
      }
    },
    colors: ['#8b5cf6']
  }), [topProducts])

  const topProductsSeries = useMemo(() => [{
    name: 'Units Sold',
    data: topProducts.map(item => item.quantity)
  }], [topProducts])

  const leaderQuantity = topProducts[0]?.quantity || 1

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Welcome to your product management dashboard</p>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="h-4 w-24 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-8 w-8 bg-gray-200 rounded-full animate-pulse"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 w-16 bg-gray-200 rounded animate-pulse mb-2"></div>
                <div className="h-3 w-32 bg-gray-200 rounded animate-pulse"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">Welcome to your product management dashboard</p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <div className={`p-2 rounded-full ${stat.bgColor}`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-semibold text-gray-900">Sales & Customer Analytics</h2>
          <p className="text-gray-600">
            Live revenue, authentic order data, and customer activity pulled from the commerce API.
          </p>
        </div>
        {analyticsError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-800">
            {analyticsError}
          </div>
        )}
        {salesSummary && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">Daily Revenue</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold text-gray-900">{formatCurrency(salesSummary.daily)}</div>
                <p className="text-xs text-gray-500">Midnight to now</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">Last 7 Days</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold text-gray-900">{formatCurrency(salesSummary.weekly)}</div>
                <p className="text-xs text-gray-500">Rolling weekly revenue</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">Month to Date</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold text-gray-900">{formatCurrency(salesSummary.monthly)}</div>
                <p className="text-xs text-gray-500">Current calendar month</p>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader>
              <CardTitle>Revenue Trend (7 days)</CardTitle>
              <CardDescription>Built from settled orders only</CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              {revenueTrend.data.length > 0 ? (
                <ReactApexChart
                  options={revenueChartOptions}
                  series={revenueChartSeries}
                  type="area"
                  height={320}
                />
              ) : (
                <div className="py-12 text-center text-sm text-gray-500">
                  Not enough order data to plot revenue yet.
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Top-Selling Products</CardTitle>
              <CardDescription>Measured by units sold</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {topProducts.length > 0 ? (
                <>
                  <ReactApexChart
                    options={topProductsChartOptions}
                    series={topProductsSeries}
                    type="bar"
                    height={260}
                  />
                  <div className="space-y-2">
                    {topProducts.map(product => (
                      <div key={product.name} className="flex items-center justify-between text-sm">
                        <div>
                          <p className="font-medium text-gray-900">{product.name}</p>
                          <p className="text-xs text-gray-500">
                            {product.quantity} units • {formatCurrency(product.revenue)}
                          </p>
                        </div>
                        <span className="text-xs rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">
                          {Math.round((product.quantity / leaderQuantity) * 100)}% of leader
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-sm text-gray-500">
                  No completed sales to summarize yet.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {userStats && (
          <Card>
            <CardHeader>
              <CardTitle>User Activity</CardTitle>
              <CardDescription>Customer accounts pulled from the live database</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div>
                  <p className="text-sm text-gray-500">Total users</p>
                  <p className="text-2xl font-semibold text-gray-900">{formatNumber(userStats.totalUsers)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Active accounts</p>
                  <p className="text-2xl font-semibold text-gray-900">{formatNumber(userStats.activeUsers)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">New this week</p>
                  <p className="text-2xl font-semibold text-gray-900">{formatNumber(userStats.newThisWeek)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">New this month</p>
                  <p className="text-2xl font-semibold text-gray-900">{formatNumber(userStats.newThisMonth)}</p>
                </div>
              </div>
              <div className="mt-4 text-sm text-gray-600">
                {formatNumber(userStats.customerAccounts)} customer profiles are currently in the system.
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Products</CardTitle>
            <CardDescription>Latest products added to inventory</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentProducts.length > 0 ? (
                recentProducts.map((product) => (
                  <div key={product.id} className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="h-10 w-10 rounded-lg overflow-hidden bg-gray-100">
                        {product.image ? (
                          <ProductImage
                            src={product.image}
                            alt={product.name}
                            className="h-10 w-10 object-cover"
                          />
                        ) : (
                          <Package className="h-6 w-6 text-gray-400 m-2" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{product.name}</p>
                        <p className="text-xs text-gray-500">
                          {formatCurrency(product.price)} • {product.category}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-gray-500">{formatDate(product.createdAt)}</span>
                      <div className="flex items-center space-x-1 mt-1">
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          product.stock === 0 ? 'bg-red-100 text-red-800' :
                          product.stock < 10 ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {product.stock} in stock
                        </span>
                        {!product.isActive && (
                          <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-800">
                            Inactive
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-gray-500">
                  No recent products found
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common administrative tasks</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <button 
                onClick={() => router.push('/admin/products/new')}
                className="w-full text-left p-3 rounded-lg border hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <div className="font-medium">Add New Product</div>
                <div className="text-sm text-gray-500">Create a new product listing</div>
              </button>
              <button 
                onClick={() => router.push('/admin/products')}
                className="w-full text-left p-3 rounded-lg border hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <div className="font-medium">View All Products</div>
                <div className="text-sm text-gray-500">Browse and manage products</div>
              </button>
              <button 
                onClick={() => router.push('/admin/products?filter=low-stock')}
                className="w-full text-left p-3 rounded-lg border hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <div className="font-medium">Check Low Stock</div>
                <div className="text-sm text-gray-500">Products needing restocking</div>
              </button>
              {stats && stats.lowStockProducts > 0 && (
                <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    <span className="text-sm font-medium text-yellow-800">
                      {stats.lowStockProducts} products need restocking
                    </span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
