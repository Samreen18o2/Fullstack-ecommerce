'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Plus, 
  Edit, 
  Trash2, 
  Eye,
  Package,
  Upload,
  CheckSquare,
  RotateCcw,
  Archive
} from 'lucide-react'
import { ProductImageCarousel } from '@/components/ui/product-image-carousel'
import { DeleteConfirmationModal } from '@/components/ui/delete-confirmation-modal'
import { ImportProductsModal } from '@/components/ui/import-products-modal'
import { Product, Category, apiClient } from '@/lib/api'

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 10

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [stockFilter, setStockFilter] = useState('')
  const [pagination, setPagination] = useState({
    page: DEFAULT_PAGE,
    limit: DEFAULT_LIMIT,
    total: 0,
    pages: 0,
  })
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [productToDelete, setProductToDelete] = useState<{ id: string; name: string } | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set())
  const [isBulkDeleting, setIsBulkDeleting] = useState(false)
  const [showDeleted, setShowDeleted] = useState(false)
  const [bulkDeleteModalOpen, setBulkDeleteModalOpen] = useState(false)
  const [bulkRestoreModalOpen, setBulkRestoreModalOpen] = useState(false)
  const [permanentDeleteModalOpen, setPermanentDeleteModalOpen] = useState(false)
  const [productToPermanentDelete, setProductToPermanentDelete] = useState<{ id: string; name: string } | null>(null)
  const [bulkPermanentDeleteModalOpen, setBulkPermanentDeleteModalOpen] = useState(false)

  const router = useRouter()
  const searchParams = useSearchParams()

  // Debounced search effect
  useEffect(() => {
    const currentSearchParam = searchParams.get('search') || ''
    if (currentSearchParam === searchQuery) {
      return
    }

    const timeoutId = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString())
      if (searchQuery) {
        params.set('search', searchQuery)
      } else {
        params.delete('search')
      }
      params.delete('page') // Reset to page 1 when search changes
      
      // Update URL without triggering a full page reload
      const newUrl = `/admin/products?${params.toString()}`
      if (window.location.pathname + window.location.search !== newUrl) {
        router.push(newUrl)
      }
    }, 300) // 300ms debounce

    return () => clearTimeout(timeoutId)
  }, [searchQuery, searchParams, router])

  useEffect(() => {
    const category = searchParams.get('category')
    const search = searchParams.get('search')
    const filter = searchParams.get('filter')
    const pageParam = parseInt(searchParams.get('page') || `${DEFAULT_PAGE}`, 10)
    const limitParam = parseInt(searchParams.get('limit') || `${DEFAULT_LIMIT}`, 10)
    const nextPage = Number.isNaN(pageParam) ? DEFAULT_PAGE : Math.max(pageParam, 1)
    const nextLimit = Number.isNaN(limitParam) ? DEFAULT_LIMIT : Math.max(limitParam, 1)
    
    // Update state from URL params
    setCategoryFilter(category || '')
    setSearchQuery(search || '')
    setStockFilter(filter || '')

    // Fetch products with URL parameters
    if (showDeleted) {
      fetchDeletedProducts({
        category: category || undefined,
        search: search || undefined,
        page: nextPage,
        limit: nextLimit
      })
    } else {
      fetchProductsWithParams({
        category: category || undefined,
        search: search || undefined,
        filter: filter || undefined,
        page: nextPage,
        limit: nextLimit
      })
    }
  }, [searchParams, showDeleted])

  const fetchProductsWithParams = async (params: {
    category?: string
    search?: string
    filter?: string
    page: number
    limit: number
  }) => {
    setLoading(true)
    try {
      const data = await apiClient.getProducts({
        page: params.page,
        limit: params.limit,
        category: params.category,
        search: params.search,
        filter: params.filter,
      })
      
      setProducts(data.products)
      setPagination(data.pagination)
    } catch (error) {
      console.error('Error fetching products:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchDeletedProducts = async (params: {
    category?: string
    search?: string
    page: number
    limit: number
  }) => {
    setLoading(true)
    try {
      const data = await apiClient.getDeletedProducts({
        page: params.page,
        limit: params.limit,
        category: params.category,
        search: params.search,
      })
      
      setProducts(data.products)
      setPagination(data.pagination)
    } catch (error) {
      console.error('Error fetching deleted products:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchProducts = async () => {
    await fetchProductsWithParams({
      category: categoryFilter || undefined,
      search: searchQuery || undefined,
      filter: stockFilter || undefined,
      page: pagination.page,
      limit: pagination.limit
    })
  }

  // Debounced search function
  const debouncedSearch = useCallback(
    (() => {
      let timeoutId: NodeJS.Timeout
      return (query: string) => {
        clearTimeout(timeoutId)
        timeoutId = setTimeout(async () => {
          setSearchLoading(true)
          await fetchProductsWithParams({
            category: categoryFilter || undefined,
            search: query || undefined,
            filter: stockFilter || undefined,
            page: 1, // Reset to first page when searching
            limit: pagination.limit
          })
          setSearchLoading(false)
        }, 300) // 300ms delay
      }
    })(),
    [categoryFilter, stockFilter, pagination.limit]
  )

  // Handle search input changes
  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
    debouncedSearch(value)
  }

  // Clear search
  const clearSearch = () => {
    setSearchQuery('')
    fetchProductsWithParams({
      category: categoryFilter || undefined,
      search: undefined,
      filter: stockFilter || undefined,
      page: 1,
      limit: pagination.limit
    })
  }


  const handleDeleteClick = (productId: string, productName: string) => {
    setProductToDelete({ id: productId, name: productName })
    setDeleteModalOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!productToDelete) return

    try {
      setIsDeleting(true)
      await apiClient.deleteProduct(productToDelete.id)
      setDeleteModalOpen(false)
      setProductToDelete(null)
      fetchProducts()
    } catch (error) {
      console.error('Error deleting product:', error)
      alert('Failed to delete product. Please try again.')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleDeleteCancel = () => {
    setDeleteModalOpen(false)
    setProductToDelete(null)
  }

  const handleSelectProduct = (productId: string) => {
    setSelectedProducts(prev => {
      const newSet = new Set(prev)
      if (newSet.has(productId)) {
        newSet.delete(productId)
      } else {
        newSet.add(productId)
      }
      return newSet
    })
  }

  const handleSelectAll = () => {
    if (selectedProducts.size === products.length) {
      setSelectedProducts(new Set())
    } else {
      setSelectedProducts(new Set(products.map(p => p._id)))
    }
  }

  const handleBulkDeleteClick = () => {
    if (selectedProducts.size === 0) return
    // Clear any single product delete state
    setProductToDelete(null)
    setDeleteModalOpen(false)
    setBulkDeleteModalOpen(true)
  }

  const handleBulkDelete = async () => {
    try {
      setIsBulkDeleting(true)
      const ids = Array.from(selectedProducts)
      await apiClient.bulkDeleteProducts(ids)
      setSelectedProducts(new Set())
      setBulkDeleteModalOpen(false)
      if (showDeleted) {
        fetchDeletedProducts({
          category: categoryFilter || undefined,
          search: searchQuery || undefined,
          page: pagination.page,
          limit: pagination.limit
        })
      } else {
        fetchProducts()
      }
    } catch (error) {
      console.error('Error bulk deleting products:', error)
      alert('Failed to delete products. Please try again.')
    } finally {
      setIsBulkDeleting(false)
    }
  }

  const handleRestoreProduct = async (productId: string) => {
    try {
      await apiClient.restoreProduct(productId)
      setSelectedProducts(prev => {
        const newSet = new Set(prev)
        newSet.delete(productId)
        return newSet
      })
      if (showDeleted) {
        fetchDeletedProducts({
          category: categoryFilter || undefined,
          search: searchQuery || undefined,
          page: pagination.page,
          limit: pagination.limit
        })
      } else {
        fetchProducts()
      }
    } catch (error) {
      console.error('Error restoring product:', error)
      alert('Failed to restore product. Please try again.')
    }
  }

  const handleBulkRestoreClick = () => {
    if (selectedProducts.size === 0) return
    setBulkRestoreModalOpen(true)
  }

  const handleBulkRestore = async () => {
    try {
      setIsBulkDeleting(true)
      const ids = Array.from(selectedProducts)
      await apiClient.bulkRestoreProducts(ids)
      setSelectedProducts(new Set())
      setBulkRestoreModalOpen(false)
      fetchDeletedProducts({
        category: categoryFilter || undefined,
        search: searchQuery || undefined,
        page: pagination.page,
        limit: pagination.limit
      })
    } catch (error) {
      console.error('Error bulk restoring products:', error)
      alert('Failed to restore products. Please try again.')
    } finally {
      setIsBulkDeleting(false)
    }
  }

  const handlePermanentDeleteClick = (productId: string, productName: string) => {
    setProductToPermanentDelete({ id: productId, name: productName })
    setPermanentDeleteModalOpen(true)
  }

  const handlePermanentDelete = async () => {
    if (!productToPermanentDelete) return

    try {
      await apiClient.permanentDeleteProduct(productToPermanentDelete.id)
      setSelectedProducts(prev => {
        const newSet = new Set(prev)
        newSet.delete(productToPermanentDelete.id)
        return newSet
      })
      setPermanentDeleteModalOpen(false)
      setProductToPermanentDelete(null)
      fetchDeletedProducts({
        category: categoryFilter || undefined,
        search: searchQuery || undefined,
        page: pagination.page,
        limit: pagination.limit
      })
    } catch (error) {
      console.error('Error permanently deleting product:', error)
      alert('Failed to permanently delete product. Please try again.')
    }
  }

  const handleBulkPermanentDeleteClick = () => {
    if (selectedProducts.size === 0) return
    setBulkPermanentDeleteModalOpen(true)
  }

  const handleBulkPermanentDelete = async () => {
    try {
      setIsBulkDeleting(true)
      const ids = Array.from(selectedProducts)
      await apiClient.bulkPermanentDeleteProducts(ids)
      setSelectedProducts(new Set())
      setBulkPermanentDeleteModalOpen(false)
      fetchDeletedProducts({
        category: categoryFilter || undefined,
        search: searchQuery || undefined,
        page: pagination.page,
        limit: pagination.limit
      })
    } catch (error) {
      console.error('Error bulk permanently deleting products:', error)
      alert('Failed to permanently delete products. Please try again.')
    } finally {
      setIsBulkDeleting(false)
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price)
  }

  const getCategoryLabel = (category: Category) => {
    return category.charAt(0) + category.slice(1).toLowerCase()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {showDeleted ? 'Deleted Products' : 'Products'}
            {!showDeleted && stockFilter && (
              <span className="text-lg font-normal text-gray-600 ml-2">
                - {stockFilter === 'low-stock' ? 'Low Stock' : 
                    stockFilter === 'out-of-stock' ? 'Out of Stock' : 
                    stockFilter === 'in-stock' ? 'In Stock' : ''}
              </span>
            )}
          </h1>
          <p className="text-gray-600">
            {showDeleted ? 'View and restore deleted products' : 'Manage your product inventory'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline"
            onClick={() => {
              const newShowDeleted = !showDeleted
              setShowDeleted(newShowDeleted)
              setSelectedProducts(new Set())
              // Reset to page 1 when switching views
              const params = new URLSearchParams(searchParams.toString())
              params.set('page', '1')
              router.push(`/admin/products?${params.toString()}`)
            }}
            className="cursor-pointer"
          >
            <Archive className="h-4 w-4 mr-2" />
            {showDeleted ? 'View Active' : 'View Deleted'}
          </Button>
          {selectedProducts.size > 0 && (
            <>
              {showDeleted ? (
                <>
                  <Button 
                    variant="default"
                    onClick={handleBulkRestoreClick}
                    disabled={isBulkDeleting}
                    className="cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Restore {selectedProducts.size} Selected
                  </Button>
                  <Button 
                    variant="destructive"
                    onClick={handleBulkPermanentDeleteClick}
                    disabled={isBulkDeleting}
                    className="cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Permanently Delete {selectedProducts.size} Selected
                  </Button>
                </>
              ) : (
                <Button 
                  variant="destructive"
                  onClick={handleBulkDeleteClick}
                  disabled={isBulkDeleting}
                  className="cursor-pointer"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete {selectedProducts.size} Selected
                </Button>
              )}
            </>
          )}
          {!showDeleted && (
            <>
              <Button 
                variant="outline"
                onClick={() => setImportModalOpen(true)}
                className="cursor-pointer"
              >
                <Upload className="h-4 w-4 mr-2" />
                Import Products
              </Button>
              <Button 
                onClick={() => router.push('/admin/products/new')}
                className="cursor-pointer"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Product
              </Button>
            </>
          )}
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
                  placeholder="Search products by name, description, or brand..."
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="h-12 text-base pr-10"
                />
                {searchLoading ? (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                  </div>
                ) : searchQuery ? (
                  <button
                    onClick={clearSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                    aria-label="Clear search"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                ) : null}
              </div>
            </div>
            
            {/* Category and Stock Filters */}
            <div className="flex gap-3">
              <div className="w-64">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <Select
                  value={categoryFilter}
                  onChange={(e) => {
                    const newCategory = e.target.value
                    const params = new URLSearchParams(searchParams.toString())
                    if (newCategory) {
                      params.set('category', newCategory)
                    } else {
                      params.delete('category')
                    }
                    params.delete('page') // Reset to page 1
                    router.push(`/admin/products?${params.toString()}`)
                  }}
                  className="h-11"
                >
                  <option value="">All Categories</option>
                  <option value="SHIRT">Shirts</option>
                  <option value="PANTS">Pants</option>
                  <option value="BAGS">Bags</option>
                  <option value="PERFUMES">Perfumes</option>
                </Select>
              </div>
              {!showDeleted && (
                <div className="w-64">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Stock Level
                  </label>
                  <Select
                    value={stockFilter}
                    onChange={(e) => {
                      const newFilter = e.target.value
                      const params = new URLSearchParams(searchParams.toString())
                      if (newFilter) {
                        params.set('filter', newFilter)
                      } else {
                        params.delete('filter')
                      }
                      params.delete('page') // Reset to page 1
                      router.push(`/admin/products?${params.toString()}`)
                    }}
                    className="h-11"
                  >
                    <option value="">All Stock Levels</option>
                    <option value="low-stock">Low Stock (&lt; 10)</option>
                    <option value="out-of-stock">Out of Stock (0)</option>
                    <option value="in-stock">In Stock (≥ 10)</option>
                  </Select>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Products Grid */}
      {loading ? (
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          <p className="mt-2 text-gray-600">Loading products...</p>
        </div>
      ) : (
        <>
          {products.length > 0 && (
            <div className="flex items-center gap-4 mb-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedProducts.size === products.length && products.length > 0}
                  onChange={handleSelectAll}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">
                  Select All ({selectedProducts.size} selected)
                </span>
              </label>
            </div>
          )}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <Card 
                key={product._id} 
                className={`overflow-hidden hover:shadow-lg transition-shadow duration-200 ${
                  selectedProducts.has(product._id) ? 'ring-2 ring-blue-500' : ''
                }`}
              >
              <div className="aspect-square bg-gray-100 relative">
                <div 
                  className="w-full h-full cursor-pointer"
                  onClick={() => router.push(`/admin/products/${product._id}`)}
                >
                  <ProductImageCarousel
                    images={product.images}
                    productName={product.name}
                    className="w-full h-full"
                  />
                </div>
                <div className="absolute top-2 right-2">
                  {showDeleted ? (
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                      Deleted
                    </span>
                  ) : (
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      product.isActive 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {product.isActive ? 'Active' : 'Inactive'}
                    </span>
                  )}
                </div>
                <div className="absolute top-2 left-2">
                  <input
                    type="checkbox"
                    checked={selectedProducts.has(product._id)}
                    onChange={() => handleSelectProduct(product._id)}
                    onClick={(e) => e.stopPropagation()}
                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer bg-white"
                  />
                </div>
              </div>
              <CardHeader className="pb-2">
                <CardTitle 
                  className="text-lg cursor-pointer"
                  onClick={() => router.push(`/admin/products/${product._id}`)}
                >
                  {product.name}
                </CardTitle>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">
                    {getCategoryLabel(product.category)}
                  </span>
                  <span className="font-semibold text-green-600">
                    {formatPrice(product.price)}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  {product.brand && (
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Brand:</span> {product.brand}
                    </p>
                  )}
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Stock:</span> {product.stock}
                  </p>
                  <div className="flex gap-2 pt-2">
                    {!showDeleted && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation()
                            router.push(`/admin/products/${product._id}`)
                          }}
                          className="cursor-pointer"
                        >
                          <Eye className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation()
                            router.push(`/admin/products/${product._id}/edit`)
                          }}
                          className="cursor-pointer"
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                      </>
                    )}
                    {showDeleted ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleRestoreProduct(product._id)
                          }}
                          className="text-green-600 hover:text-green-700 cursor-pointer"
                          title="Restore product"
                        >
                          <RotateCcw className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation()
                            handlePermanentDeleteClick(product._id, product.name)
                          }}
                          className="text-red-600 hover:text-red-700 cursor-pointer"
                          title="Permanently delete product"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteClick(product._id, product.name)
                        }}
                        className="text-red-600 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          </div>
        </>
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
                router.push(`/admin/products?${params.toString()}`)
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
                router.push(`/admin/products?${params.toString()}`)
              }}
              className="cursor-pointer disabled:cursor-not-allowed"
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {products.length === 0 && !loading && (
        <div className="text-center py-12">
          <Package className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No products found</h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchQuery || categoryFilter 
              ? 'Try adjusting your search criteria.' 
              : 'Get started by adding your first product.'}
          </p>
          <div className="mt-6">
            <Button 
              onClick={() => router.push('/admin/products/new')}
              className="cursor-pointer"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Product
            </Button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal - Single Product */}
      {!bulkDeleteModalOpen && (
        <DeleteConfirmationModal
          isOpen={deleteModalOpen}
          onClose={handleDeleteCancel}
          onConfirm={handleDeleteConfirm}
          title="Delete Product"
          message="Are you sure you want to delete this product? This action cannot be undone."
          itemName={productToDelete?.name}
          isLoading={isDeleting}
        />
      )}

      {/* Bulk Delete Confirmation Modal */}
      {!deleteModalOpen && (
        <DeleteConfirmationModal
          isOpen={bulkDeleteModalOpen}
          onClose={() => {
            setBulkDeleteModalOpen(false)
            setProductToDelete(null)
          }}
          onConfirm={handleBulkDelete}
          title="Delete Products"
          message={`Are you sure you want to delete ${selectedProducts.size} selected product(s)? This action cannot be undone.`}
          itemName=""
          isLoading={isBulkDeleting}
        />
      )}

      {/* Bulk Restore Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={bulkRestoreModalOpen}
        onClose={() => setBulkRestoreModalOpen(false)}
        onConfirm={handleBulkRestore}
        title="Restore Products"
        message={`Are you sure you want to restore ${selectedProducts.size} selected product(s)?`}
        itemName=""
        isLoading={isBulkDeleting}
      />

      {/* Permanent Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={permanentDeleteModalOpen}
        onClose={() => {
          setPermanentDeleteModalOpen(false)
          setProductToPermanentDelete(null)
        }}
        onConfirm={handlePermanentDelete}
        title="Permanently Delete Product"
        message="Are you sure you want to permanently delete this product? This action cannot be undone and the product will be removed from the database forever."
        itemName={productToPermanentDelete?.name}
        isLoading={isDeleting}
      />

      {/* Bulk Permanent Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={bulkPermanentDeleteModalOpen}
        onClose={() => setBulkPermanentDeleteModalOpen(false)}
        onConfirm={handleBulkPermanentDelete}
        title="Permanently Delete Products"
        message={`Are you sure you want to permanently delete ${selectedProducts.size} selected product(s)? This action cannot be undone and the products will be removed from the database forever.`}
        itemName=""
        isLoading={isBulkDeleting}
      />

      {/* Import Products Modal */}
      <ImportProductsModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onSuccess={() => {
          fetchProducts()
        }}
      />
    </div>
  )
}
