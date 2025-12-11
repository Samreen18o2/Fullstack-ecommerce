'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';

export default function CartPage() {
  const { cartItems, removeFromCart, updateCartQuantity, clearCart } = useCart();
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const subtotal = cartItems.reduce((total, item) => total + item.product.price * item.quantity, 0);

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="w-24 h-24 rounded-full bg-white shadow-md flex items-center justify-center mx-auto mb-6">
            <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13l-1.35 4.05A1 1 0 006.6 19h10.55M7 13L5.4 5M16 19a2 2 0 100 4 2 2 0 000-4zm-8 0a2 2 0 100 4 2 2 0 000-4z" />
            </svg>
          </div>
          <h1 className="text-3xl font-serif font-semibold text-gray-900 mb-4">Your cart is empty</h1>
          <p className="text-gray-600 mb-8">
            Looks like you haven&apos;t added anything to your cart yet. Browse our collection to discover something you love.
          </p>
          <Link href="/products">
            <Button className="gradient-button text-white rounded-full px-8 py-3">
              Continue Shopping
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-6xl mx-auto px-6">
        <div className="mb-12 text-center">
          <h1 className="text-4xl font-serif font-semibold text-gray-900 mb-3">Your Cart</h1>
          <p className="text-gray-600">Review your selections before checkout</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {cartItems.map(({ product, quantity, selectedSize }) => (
              <div
                key={`${product._id}-${selectedSize || 'default'}`}
                className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-sm"
              >
                <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
                  <div className="relative w-full sm:w-32 h-56 sm:h-32 rounded-xl overflow-hidden bg-gray-50">
                    {product.images?.length ? (
                      <Image
                        src={product.images[0].url}
                        alt={product.images[0].alt || product.name}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                        No Image
                      </div>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <Link href={`/products/${product._id}`} className="text-lg font-semibold text-gray-900 hover:underline">
                        {product.name}
                      </Link>
                      <p className="text-sm text-gray-500 mt-1">{product.category}</p>
                      {product.brand && <p className="text-sm text-gray-500">{product.brand}</p>}
                      {selectedSize && (
                        <p className="text-sm text-gray-500">Size: {selectedSize}</p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div className="flex items-center border border-gray-200 rounded-full overflow-hidden w-fit">
                        <button
                          onClick={() => updateCartQuantity(product._id, quantity - 1, selectedSize)}
                          className="px-3 py-2 text-gray-600 hover:bg-gray-50 focus:outline-none"
                          aria-label="Decrease quantity"
                          disabled={quantity <= 1}
                        >
                          -
                        </button>
                        <span className="px-5 py-2 text-gray-900 font-medium">{quantity}</span>
                        <button
                          onClick={() => updateCartQuantity(product._id, quantity + 1, selectedSize)}
                          className="px-3 py-2 text-gray-600 hover:bg-gray-50 focus:outline-none"
                          aria-label="Increase quantity"
                          disabled={quantity >= product.stock}
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="text-lg font-semibold text-gray-900">${(product.price * quantity).toFixed(2)}</p>
                        <p className="text-sm text-gray-500">${product.price.toFixed(2)} each</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex justify-between text-sm text-gray-500">
                  <p>{product.stock} pieces available</p>
                  <button
                    onClick={() => removeFromCart(product._id, selectedSize)}
                    className="text-rose-500 hover:text-rose-600 font-medium focus:outline-none"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}

            <div className="flex justify-between">
              <Link href="/products" className="text-gray-600 hover:text-gray-900">
                ← Continue shopping
              </Link>
              <button onClick={clearCart} className="text-sm text-gray-500 hover:text-gray-900 font-medium focus:outline-none">
                Clear cart
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm h-fit">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Order Summary</h2>
            <div className="space-y-4">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Shipping</span>
                <span className="text-green-600">Free</span>
              </div>
              <div className="flex justify-between text-gray-900 text-lg font-semibold border-t pt-4">
                <span>Total</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
            </div>

            {!user && !authLoading ? (
              <div className="space-y-4">
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-800 mb-3">
                    <strong>Login Required:</strong> Please sign in to proceed with checkout.
                  </p>
                  <div className="flex gap-2">
                    <Link href="/auth/login?redirect=/checkout" className="flex-1">
                      <Button className="w-full gradient-button text-white rounded-full py-2 text-sm">
                        Sign In to Checkout
                      </Button>
                    </Link>
                    <Link href="/auth/register?redirect=/checkout" className="flex-1">
                      <Button 
                        variant="outline" 
                        className="w-full rounded-full py-2 text-sm border-gray-300"
                      >
                        Create Account
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <Link href="/checkout" className="block">
            <Button className="w-full mt-6 gradient-button text-white rounded-full py-3">
              Proceed to Checkout
            </Button>
              </Link>
            )}
            <p className="text-xs text-gray-500 mt-4 text-center">
              Taxes calculated at checkout. This is a demo experience.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

