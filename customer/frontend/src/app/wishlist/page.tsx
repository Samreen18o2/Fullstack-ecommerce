'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import { getProductSizeOptions } from '@/lib/product-utils';

export default function WishlistPage() {
  const { wishlistItems, toggleWishlist, addToCart, isInCart } = useCart();

  if (wishlistItems.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="w-24 h-24 rounded-full bg-white shadow-md flex items-center justify-center mx-auto mb-6">
            <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 20.25l-1.45-1.32C5.4 14.4 2 11.36 2 7.5 2 5 4 3 6.5 3c1.74 0 3.41.81 4.5 2.09C12.09 3.81 13.76 3 15.5 3 18 3 20 5 20 7.5c0 3.86-3.4 6.9-8.55 11.43L12 20.25z" />
            </svg>
          </div>
          <h1 className="text-3xl font-serif font-semibold text-gray-900 mb-4">Your wishlist is empty</h1>
          <p className="text-gray-600 mb-8">
            Save items you love to keep track of them. Add products to your wishlist from any product page.
          </p>
          <Link href="/products">
            <Button className="gradient-button text-white rounded-full px-8 py-3">
              Explore Products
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
          <h1 className="text-4xl font-serif font-semibold text-gray-900 mb-3">Your Wishlist</h1>
          <p className="text-gray-600">All the pieces you have your eye on</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {wishlistItems.map((product) => {
            const sizeOptions = getProductSizeOptions(product);
            const defaultSize = sizeOptions[0];
            const inCart = isInCart(product._id, defaultSize);

            return (
              <div
                key={`${product._id}-${defaultSize || 'default'}`}
                className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-sm flex gap-4"
              >
                <div className="relative w-32 h-32 rounded-xl overflow-hidden bg-gray-50 flex-shrink-0">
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
                    {sizeOptions.length > 0 && (
                      <p className="text-sm text-gray-500">Sizes: {sizeOptions.join(', ')}</p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3">
                    <p className="text-xl font-semibold text-gray-900">${product.price.toFixed(2)}</p>
                    <div className="flex-1 flex flex-col sm:flex-row gap-3">
                      <Button
                        className="flex-1 gradient-button text-white rounded-full"
                        disabled={product.stock === 0}
                        onClick={() => addToCart(product, 1, defaultSize)}
                      >
                        {product.stock === 0 ? 'Out of Stock' : inCart ? 'In Cart' : 'Add to Cart'}
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => toggleWishlist(product)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

