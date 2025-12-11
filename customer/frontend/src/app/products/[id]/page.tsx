'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Product } from '@/types/product';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ProductImageCarousel } from '@/components/product-image-carousel';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useCompare } from '@/contexts/CompareContext';
import { useRecentlyViewed } from '@/contexts/RecentlyViewedContext';
import { getProductSizeOptions } from '@/lib/product-utils';
import { ReviewsList } from '@/components/review/ReviewsList';
import { ReviewForm } from '@/components/review/ReviewForm';
import { ProductRecommendations } from '@/components/product-recommendations';

export default function ProductDetailPage() {
  const params = useParams();
  const productId = params.id as string;

  const { addToCart, toggleWishlist, isInWishlist, isInCart } = useCart();
  const { user } = useAuth();
  const { addToCompare, isInCompare, removeFromCompare } = useCompare();
  const { addToRecentlyViewed } = useRecentlyViewed();
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string | undefined>(undefined);
  const [sizeWarning, setSizeWarning] = useState<string | null>(null);
  
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [canReview, setCanReview] = useState<boolean | null>(null);
  const [reviewKey, setReviewKey] = useState(0); // Force re-render of reviews

  useEffect(() => {
    const fetchProduct = async () => {
      if (!productId || productId.trim() === '') {
        setError('Invalid product ID');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        
        const productData = await apiClient.getProduct(productId);
        setProduct(productData);
        // Track product view
        if (productData) {
          addToRecentlyViewed(productData);
        }
      } catch (err: any) {
        const errorMessage = err?.message || 'Failed to fetch product details. Please try again.';
        setError(errorMessage);
        console.error('Error fetching product:', err);
        console.error('Product ID:', productId);
      } finally {
        setLoading(false);
      }
    };

    if (productId) {
      fetchProduct();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  useEffect(() => {
    if (!product) return;
    const sizes = getProductSizeOptions(product);
    setSelectedSize(sizes[0]);
  }, [product]);

  // Check if user can review this product
  useEffect(() => {
    const checkReviewEligibility = async () => {
      if (!user || !productId) {
        setCanReview(null);
        return;
      }

      try {
        const response: any = await apiClient.checkCanReview(productId);
        setCanReview(response.canReview);
      } catch (err) {
        console.error('Error checking review eligibility:', err);
        setCanReview(null);
      }
    };

    checkReviewEligibility();
  }, [user, productId]);

  const handleReviewSuccess = () => {
    setShowReviewForm(false);
    setCanReview(false);
    setReviewKey((prev) => prev + 1); // Force reviews list to refresh
  };

  const sizeOptions = useMemo(() => (product ? getProductSizeOptions(product) : []), [product]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading product details...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 19.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">Product not found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {error || 'The product you are looking for does not exist.'}
            </p>
            <div className="mt-6">
              <Link href="/products">
                <Button>
                  Back to Products
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isOutOfStock = product.stock === 0;
  const wishlistActive = isInWishlist(product._id);
  const compareActive = isInCompare(product._id);
  const inCart = sizeOptions.length > 0 && selectedSize
    ? isInCart(product._id, selectedSize)
    : isInCart(product._id);

  const increaseQuantity = () => {
    setQuantity(prev => Math.min(prev + 1, product.stock));
  };

  const decreaseQuantity = () => {
    setQuantity(prev => Math.max(1, prev - 1));
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    if (sizeOptions.length > 0 && !selectedSize) {
      setSizeWarning('Please select a size before adding this product to your cart.');
      return;
    }
    setSizeWarning(null);
    addToCart(product, quantity, selectedSize);
  };

  const handleToggleWishlist = () => {
    toggleWishlist(product);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="mb-8">
          <ol className="flex items-center space-x-2 text-sm text-gray-500">
            <li>
              <Link href="/" className="hover:text-blue-600">
                Home
              </Link>
            </li>
            <li>/</li>
            <li>
              <Link href="/products" className="hover:text-blue-600">
                Products
              </Link>
            </li>
            <li>/</li>
            <li className="text-gray-900 font-medium">{product.name}</li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Product Images */}
          <div>
            <ProductImageCarousel 
              images={product.images} 
              productName={product.name} 
            />
          </div>

          {/* Product Details */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h1 className="text-3xl font-bold text-gray-900">{product.name}</h1>
                <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                  {product.category}
                </span>
              </div>
              
              {product.brand && (
                <p className="text-lg text-gray-600 mb-4">by {product.brand}</p>
              )}
              
              <div className="flex items-center space-x-4 mb-4">
                <span className="text-4xl font-bold text-gray-900">
                  ${product.price.toFixed(2)}
                </span>
                <span className={`text-sm ${isOutOfStock ? 'text-red-600' : 'text-green-600'}`}>
                  {isOutOfStock ? 'Out of Stock' : `${product.stock} in stock`}
                </span>
              </div>
            </div>

            {/* Product Description */}
            {product.description && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Description</h3>
                <p className="text-gray-600 leading-relaxed">{product.description}</p>
              </div>
            )}

            {/* Product Specifications */}
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Product Details</h3>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {product.size && (
                    <>
                      <dt className="text-sm font-medium text-gray-500">Size</dt>
                      <dd className="text-sm text-gray-900">{product.size}</dd>
                    </>
                  )}
                  {product.color && (
                    <>
                      <dt className="text-sm font-medium text-gray-500">Color</dt>
                      <dd className="text-sm text-gray-900">{product.color}</dd>
                    </>
                  )}
                  {product.material && (
                    <>
                      <dt className="text-sm font-medium text-gray-500">Material</dt>
                      <dd className="text-sm text-gray-900">{product.material}</dd>
                    </>
                  )}
                  <dt className="text-sm font-medium text-gray-500">Category</dt>
                  <dd className="text-sm text-gray-900">{product.category}</dd>
                </dl>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="space-y-6">
              {sizeOptions.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Size</span>
                    {selectedSize && (
                      <span className="text-xs text-gray-500">Selected: {selectedSize}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {sizeOptions.map((option) => {
                      const active = option === selectedSize;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => {
                            setSelectedSize(option);
                            setSizeWarning(null);
                          }}
                          className={`px-4 py-2 rounded-full border text-sm font-medium transition ${
                            active
                              ? 'border-gray-900 bg-gray-900 text-white'
                              : 'border-gray-200 text-gray-700 hover:border-gray-400'
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-gray-700">Quantity</span>
                <div className="flex items-center border border-gray-200 rounded-full overflow-hidden">
                  <button
                    onClick={decreaseQuantity}
                    className="px-4 py-2 text-gray-600 hover:bg-gray-50"
                    aria-label="Decrease quantity"
                  >
                    -
                  </button>
                  <span className="px-6 py-2 text-gray-900 font-medium">{quantity}</span>
                  <button
                    onClick={increaseQuantity}
                    className="px-4 py-2 text-gray-600 hover:bg-gray-50"
                    aria-label="Increase quantity"
                    disabled={quantity >= product.stock}
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Button
                  size="lg"
                  className="flex-1 gradient-button text-white rounded-full"
                  disabled={isOutOfStock || (sizeOptions.length > 0 && !selectedSize)}
                  onClick={handleAddToCart}
                >
                  {isOutOfStock
                    ? 'Out of Stock'
                    : sizeOptions.length > 0 && !selectedSize
                      ? 'Select Size'
                      : inCart
                        ? 'Added to Cart'
                        : 'Add to Cart'}
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className={`flex-1 rounded-full ${
                    wishlistActive ? 'gradient-button text-white border-transparent' : ''
                  }`}
                  onClick={handleToggleWishlist}
                >
                  {wishlistActive ? 'Remove from Wishlist' : 'Add to Wishlist'}
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className={`rounded-full ${
                    compareActive ? 'bg-blue-50 border-blue-500 text-blue-700' : ''
                  }`}
                  onClick={() => {
                    if (compareActive) {
                      removeFromCompare(product._id);
                    } else {
                      addToCompare(product);
                    }
                  }}
                >
                  {compareActive ? (
                    <span className="flex items-center gap-2">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      In Compare
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      Compare
                    </span>
                  )}
                </Button>
              </div>

              {sizeWarning && (
                <p className="text-sm text-rose-500">{sizeWarning}</p>
              )}
            </div>

            {/* Additional Info */}
            <div className="border-t pt-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-gray-600">
                <div className="flex items-center">
                  <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Free shipping on orders over $50
                </div>
                <div className="flex items-center">
                  <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  30-day return policy
                </div>
                <div className="flex items-center">
                  <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Secure payment
                </div>
                <div className="flex items-center">
                  <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Customer support
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <div className="mt-16 border-t pt-12">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-serif font-semibold text-gray-900">Customer Reviews</h2>
            {user && canReview && !showReviewForm && (
              <Button
                onClick={() => setShowReviewForm(true)}
                className="gradient-button text-white rounded-full"
              >
                Write a Review
              </Button>
            )}
            {!user && (
              <Link href={`/auth/login?redirect=/products/${productId}`}>
                <Button variant="outline" className="rounded-full">
                  Login to Review
                </Button>
              </Link>
            )}
          </div>

          {showReviewForm && user && (
            <Card className="mb-8">
              <CardContent className="p-6">
                <div className="mb-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">Write a Review</h3>
                  <p className="text-gray-600">Share your experience with this product</p>
                </div>
                <ReviewForm
                  productId={productId}
                  onSuccess={handleReviewSuccess}
                  onCancel={() => setShowReviewForm(false)}
                />
              </CardContent>
            </Card>
          )}

          <ReviewsList key={reviewKey} productId={productId} />
        </div>

        {/* Product Recommendations */}
        <div className="mt-16 border-t pt-12 space-y-16">
          {/* Related Products */}
          <ProductRecommendations
            title="Related Products"
            productId={productId}
            type="related"
            limit={8}
          />

          {/* Frequently Bought Together */}
          <ProductRecommendations
            title="Frequently Bought Together"
            productId={productId}
            type="frequently-bought-together"
            limit={6}
          />

          {/* People Also Viewed */}
          <ProductRecommendations
            title="People Also Viewed"
            productId={productId}
            type="people-also-viewed"
            limit={8}
          />

          {/* Recommended For You - Only show if user is logged in */}
          {user && (
            <ProductRecommendations
              title="Recommended For You"
              userId={user.id}
              type="recommended-for-you"
              limit={8}
            />
          )}
        </div>
      </div>
    </div>
  );
}
