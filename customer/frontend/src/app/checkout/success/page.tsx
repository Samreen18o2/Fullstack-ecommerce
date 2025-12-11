'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function CheckoutSuccessPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderNumber = searchParams.get('orderNumber');
  const paymentStatusParam = (searchParams.get('paymentStatus') || 'paid').toLowerCase();
  const paymentMethod = (searchParams.get('paymentMethod') || 'online').toLowerCase();
  const [mounted, setMounted] = useState(false);

  const isCodOrder = paymentMethod === 'cod' || paymentStatusParam !== 'paid';
  const titleText = isCodOrder ? 'Order Placed!' : 'Payment Successful!';
  const descriptionText = isCodOrder
    ? 'Thank you for your order. Pay in cash when your package is delivered.'
    : 'Thank you for your order. Your payment has been processed successfully.';

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-16">
      <div className="max-w-2xl mx-auto px-6 text-center">
        <div className="bg-white rounded-2xl border border-gray-100 p-12 shadow-sm">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
            <svg
              className="w-12 h-12 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          <h1 className="text-3xl font-serif font-semibold text-gray-900 mb-4">
            {titleText}
          </h1>
          <p className="text-lg text-gray-600 mb-8">
            {descriptionText}
          </p>

          {orderNumber && (
            <div className="bg-gray-50 rounded-lg p-4 mb-8">
              <p className="text-sm text-gray-600 mb-1">Order Number</p>
              <p className="text-xl font-semibold text-gray-900">{orderNumber}</p>
            </div>
          )}

          <div className="space-y-4">
            <p className="text-gray-600">
              You will receive an email confirmation shortly with your order details.
            </p>
            {isCodOrder && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-left text-sm text-green-900">
                <p className="font-semibold mb-1">Payment Method: Cash on Delivery</p>
                <p>
                  Have the exact amount ready. Our courier will collect payment upon delivery.
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
              <Link href="/products">
                <Button className="gradient-button text-white rounded-full px-8 py-3">
                  Continue Shopping
                </Button>
              </Link>
              <Link href="/orders">
                <Button
                  variant="outline"
                  className="rounded-full px-8 py-3 border-gray-300"
                >
                  View Orders
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-8 p-6 bg-blue-50 border border-blue-200 rounded-lg text-left">
          <h3 className="font-semibold text-blue-900 mb-2">What&apos;s next?</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• You will receive an email confirmation</li>
            <li>• Your order will be processed within 1-2 business days</li>
            <li>• You will receive tracking information once your order ships</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

