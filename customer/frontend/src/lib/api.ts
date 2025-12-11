import { Product, ProductsResponse } from '@/types/product';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const BACKEND_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

class ApiClient {
  private baseUrl: string;
  private backendBaseUrl: string;

  constructor(baseUrl: string, backendBaseUrl: string) {
    this.baseUrl = baseUrl;
    this.backendBaseUrl = backendBaseUrl;
  }

  // Convert relative image URLs to absolute URLs
  private processImageUrl(url: string): string {
    if (url.startsWith('http')) {
      return url; // Already absolute
    }
    if (url.startsWith('/')) {
      return `${this.backendBaseUrl}${url}`; // Convert relative to absolute
    }
    return url; // Fallback
  }

  // Process product images to have absolute URLs
  private processProductImages(product: Product): Product {
    return {
      ...product,
      images: product.images.map(image => ({
        ...image,
        url: this.processImageUrl(image.url)
      }))
    };
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    try {
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      if (!response.ok) {
        // Try to get error message from response body
        let errorMessage = `${response.status} ${response.statusText}`;
        try {
          const errorData = await response.json();
          if (errorData.error) {
            errorMessage = errorData.error;
          }
        } catch {
          // If response is not JSON, use status text
        }
        
        // Log the full URL in development for debugging
        if (process.env.NODE_ENV === 'development') {
          console.error(`API request failed: ${url} - ${errorMessage}`);
        }
        
        throw new Error(`API Error: ${errorMessage}`);
      }

      return response.json();
    } catch (error: any) {
      // Handle network errors (backend not running, CORS, etc.)
      if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
        // Only log in development mode to reduce console noise
        if (process.env.NODE_ENV === 'development') {
          console.warn(`Backend server may not be running at ${this.baseUrl}`);
        }
        throw new Error(
          `Unable to connect to the server. Please ensure the backend is running at ${this.baseUrl}`
        );
      }
      // Only log non-network errors in development
      if (process.env.NODE_ENV === 'development') {
        console.error(`API request failed for ${endpoint}:`, error);
      }
      throw error;
    }
  }

  // Get all products with optional filters
  async getProducts(params?: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
    filter?: string;
  }): Promise<ProductsResponse> {
    const searchParams = new URLSearchParams();
    
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    if (params?.category) searchParams.append('category', params.category);
    if (params?.search) searchParams.append('search', params.search);
    if (params?.filter) searchParams.append('filter', params.filter);

    const queryString = searchParams.toString();
    const endpoint = queryString ? `/products?${queryString}` : '/products';
    
    const response = await this.request<ProductsResponse>(endpoint);
    
    // Process images to have absolute URLs
    return {
      ...response,
      products: response.products.map(product => this.processProductImages(product))
    };
  }

  // Get a single product by ID
  async getProduct(id: string): Promise<Product> {
    if (!id || id.trim() === '') {
      throw new Error('Product ID is required');
    }
    // Trim and use ID directly (MongoDB ObjectIds are URL-safe)
    const cleanId = id.trim();
    const product = await this.request<Product>(`/products/${cleanId}`);
    return this.processProductImages(product);
  }

  // Health check
  async healthCheck(): Promise<{ status: string; timestamp: string; environment: string }> {
    return this.request<{ status: string; timestamp: string; environment: string }>('/health');
  }

  // Review methods
  private async reviewRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const token = localStorage.getItem('token');
    
    try {
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
          ...options.headers,
        },
        ...options,
      });

      if (!response.ok) {
        let error: any = {};
        let errorText = '';
        const statusCode = response.status;
        const statusText = response.statusText;
        
        try {
          // Try to get response as text first to see what we're dealing with
          errorText = await response.text();
          console.log('Response status:', statusCode, 'Response text:', errorText);
          
          if (errorText && errorText.trim()) {
            try {
              error = JSON.parse(errorText);
            } catch (e) {
              // If not JSON, use the text as error message
              error = { error: errorText };
            }
          } else {
            error = { error: `Empty response from server (HTTP ${statusCode})` };
          }
        } catch (e) {
          error = { error: `Failed to read response: ${(e as Error).message} (HTTP ${statusCode})` };
        }
        
        // Always include status code in error message
        let errorMessage = error.error || error.message;
        if (!errorMessage || Object.keys(error).length === 0) {
          errorMessage = `HTTP ${statusCode}: ${statusText || 'Unknown error'}`;
          if (errorText) {
            errorMessage += ` - ${errorText.substring(0, 100)}`;
          } else {
            errorMessage += ' - Empty response from server';
          }
        } else {
          errorMessage = `${errorMessage} (HTTP ${statusCode})`;
        }
        
        console.error('API Error Details:', {
          endpoint,
          url,
          status: statusCode,
          statusText: statusText,
          errorMessage,
          errorObject: error,
          responseText: errorText ? errorText.substring(0, 500) : '(empty)',
          responseHeaders: Object.fromEntries(response.headers.entries())
        });
        throw new Error(errorMessage);
      }

      return response.json();
    } catch (error: any) {
      // Handle network errors (backend not running, CORS, etc.)
      if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
        // Only log in development mode to reduce console noise
        if (process.env.NODE_ENV === 'development') {
          console.warn(`Backend server may not be running at ${this.baseUrl}`);
        }
        throw new Error(
          `Unable to connect to the server. Please ensure the backend is running at ${this.baseUrl}`
        );
      }
      // Only log non-network errors in development
      if (process.env.NODE_ENV === 'development') {
        console.error(`API request failed for ${endpoint}:`, error);
      }
      throw error;
    }
  }

  // Get reviews for a product (public endpoint)
  async getProductReviews(productId: string, params?: {
    page?: number;
    limit?: number;
    sort?: 'newest' | 'oldest' | 'highest' | 'lowest' | 'helpful';
  }) {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    if (params?.sort) searchParams.append('sort', params.sort);

    const queryString = searchParams.toString();
    const endpoint = queryString 
      ? `/reviews/product/${productId}?${queryString}` 
      : `/reviews/product/${productId}`;
    
    return this.request(endpoint);
  }

  // Create a review
  async createReview(data: {
    productId: string;
    orderId?: string;
    rating: number;
    title?: string;
    comment: string;
  }) {
    return this.reviewRequest('/reviews', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Check if user can review a product
  async checkCanReview(productId: string) {
    return this.reviewRequest(`/reviews/check/${productId}`);
  }

  // Get user reviews
  async getUserReviews(userId?: string) {
    const endpoint = userId ? `/reviews/user/${userId}` : '/reviews/user';
    return this.reviewRequest(endpoint);
  }

  // Update a review
  async updateReview(reviewId: string, data: {
    rating?: number;
    title?: string;
    comment?: string;
  }) {
    return this.reviewRequest(`/reviews/${reviewId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Delete a review
  async deleteReview(reviewId: string) {
    return this.reviewRequest(`/reviews/${reviewId}`, {
      method: 'DELETE',
    });
  }

  // Recommendation methods
  async getRelatedProducts(productId: string, limit?: number): Promise<ProductsResponse> {
    const searchParams = new URLSearchParams();
    searchParams.append('productId', productId);
    if (limit) searchParams.append('limit', limit.toString());
    
    const response = await this.request<ProductsResponse>(`/recommendations/related?${searchParams.toString()}`);
    return {
      ...response,
      products: response.products.map(product => this.processProductImages(product))
    };
  }

  async getFrequentlyBoughtTogether(productId: string, limit?: number): Promise<ProductsResponse> {
    const searchParams = new URLSearchParams();
    searchParams.append('productId', productId);
    if (limit) searchParams.append('limit', limit.toString());
    
    const response = await this.request<ProductsResponse>(`/recommendations/frequently-bought-together?${searchParams.toString()}`);
    return {
      ...response,
      products: response.products.map(product => this.processProductImages(product))
    };
  }

  async getRecommendedForYou(userId: string, limit?: number): Promise<ProductsResponse> {
    const searchParams = new URLSearchParams();
    searchParams.append('userId', userId);
    if (limit) searchParams.append('limit', limit.toString());
    
    const response = await this.reviewRequest<ProductsResponse>(`/recommendations/recommended-for-you?${searchParams.toString()}`);
    return {
      ...response,
      products: response.products.map(product => this.processProductImages(product))
    };
  }

  async getPeopleAlsoViewed(productId: string, limit?: number): Promise<ProductsResponse> {
    const searchParams = new URLSearchParams();
    searchParams.append('productId', productId);
    if (limit) searchParams.append('limit', limit.toString());
    
    const response = await this.request<ProductsResponse>(`/recommendations/people-also-viewed?${searchParams.toString()}`);
    return {
      ...response,
      products: response.products.map(product => this.processProductImages(product))
    };
  }

  // Return/Refund methods
  async createReturnRequest(data: {
    orderId: string;
    items: Array<{
      productId: string;
      quantity: number;
      reason: string;
      selectedSize?: string;
    }>;
    reason: string;
    reasonDetails?: string;
  }) {
    console.log('Creating return request with data:', JSON.stringify(data, null, 2));
    try {
      const result = await this.reviewRequest('/returns', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      console.log('Return request created successfully:', result);
      return result;
    } catch (error: any) {
      console.error('Error creating return request:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      throw error;
    }
  }

  async getUserReturns() {
    return this.reviewRequest('/returns/user');
  }

  async getReturnRequest(returnId: string) {
    return this.reviewRequest(`/returns/${returnId}`);
  }

  async cancelReturn(returnId: string) {
    return this.reviewRequest(`/returns/${returnId}/cancel`, {
      method: 'PUT',
    });
  }

  // Order methods
  async getUserOrders() {
    return this.reviewRequest('/payment/orders');
  }

  async getOrder(orderId: string) {
    return this.reviewRequest(`/payment/orders/${orderId}`);
  }
}

export const apiClient = new ApiClient(API_BASE_URL, BACKEND_BASE_URL);
