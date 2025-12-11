const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export type Category = 'SHIRT' | 'PANTS' | 'BAGS' | 'PERFUMES';

export interface Product {
  _id: string;
  name: string;
  description?: string;
  price: number;
  category: Category;
  brand?: string;
  size?: string;
  color?: string;
  material?: string;
  stock: number;
  isActive: boolean;
  images: ProductImage[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductImage {
  _id: string;
  url: string;
  alt?: string;
  isPrimary: boolean;
}

export interface ProductsResponse {
  products: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface CreateProductData {
  name: string;
  description?: string;
  price: number;
  category: Category;
  brand?: string;
  size?: string;
  color?: string;
  material?: string;
  stock: number;
  images: Array<{
    url: string;
    alt?: string;
  }>;
}

export interface UpdateProductData extends Partial<CreateProductData> {
  isActive?: boolean;
}

export interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'admin' | 'customer';
  isActive: boolean;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UsersResponse {
  users: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface UserDetailResponse {
  user: User;
  orders: Order[];
  statistics: {
    totalOrders: number;
    totalSpent: number;
    averageOrderValue: number;
  };
}

export interface Order {
  _id: string;
  userId: string;
  orderNumber: string;
  items: Array<{
    productId: string;
    productName: string;
    price: number;
    quantity: number;
    selectedSize?: string;
    imageUrl?: string;
  }>;
  shippingAddress: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  paymentIntentId: string;
  paymentStatus: 'pending' | 'succeeded' | 'failed' | 'refunded';
  paymentMethod: 'online' | 'cod';
  orderStatus: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface AdminOrder extends Order {
  user?: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    role?: string;
  } | null;
}

export interface OrderSummary {
  totalOrders: number;
  totalRevenue: number;
  statusCounts: {
    pending: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
  };
  paymentMethods: {
    online: number;
    cod: number;
  };
}

export interface OrdersResponse {
  orders: AdminOrder[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  summary: OrderSummary;
}

export interface OrderDetailResponse {
  order: AdminOrder;
}

class ApiClient {
  private baseUrl: string;
  private onUnauthorized?: () => void;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  // Set callback for handling unauthorized (401) responses
  setUnauthorizedHandler(handler: () => void) {
    this.onUnauthorized = handler;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    token?: string | null
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    const config: RequestInit = {
      ...options,
      headers,
    };

    try {
      const response = await fetch(url, config);
      
      // Handle 401 Unauthorized - user is blocked/deleted
      if (response.status === 401) {
        const errorData = await response.json().catch(() => ({}));
        
        // Trigger logout if user is blocked/deleted
        if (this.onUnauthorized) {
          this.onUnauthorized();
        }
        
        throw new Error(errorData.error || 'Your access has been revoked. Please log in again.');
      }
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error: any) {
      // Handle network errors (backend not running, CORS, etc.)
      if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
        // Only log in development mode to reduce console noise
        if (process.env.NODE_ENV === 'development') {
          console.warn(`Backend server may not be running at ${this.baseUrl}`);
        }
        const networkError = new Error(
          `Unable to connect to the server. Please ensure the backend is running at ${this.baseUrl}`
        );
        throw networkError;
      }
      // Only log non-network errors
      if (process.env.NODE_ENV === 'development') {
        console.error(`API request failed for ${endpoint}:`, error);
      }
      throw error;
    }
  }

  // Products API
  async getProducts(params?: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
    filter?: string;
  }): Promise<ProductsResponse> {
    const searchParams = new URLSearchParams();
    
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    if (params?.category) searchParams.set('category', params.category);
    if (params?.search) searchParams.set('search', params.search);
    if (params?.filter) searchParams.set('filter', params.filter);

    const queryString = searchParams.toString();
    const endpoint = queryString ? `/products?${queryString}` : '/products';
    
    return this.request<ProductsResponse>(endpoint);
  }

  async getProduct(id: string): Promise<Product> {
    return this.request<Product>(`/products/${id}`);
  }

  async createProduct(data: CreateProductData): Promise<Product> {
    return this.request<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateProduct(id: string, data: UpdateProductData): Promise<Product> {
    return this.request<Product>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteProduct(id: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/products/${id}`, {
      method: 'DELETE',
    });
  }

  async bulkDeleteProducts(ids: string[]): Promise<{
    message: string;
    deletedCount: number;
  }> {
    return this.request<{
      message: string;
      deletedCount: number;
    }>('/products/bulk', {
      method: 'DELETE',
      body: JSON.stringify({ ids }),
    });
  }

  async getDeletedProducts(params?: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
  }): Promise<ProductsResponse> {
    const searchParams = new URLSearchParams();
    
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    if (params?.category) searchParams.set('category', params.category);
    if (params?.search) searchParams.set('search', params.search);

    const queryString = searchParams.toString();
    const endpoint = queryString ? `/products/deleted?${queryString}` : '/products/deleted';
    
    return this.request<ProductsResponse>(endpoint);
  }

  async restoreProduct(id: string): Promise<{ message: string; product: Product }> {
    return this.request<{ message: string; product: Product }>(`/products/${id}/restore`, {
      method: 'POST',
    });
  }

  async bulkRestoreProducts(ids: string[]): Promise<{
    message: string;
    restoredCount: number;
  }> {
    return this.request<{
      message: string;
      restoredCount: number;
    }>('/products/bulk/restore', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  }

  async permanentDeleteProduct(id: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/products/${id}/permanent`, {
      method: 'DELETE',
    });
  }

  async bulkPermanentDeleteProducts(ids: string[]): Promise<{
    message: string;
    deletedCount: number;
  }> {
    return this.request<{
      message: string;
      deletedCount: number;
    }>('/products/bulk/permanent', {
      method: 'DELETE',
      body: JSON.stringify({ ids }),
    });
  }

  async importProducts(products: CreateProductData[]): Promise<{
    message: string;
    results: {
      success: number;
      failed: number;
      errors: Array<{ row: number; error: string }>;
    };
  }> {
    return this.request<{
      message: string;
      results: {
        success: number;
        failed: number;
        errors: Array<{ row: number; error: string }>;
      };
    }>('/products/import', {
      method: 'POST',
      body: JSON.stringify({ products }),
    });
  }

  // Image upload
  async uploadImage(file: File): Promise<{ url: string; filename: string; size: number; type: string }> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${this.baseUrl}/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Upload failed with status: ${response.status}`);
    }

    return await response.json();
  }

  // Health check
  async healthCheck(): Promise<{ status: string; timestamp: string; environment: string }> {
    return this.request<{ status: string; timestamp: string; environment: string }>('/health');
  }

  // Users API (requires authentication)
  async getUsers(
    params?: {
      page?: number;
      limit?: number;
      search?: string;
      role?: string;
      isActive?: boolean;
    },
    token?: string | null
  ): Promise<UsersResponse> {
    const searchParams = new URLSearchParams();
    
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    if (params?.search) searchParams.set('search', params.search);
    if (params?.role) searchParams.set('role', params.role);
    if (params?.isActive !== undefined) searchParams.set('isActive', params.isActive.toString());

    const queryString = searchParams.toString();
    const endpoint = queryString ? `/users?${queryString}` : '/users';
    
    return this.request<UsersResponse>(endpoint, {}, token);
  }

  async getUserById(id: string, token?: string | null): Promise<UserDetailResponse> {
    return this.request<UserDetailResponse>(`/users/${id}`, {}, token);
  }

  async toggleUserStatus(
    id: string,
    isActive: boolean,
    token?: string | null
  ): Promise<{ message: string; user: User }> {
    return this.request<{ message: string; user: User }>(`/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }, token);
  }

  async deleteUser(id: string, token?: string | null): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/users/${id}`, {
      method: 'DELETE',
    }, token);
  }

  // Orders API (requires authentication)
  async getOrders(
    params: {
      page?: number;
      limit?: number;
      status?: string;
      search?: string;
      paymentMethod?: string;
    } = {},
    token?: string | null
  ): Promise<OrdersResponse> {
    const searchParams = new URLSearchParams();

    if (params.page) searchParams.set('page', params.page.toString());
    if (params.limit) searchParams.set('limit', params.limit.toString());
    if (params.status) searchParams.set('status', params.status);
    if (params.search) searchParams.set('search', params.search);
    if (params.paymentMethod) searchParams.set('paymentMethod', params.paymentMethod);

    const queryString = searchParams.toString();
    const endpoint = queryString ? `/orders?${queryString}` : '/orders';

    return this.request<OrdersResponse>(endpoint, {}, token);
  }

  async getOrderDetails(id: string, token?: string | null): Promise<OrderDetailResponse> {
    return this.request<OrderDetailResponse>(`/orders/${id}`, {}, token);
  }

  async updateOrderStatus(
    id: string,
    orderStatus: Order['orderStatus'],
    token?: string | null
  ): Promise<{ message: string; order: AdminOrder }> {
    return this.request<{ message: string; order: AdminOrder }>(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ orderStatus }),
    }, token);
  }

  // Returns API (requires admin authentication)
  async getReturns(
    params: {
      page?: number;
      limit?: number;
      status?: string;
    } = {},
    token?: string | null
  ): Promise<ReturnsResponse> {
    const searchParams = new URLSearchParams();

    if (params.page) searchParams.set('page', params.page.toString());
    if (params.limit) searchParams.set('limit', params.limit.toString());
    if (params.status) searchParams.set('status', params.status);

    const queryString = searchParams.toString();
    const endpoint = queryString ? `/returns/admin/all?${queryString}` : '/returns/admin/all';

    return this.request<ReturnsResponse>(endpoint, {}, token);
  }

  async approveReturn(
    returnId: string,
    adminNotes?: string,
    token?: string | null
  ): Promise<{ success: boolean; return: any; refund?: any; message: string }> {
    return this.request(`/returns/admin/${returnId}/approve`, {
      method: 'PUT',
      body: JSON.stringify({ adminNotes }),
    }, token);
  }

  async rejectReturn(
    returnId: string,
    rejectionReason: string,
    token?: string | null
  ): Promise<{ success: boolean; return: any; message: string }> {
    return this.request(`/returns/admin/${returnId}/reject`, {
      method: 'PUT',
      body: JSON.stringify({ rejectionReason }),
    }, token);
  }
}

export interface ReturnItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  reason: string;
  selectedSize?: string;
}

export interface Return {
  _id: string;
  userId: string;
  orderId: string;
  orderNumber: string;
  returnNumber: string;
  items: ReturnItem[];
  reason: string;
  reasonDetails?: string;
  status: string;
  refundAmount: number;
  refundId?: string;
  adminNotes?: string;
  rejectionReason?: string;
  requestedAt: string;
  approvedAt?: string;
  rejectedAt?: string;
  refundedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReturnsResponse {
  returns: Return[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export const apiClient = new ApiClient(API_BASE_URL);
export default apiClient;
