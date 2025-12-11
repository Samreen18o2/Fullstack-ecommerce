'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ReviewForm } from '@/components/review/ReviewForm';
import { ReturnRequestForm } from '@/components/return/ReturnRequestForm';
import { apiClient } from '@/lib/api';

const BACKEND_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

interface OrderItem {
  productId: string;
  productName: string;
  price: number;
  quantity: number;
  selectedSize?: string;
  imageUrl?: string;
}

interface ShippingAddress {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

interface Order {
  _id: string;
  orderNumber: string;
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
  updatedAt: string;
}

const resolveImageUrl = (url?: string) => {
  if (!url) return undefined;
  if (url.startsWith('http')) {
    return url;
  }
  if (url.startsWith('/')) {
    return `${BACKEND_BASE_URL}${url}`;
  }
  return `${BACKEND_BASE_URL}/${url}`;
};

export default function OrderDetailPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const orderId = params.orderId as string;
  
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewingProductId, setReviewingProductId] = useState<string | null>(null);
  const [reviewedProducts, setReviewedProducts] = useState<Set<string>>(new Set());
  const [showReturnForm, setShowReturnForm] = useState(false);
  const [hasReturnRequest, setHasReturnRequest] = useState(false);
  const [returnRequest, setReturnRequest] = useState<any>(null);
  const hasLoadedOnce = useRef(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login?redirect=/orders');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
      if (!user || !orderId) return;

    let isMounted = true;

    const fetchOrder = async (showLoader = !hasLoadedOnce.current) => {
      if (!user || !orderId || !isMounted) return;

      try {
        if (showLoader) {
        setLoading(true);
        }
        setError(null);
        
        const data: any = await apiClient.getOrder(orderId);
        const orderData = data.order as Order;
        
        if (!isMounted) return;

        const processedOrder: Order = {
          ...orderData,
          items: (orderData.items || []).map(item => ({
            ...item,
            imageUrl: resolveImageUrl(item.imageUrl),
          })),
        };
        setOrder(processedOrder);
      } catch (err: any) {
        if (!isMounted) return;
        console.error('Error fetching order:', err);
        if (err.message?.includes('404') || err.message?.includes('not found')) {
          setError('Order not found');
        } else {
          setError(err.message || 'Failed to load order details. Please try again.');
        }
      } finally {
        if (isMounted && showLoader) {
        setLoading(false);
          hasLoadedOnce.current = true;
        }
      }
    };

    fetchOrder(true);

    return () => {
      isMounted = false;
    };
  }, [user, orderId]);

  // Check which products have been reviewed
  useEffect(() => {
    const checkReviewedProducts = async () => {
      if (!user || !order?.items) return;

      try {
        const reviewsResponse: any = await apiClient.getUserReviews(user.id);
        const reviewed = new Set<string>();
        
        reviewsResponse.reviews?.forEach((review: any) => {
          if (order.items.some((item) => item.productId === review.productId)) {
            reviewed.add(review.productId);
          }
        });
        
        setReviewedProducts(reviewed);
      } catch (err) {
        console.error('Error checking reviewed products:', err);
      }
    };

    if (order && (order.orderStatus === 'delivered' || order.orderStatus === 'shipped')) {
      checkReviewedProducts();
    }
  }, [user, order]);

  // Check if return request exists
  useEffect(() => {
    const checkReturnRequest = async () => {
      if (!user || !order?._id) return;

      try {
        const returnsResponse: any = await apiClient.getUserReturns();
        const returnForOrder = returnsResponse.returns?.find(
          (ret: any) => ret.orderId === order._id
        );
        
        if (returnForOrder) {
          setReturnRequest(returnForOrder);
          const hasReturn = returnForOrder.status === 'pending' || returnForOrder.status === 'approved';
          setHasReturnRequest(hasReturn);
        } else {
          setReturnRequest(null);
          setHasReturnRequest(false);
        }
      } catch (err) {
        console.error('Error checking return requests:', err);
      }
    };

    if (order && order.orderStatus === 'delivered') {
      checkReturnRequest();
    }
  }, [user, order]);

  const handleReviewSuccess = (productId: string) => {
    setReviewingProductId(null);
    setReviewedProducts((prev) => new Set([...prev, productId]));
  };

  const canLeaveReview = (productId: string) => {
    if (!order) return false;
    const isDelivered = order.orderStatus === 'delivered' || order.orderStatus === 'shipped';
    const notReviewed = !reviewedProducts.has(productId);
    return isDelivered && notReviewed;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'shipped':
        return 'bg-blue-100 text-blue-800';
      case 'processing':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'succeeded':
        return 'bg-green-100 text-green-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'refunded':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (authLoading || (loading && !hasLoadedOnce.current)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect
  }

  if (error && !order) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-4xl mx-auto px-6">
          <Link href="/orders" className="text-gray-600 hover:text-gray-900 inline-flex items-center mb-6">
            ← Back to Orders
          </Link>
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">Order Not Found</h2>
            <p className="text-gray-600 mb-8">{error}</p>
            <Link href="/orders">
              <Button className="gradient-button text-white rounded-full px-8 py-3">
                View All Orders
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-6">
        <Link href="/orders" className="text-gray-600 hover:text-gray-900 inline-flex items-center mb-6">
          ← Back to Orders
        </Link>

        <div className="bg-white rounded-2xl border border-gray-100 p-8 shadow-sm mb-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between mb-6 pb-6 border-b border-gray-200">
            <div>
              <h1 className="text-3xl font-serif font-semibold text-gray-900 mb-2">
                Order #{order.orderNumber}
              </h1>
              <p className="text-gray-600">Placed on {formatDate(order.createdAt)}</p>
            </div>
            <div className="mt-4 sm:mt-0 flex flex-col sm:items-end gap-2">
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.orderStatus)}`}>
                {order.orderStatus.charAt(0).toUpperCase() + order.orderStatus.slice(1)}
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getPaymentStatusColor(order.paymentStatus)}`}>
                Payment: {order.paymentStatus.charAt(0).toUpperCase() + order.paymentStatus.slice(1)}
              </span>
            </div>
          </div>

          {/* Order Items */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Order Items</h2>
            <div className="space-y-4">
              {order.items.map((item, index) => (
                <div key={index}>
                  <div className="flex gap-4 pb-4 border-b border-gray-100">
                    <div className="relative w-24 h-24 rounded-lg overflow-hidden bg-gray-50 flex-shrink-0">
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.productName}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                          No Image
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <Link href={`/products/${item.productId}`}>
                        <h3 className="font-semibold text-gray-900 hover:underline mb-1">
                          {item.productName}
                        </h3>
                      </Link>
                      {item.selectedSize && (
                        <p className="text-sm text-gray-500 mb-1">Size: {item.selectedSize}</p>
                      )}
                      <p className="text-sm text-gray-500 mb-2">Quantity: {item.quantity}</p>
                      <p className="text-lg font-semibold text-gray-900">
                        ${(item.price * item.quantity).toFixed(2)}
                      </p>
                    </div>
                    <div className="text-right flex flex-col items-end justify-between">
                      <p className="text-sm text-gray-500">${item.price.toFixed(2)} each</p>
                      {canLeaveReview(item.productId) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setReviewingProductId(item.productId)}
                          className="mt-2 rounded-full text-xs"
                        >
                          Leave a Review
                        </Button>
                      )}
                      {reviewedProducts.has(item.productId) && (
                        <span className="mt-2 px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                          Reviewed
                        </span>
                      )}
                    </div>
                  </div>
                  {reviewingProductId === item.productId && (
                    <Card className="mt-4 mb-4">
                      <CardContent className="p-6">
                        <div className="mb-4">
                          <h4 className="text-lg font-semibold text-gray-900 mb-2">
                            Review {item.productName}
                          </h4>
                          <p className="text-sm text-gray-600">Share your experience with this product</p>
                        </div>
                        <ReviewForm
                          productId={item.productId}
                          orderId={order._id}
                          onSuccess={() => handleReviewSuccess(item.productId)}
                          onCancel={() => setReviewingProductId(null)}
                        />
                      </CardContent>
                    </Card>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Order Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Shipping Address</h2>
              <div className="text-gray-600 space-y-1">
                <p className="font-medium text-gray-900">{order.shippingAddress.firstName} {order.shippingAddress.lastName}</p>
                <p>{order.shippingAddress.email}</p>
                {order.shippingAddress.phone && <p>{order.shippingAddress.phone}</p>}
                <p>{order.shippingAddress.address}</p>
                <p>{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipCode}</p>
                <p>{order.shippingAddress.country}</p>
              </div>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Order Summary</h2>
              <div className="space-y-2">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>${order.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Shipping</span>
                  <span>{order.shipping === 0 ? 'Free' : `$${order.shipping.toFixed(2)}`}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Tax</span>
                  <span>${order.tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-900 text-lg font-semibold border-t pt-2">
                  <span>Total</span>
                  <span>${order.total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Return Request Section */}
          {order.orderStatus === 'delivered' && !hasReturnRequest && (
            <div className="mt-8 pt-6 border-t border-gray-200">
              {!showReturnForm ? (
                <div className="text-center">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Need to Return Items?</h3>
                  <p className="text-gray-600 mb-4">You can request a return for items from this order.</p>
                  <Button
                    onClick={() => setShowReturnForm(true)}
                    className="gradient-button text-white rounded-full"
                  >
                    Request Return
                  </Button>
                </div>
              ) : (
                <Card>
                  <CardContent className="p-6">
                    <div className="mb-6">
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">Request Return</h3>
                      <p className="text-gray-600">Select the items you want to return and provide a reason.</p>
                    </div>
                    <ReturnRequestForm
                      orderId={order._id}
                      orderItems={order.items}
                      onSuccess={() => {
                        setShowReturnForm(false);
                        setHasReturnRequest(true);
                      }}
                      onCancel={() => setShowReturnForm(false)}
                    />
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {returnRequest && (
            <div className="mt-8 pt-6 border-t border-gray-200">
              {returnRequest.status === 'rejected' ? (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="flex-1">
                      <p className="text-red-800 font-semibold mb-1 text-sm">
                        Return Request Rejected
                      </p>
                      {returnRequest.rejectionReason && (
                        <p className="text-red-700 text-sm mb-2">
                          {returnRequest.rejectionReason}
                        </p>
                      )}
                      <p className="text-red-600 text-sm">
                        Return #{returnRequest.returnNumber} was rejected. <Link href="/returns" className="underline font-medium">View Details</Link>
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-blue-800 text-sm">
                    ✓ You have a return request for this order. <Link href="/returns" className="underline font-medium">View Return Status</Link>
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-gray-200">
            <Link href="/orders">
              <Button
                variant="outline"
                className="w-full sm:w-auto rounded-full border-gray-300"
              >
                Back to Orders
              </Button>
            </Link>
            <Link href="/products">
              <Button className="w-full sm:w-auto gradient-button text-white rounded-full">
                Continue Shopping
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

