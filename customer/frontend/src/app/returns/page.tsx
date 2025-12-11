'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { apiClient } from '@/lib/api';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const BACKEND_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

interface ReturnItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  reason: string;
  selectedSize?: string;
}

interface Return {
  _id: string;
  orderId: string;
  orderNumber: string;
  returnNumber: string;
  items: ReturnItem[];
  reason: string;
  reasonDetails?: string;
  status: string;
  refundAmount: number;
  refundId?: string;
  rejectionReason?: string;
  requestedAt: string;
  approvedAt?: string;
  rejectedAt?: string;
  refundedAt?: string;
  createdAt: string;
}

const resolveImageUrl = (url?: string) => {
  if (!url) return undefined;
  if (url.startsWith('http')) return url;
  if (url.startsWith('/')) return `${BACKEND_BASE_URL}${url}`;
  return `${BACKEND_BASE_URL}/${url}`;
};

export default function ReturnsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [returns, setReturns] = useState<Return[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelModal, setCancelModal] = useState<{ returnId: string; open: boolean }>({ returnId: '', open: false });
  const [cancelling, setCancelling] = useState(false);
  const hasLoadedOnce = useRef(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login?redirect=/returns');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;

    let isMounted = true;

    const loadReturns = async () => {
      if (!user || !isMounted) return;

      try {
        setLoading(true);
        setError(null);
        
        const response = await apiClient.getUserReturns();
        setReturns(response.returns || []);
      } catch (err: any) {
        if (!isMounted) return;
        console.error('Error fetching returns:', err);
        setError(err.message || 'Failed to load return requests. Please try again.');
      } finally {
        if (isMounted) {
          setLoading(false);
          hasLoadedOnce.current = true;
        }
      }
    };

    loadReturns();
  }, [user]);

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
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'refunded':
        return 'bg-blue-100 text-blue-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleCancelReturn = async () => {
    setCancelling(true);
    try {
      await apiClient.cancelReturn(cancelModal.returnId);
      setReturns(returns.map(r => r._id === cancelModal.returnId ? { ...r, status: 'cancelled' } : r));
      setCancelModal({ returnId: '', open: false });
    } catch (err: any) {
      alert(err.message || 'Failed to cancel return request');
    } finally {
      setCancelling(false);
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
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-6xl mx-auto px-6">
        <div className="mb-8">
          <h1 className="text-4xl font-serif font-semibold text-gray-900 mb-3">My Returns</h1>
          <p className="text-gray-600">Track your return requests and refund status</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {returns.length === 0 && !loading && (
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
            <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m5 14h3a2 2 0 002-2v-4a2 2 0 00-2-2h-3m-6 0a2 2 0 01-2-2V6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2h-6z" />
              </svg>
            </div>
            <h2 className="text-2xl font-serif font-semibold text-gray-900 mb-4">No return requests</h2>
            <p className="text-gray-600 mb-8">
              You haven&apos;t requested any returns yet.
            </p>
            <Link href="/orders">
              <Button className="gradient-button text-white rounded-full px-8 py-3">
                View Orders
              </Button>
            </Link>
          </div>
        )}

        {returns.length > 0 && (
          <div className="space-y-6">
            {returns.map((returnRequest) => (
              <div key={returnRequest._id} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between mb-6 pb-6 border-b border-gray-200">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      Return #{returnRequest.returnNumber}
                    </h3>
                    <p className="text-sm text-gray-600">
                      Order #{returnRequest.orderNumber} • Requested on {formatDate(returnRequest.requestedAt)}
                    </p>
                    {returnRequest.refundedAt && (
                      <p className="text-sm text-green-600 mt-1">
                        Refunded on {formatDate(returnRequest.refundedAt)}
                      </p>
                    )}
                    {returnRequest.status === 'rejected' && returnRequest.rejectedAt && (
                      <div className="mt-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-start gap-2">
                          <svg className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <div>
                            <p className="text-sm font-semibold text-red-800 mb-1">
                              Return Request Rejected
                            </p>
                            {returnRequest.rejectionReason && (
                              <p className="text-sm text-red-700">
                                {returnRequest.rejectionReason}
                              </p>
                            )}
                            <p className="text-xs text-red-600 mt-1">
                              Rejected on {formatDate(returnRequest.rejectedAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="mt-3 sm:mt-0 flex flex-col sm:items-end gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(returnRequest.status)}`}>
                      {returnRequest.status.charAt(0).toUpperCase() + returnRequest.status.slice(1)}
                    </span>
                    <span className="text-lg font-semibold text-gray-900">
                      Refund: ${returnRequest.refundAmount.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="space-y-4 mb-6">
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Return Reason:</h4>
                    <p className="text-sm text-gray-600 capitalize">{returnRequest.reason.replace('_', ' ')}</p>
                    {returnRequest.reasonDetails && (
                      <p className="text-sm text-gray-600 mt-1">{returnRequest.reasonDetails}</p>
                    )}
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Items to Return:</h4>
                    <div className="space-y-2">
                      {returnRequest.items.map((item, index) => (
                        <div key={index} className="flex items-center gap-3 text-sm">
                          <span className="text-gray-600">
                            {item.productName}
                            {item.selectedSize && ` (Size: ${item.selectedSize})`}
                          </span>
                          <span className="text-gray-500">× {item.quantity}</span>
                          <span className="text-gray-500">•</span>
                          <span className="text-gray-500 capitalize">{item.reason.replace('_', ' ')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-6 border-t border-gray-200">
                  <Link href={`/orders/${returnRequest.orderId}`}>
                    <Button variant="outline" className="rounded-full border-gray-300">
                      View Original Order
                    </Button>
                  </Link>
                  {returnRequest.status === 'pending' && (
                    <Button
                      variant="outline"
                      onClick={() => setCancelModal({ returnId: returnRequest._id, open: true })}
                      className="rounded-full border-red-300 text-red-600 hover:bg-red-50"
                    >
                      Cancel Return
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Cancel Return Modal */}
        {cancelModal.open && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md bg-white">
              <CardHeader className="bg-white">
                <CardTitle className="text-gray-900">Cancel Return Request</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 bg-white">
                <div className="text-sm text-gray-600">
                  <p className="mb-2">Are you sure you want to cancel this return request?</p>
                  <p className="text-gray-500">This action cannot be undone. You will need to submit a new return request if needed.</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => setCancelModal({ returnId: '', open: false })}
                    variant="outline"
                    className="flex-1 bg-white"
                    disabled={cancelling}
                  >
                    Keep Return Request
                  </Button>
                  <Button
                    onClick={handleCancelReturn}
                    disabled={cancelling}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                  >
                    {cancelling ? 'Cancelling...' : 'Cancel Return'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
