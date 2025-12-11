'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useNotification } from '@/contexts/NotificationContext';
import { StripeProvider } from '@/components/payment/StripeProvider';
import { PaymentForm } from '@/components/payment/PaymentForm';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import Image from 'next/image';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function CheckoutPage() {
  const { cartItems, clearCart } = useCart();
  const { user, isLoading: authLoading, checkAuthStatus, logout } = useAuth();
  const { showToast } = useNotification();
  const router = useRouter();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPlacingCodOrder, setIsPlacingCodOrder] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cod'>('online');
  const [shippingAddress, setShippingAddress] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'United States'
  });

  // Redirect if cart is empty or user not logged in
  useEffect(() => {
    if (!authLoading) {
      if (!user || cartItems.length === 0) {
        router.push('/cart');
      }
    }
  }, [authLoading, user, cartItems.length, router]);

  // Pre-fill shipping address with user info
  useEffect(() => {
    if (user) {
      setShippingAddress(prev => ({
        ...prev,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || ''
      }));
    }
  }, [user]);

  // Calculate totals
  const subtotal = cartItems.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const shipping = 0;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setShippingAddress(prev => ({
      ...prev,
      [name]: value
    }));
  };

  useEffect(() => {
    if (paymentMethod === 'cod') {
      setClientSecret(null);
      setPaymentIntentId(null);
    }
  }, [paymentMethod]);

  const isShippingAddressValid = () => {
    const requiredFields: Array<keyof typeof shippingAddress> = [
      'firstName',
      'lastName',
      'email',
      'address',
      'city',
      'state',
      'zipCode',
      'country'
    ];
    return requiredFields.every(field => Boolean(shippingAddress[field]));
  };

  const createPaymentIntent = async () => {
    if (!user) {
      alert('Please log in to continue');
      router.push('/auth/login');
      return;
    }

    // Check if user is still valid before proceeding
    const isUserValid = await checkAuthStatus();
    if (!isUserValid) {
      alert('Your account has been deactivated. Please contact support.');
      router.push('/');
      return;
    }

    // Validate shipping address
    if (!isShippingAddressValid()) {
      alert('Please fill in all required shipping address fields');
      return;
    }

    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/payment/create-payment-intent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          items: cartItems.map(item => ({
            productId: item.product._id,
            product: item.product,
            quantity: item.quantity,
            selectedSize: item.selectedSize
          })),
          shippingAddress
        })
      });

      const data = await response.json();

      // Handle 401 - user blocked/deleted
      if (response.status === 401) {
        const errorData = await response.json().catch(() => ({}));
        const isBlocked = errorData.error?.toLowerCase().includes('deactivated') || 
                         errorData.error?.toLowerCase().includes('blocked');
        logout({
          type: isBlocked ? 'blocked' : 'deleted',
          message: errorData.error || 'Your access has been revoked'
        });
        router.push('/');
        return;
      }

      if (response.ok) {
        setClientSecret(data.clientSecret);
        setPaymentIntentId(data.paymentIntentId);
      } else {
        alert(data.error || 'Failed to initialize payment');
      }
    } catch (error) {
      console.error('Payment intent creation error:', error);
      alert('Failed to initialize payment. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const placeCodOrder = async () => {
    if (!user) {
      alert('Please log in to continue');
      router.push('/auth/login');
      return;
    }

    const isUserValid = await checkAuthStatus();
    if (!isUserValid) {
      alert('Your account has been deactivated. Please contact support.');
      router.push('/');
      return;
    }

    if (!isShippingAddressValid()) {
      alert('Please fill in all required shipping address fields');
      return;
    }

    setIsPlacingCodOrder(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/payment/cod-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          items: cartItems.map(item => ({
            productId: item.product._id,
            product: item.product,
            quantity: item.quantity,
            selectedSize: item.selectedSize
          })),
          shippingAddress
        })
      });

      const data = await response.json();

      if (response.status === 401) {
        const isBlocked = data.error?.toLowerCase().includes('deactivated') ||
          data.error?.toLowerCase().includes('blocked');
        logout({
          type: isBlocked ? 'blocked' : 'deleted',
          message: data.error || 'Your access has been revoked'
        });
        router.push('/');
        return;
      }

      if (response.ok) {
        clearCart();
        showToast(`Order #${data.order.orderNumber} placed successfully!`, 'success', 5000);
        const query = new URLSearchParams({
          orderNumber: data.order.orderNumber,
          paymentStatus: 'pending',
          paymentMethod: 'cod'
        });
        setTimeout(() => {
          window.location.href = `/checkout/success?${query.toString()}`;
        }, 1000);
      } else {
        showToast(data.error || 'Failed to place order. Please try again.', 'error');
      }
    } catch (error) {
      console.error('COD order error:', error);
      alert('Failed to place order. Please try again.');
    } finally {
      setIsPlacingCodOrder(false);
    }
  };

  const handlePaymentSuccess = async () => {
    // Verify user is still valid before completing order
    const isUserValid = await checkAuthStatus();
    if (!isUserValid) {
      logout({
        type: 'blocked',
        message: 'Your account has been deactivated'
      });
      router.push('/');
      return;
    }
    if (!paymentIntentId) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/payment/confirm-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          paymentIntentId,
          items: cartItems.map(item => ({
            productId: item.product._id,
            productName: item.product.name,
            price: item.product.price,
            quantity: item.quantity,
            selectedSize: item.selectedSize,
            imageUrl: item.product.images?.[0]?.url
          })),
          shippingAddress
        })
      });

      const data = await response.json();

      // Handle 401 - user blocked/deleted
      if (response.status === 401) {
        const errorData = await response.json().catch(() => ({}));
        const isBlocked = errorData.error?.toLowerCase().includes('deactivated') || 
                         errorData.error?.toLowerCase().includes('blocked');
        logout({
          type: isBlocked ? 'blocked' : 'deleted',
          message: errorData.error || 'Your access has been revoked'
        });
        router.push('/');
        return;
      }

      if (response.ok) {
        // Clear cart and redirect to success page
        clearCart();
        showToast(`Order #${data.order.orderNumber} placed successfully!`, 'success', 5000);
        // Use window.location for immediate redirect after successful order
        const query = new URLSearchParams({
          orderNumber: data.order.orderNumber,
          paymentStatus: 'paid',
          paymentMethod: 'online'
        });
        setTimeout(() => {
          window.location.href = `/checkout/success?${query.toString()}`;
        }, 1000);
      } else {
        const errorMessage = data.details || data.message || data.error || 'Failed to confirm order';
        console.error('Order confirmation error:', data);
        showToast(`Failed to create order: ${errorMessage}`, 'error');
      }
    } catch (error: any) {
      console.error('Order confirmation error:', error);
      const errorMessage = error?.response?.data?.error || error?.message || 'Failed to create order';
      alert(`Payment succeeded but failed to create order: ${errorMessage}`);
    }
  };

  // Show loading state
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  // Show login prompt if not authenticated
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-2xl mx-auto px-6 text-center">
          <div className="bg-white rounded-2xl border border-gray-100 p-12 shadow-sm">
            <h1 className="text-3xl font-serif font-semibold text-gray-900 mb-4">
              Login Required
            </h1>
            <p className="text-lg text-gray-600 mb-8">
              Please sign in to continue with checkout.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth/login?redirect=/checkout">
                <Button className="gradient-button text-white rounded-full px-8 py-3">
                  Sign In
                </Button>
              </Link>
              <Link href="/auth/register?redirect=/checkout">
                <Button 
                  variant="outline" 
                  className="rounded-full px-8 py-3 border-gray-300"
                >
                  Create Account
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show loading while redirecting (handled in useEffect above)
  if (!user || cartItems.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-6">
        <div className="mb-8">
          <Link href="/cart" className="text-gray-600 hover:text-gray-900 inline-flex items-center">
            ← Back to Cart
          </Link>
          <h1 className="text-4xl font-serif font-semibold text-gray-900 mt-4">Checkout</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Shipping & Payment */}
          <div className="lg:col-span-2 space-y-6">
            {/* Shipping Address */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Shipping Address</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-2">
                    First Name *
                  </label>
                  <input
                    type="text"
                    id="firstName"
                    name="firstName"
                    value={shippingAddress.firstName}
                    onChange={handleAddressChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-2">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    id="lastName"
                    name="lastName"
                    value={shippingAddress.lastName}
                    onChange={handleAddressChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                    Email *
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={shippingAddress.email}
                    onChange={handleAddressChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
                    Phone
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={shippingAddress.phone}
                    onChange={handleAddressChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-2">
                    Address *
                  </label>
                  <input
                    type="text"
                    id="address"
                    name="address"
                    value={shippingAddress.address}
                    onChange={handleAddressChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="city" className="block text-sm font-medium text-gray-700 mb-2">
                    City *
                  </label>
                  <input
                    type="text"
                    id="city"
                    name="city"
                    value={shippingAddress.city}
                    onChange={handleAddressChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="state" className="block text-sm font-medium text-gray-700 mb-2">
                    State *
                  </label>
                  <input
                    type="text"
                    id="state"
                    name="state"
                    value={shippingAddress.state}
                    onChange={handleAddressChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="zipCode" className="block text-sm font-medium text-gray-700 mb-2">
                    ZIP Code *
                  </label>
                  <input
                    type="text"
                    id="zipCode"
                    name="zipCode"
                    value={shippingAddress.zipCode}
                    onChange={handleAddressChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="country" className="block text-sm font-medium text-gray-700 mb-2">
                    Country *
                  </label>
                  <input
                    type="text"
                    id="country"
                    name="country"
                    value={shippingAddress.country}
                    onChange={handleAddressChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Payment */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Payment</h2>

              <div className="flex items-center gap-4 mb-6">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('online')}
                  className={`flex-1 rounded-lg border px-4 py-3 text-sm font-medium transition ${
                    paymentMethod === 'online'
                      ? 'border-gray-900 text-gray-900 bg-gray-50'
                      : 'border-gray-200 text-gray-600 hover:border-gray-400'
                  }`}
                >
                  Pay Online (Card)
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`flex-1 rounded-lg border px-4 py-3 text-sm font-medium transition ${
                    paymentMethod === 'cod'
                      ? 'border-gray-900 text-gray-900 bg-gray-50'
                      : 'border-gray-200 text-gray-600 hover:border-gray-400'
                  }`}
                >
                  Cash on Delivery
                </button>
              </div>
              
              {paymentMethod === 'online' ? (
                <>
                  {!clientSecret ? (
                    <button
                      onClick={createPaymentIntent}
                      disabled={isLoading}
                      className="w-full py-3 px-6 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading ? 'Initializing...' : 'Continue to Payment'}
                    </button>
                  ) : (
                    <StripeProvider
                      options={{
                        clientSecret,
                        appearance: {
                          theme: 'stripe',
                        },
                      }}
                    >
                      <PaymentForm onSuccess={handlePaymentSuccess} />
                    </StripeProvider>
                  )}

                  <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm text-yellow-800">
                      <strong>Test Mode:</strong> Use test card <code className="bg-yellow-100 px-1 rounded">4242 4242 4242 4242</code> with any future expiry date and any CVC.
                    </p>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800">
                    Pay in cash when your order is delivered. Our courier will contact you before delivery.
                  </div>
                  <button
                    onClick={placeCodOrder}
                    disabled={isPlacingCodOrder}
                    className="w-full py-3 px-6 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isPlacingCodOrder ? 'Placing Order...' : 'Place Order'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Order Summary */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm h-fit">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Order Summary</h2>
            
            <div className="space-y-4 mb-6">
              {cartItems.map(({ product, quantity, selectedSize }) => (
                <div key={`${product._id}-${selectedSize || 'default'}`} className="flex gap-4">
                  <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-gray-50 flex-shrink-0">
                    {product.images?.length ? (
                      <Image
                        src={product.images[0].url}
                        alt={product.name}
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
                    <p className="text-sm font-medium text-gray-900 truncate">{product.name}</p>
                    {selectedSize && <p className="text-xs text-gray-500">Size: {selectedSize}</p>}
                    <p className="text-xs text-gray-500">Qty: {quantity}</p>
                    <p className="text-sm font-semibold text-gray-900 mt-1">
                      ${(product.price * quantity).toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t pt-4">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Shipping</span>
                <span className="text-green-600">Free</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Tax</span>
                <span>${tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-900 text-lg font-semibold border-t pt-2">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

