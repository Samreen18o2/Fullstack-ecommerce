import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Product } from '@/types/product';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { useCart } from '@/contexts/CartContext';
import { useCompare } from '@/contexts/CompareContext';
import { getProductSizeOptions } from '@/lib/product-utils';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const { addToCart, toggleWishlist, isInWishlist, isInCart } = useCart();
  const { addToCompare, isInCompare, removeFromCompare } = useCompare();
  const isOutOfStock = product.stock === 0;
  const sizeOptions = getProductSizeOptions(product);
  const defaultSize = sizeOptions[0];
  const wishlistActive = isInWishlist(product._id);
  const cartActive = isInCart(product._id, defaultSize);
  const compareActive = isInCompare(product._id);

  const goToNextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => 
      prev === product.images.length - 1 ? 0 : prev + 1
    );
  };

  const goToPreviousImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => 
      prev === 0 ? product.images.length - 1 : prev - 1
    );
  };

  return (
    <Card className="group hover-lift overflow-hidden bg-white border-0 soft-shadow flex flex-col h-full">
      <Link href={`/products/${product._id}`}>
        <div className="relative aspect-square overflow-hidden">
          {product.images.length > 0 ? (
            <Image
              src={product.images[currentImageIndex].url}
              alt={product.images[currentImageIndex].alt || product.name}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full bg-gray-50 flex items-center justify-center">
              <span className="text-gray-400 text-sm font-light">No Image</span>
            </div>
          )}

          <div className="absolute top-3 right-3 flex flex-col gap-2">
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleWishlist(product);
              }}
              aria-label={wishlistActive ? 'Remove from wishlist' : 'Add to wishlist'}
              aria-pressed={wishlistActive}
              className="bg-white/90 hover:bg-white p-2 rounded-full shadow-md transition-all duration-300 focus:outline-none"
            >
              <svg
                className={`w-5 h-5 transition-colors ${wishlistActive ? 'text-rose-500' : 'text-gray-600'}`}
                fill={wishlistActive ? 'currentColor' : 'none'}
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 20.25l-1.45-1.32C5.4 14.4 2 11.36 2 7.5 2 5 4 3 6.5 3c1.74 0 3.41.81 4.5 2.09C12.09 3.81 13.76 3 15.5 3 18 3 20 5 20 7.5c0 3.86-3.4 6.9-8.55 11.43L12 20.25z" />
              </svg>
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (compareActive) {
                  removeFromCompare(product._id);
                } else {
                  addToCompare(product);
                }
              }}
              aria-label={compareActive ? 'Remove from compare' : 'Add to compare'}
              aria-pressed={compareActive}
              className="bg-white/90 hover:bg-white p-2 rounded-full shadow-md transition-all duration-300 focus:outline-none"
            >
              <svg
                className={`w-5 h-5 transition-colors ${compareActive ? 'text-blue-600' : 'text-gray-600'}`}
                fill={compareActive ? 'currentColor' : 'none'}
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </button>
          </div>

          {/* Image Navigation - Only show if more than 1 image */}
          {product.images.length > 1 && (
            <>
              <button
                onClick={goToPreviousImage}
                className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white shadow-lg p-2 rounded-full transition-all duration-300 opacity-0 group-hover:opacity-100 focus:outline-none"
                aria-label="Previous image"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              
              <button
                onClick={goToNextImage}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white shadow-lg p-2 rounded-full transition-all duration-300 opacity-0 group-hover:opacity-100 focus:outline-none"
                aria-label="Next image"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5l7 7-7 7" />
                </svg>
              </button>
              
              {/* Image Indicators */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                {product.images.map((_, index) => (
                  <button
                    key={index}
                    className={`w-2 h-2 rounded-full transition-all duration-300 focus:outline-none ${
                      index === currentImageIndex 
                        ? 'bg-white shadow-md' 
                        : 'bg-white/60'
                    }`}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setCurrentImageIndex(index);
                    }}
                  />
                ))}
              </div>
            </>
          )}
          
          {isOutOfStock && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <span className="text-white font-medium text-sm">Out of Stock</span>
            </div>
          )}
        </div>
      </Link>
      
      <CardContent className="p-6 flex flex-col flex-1">
        <div className="space-y-4 flex-1 flex flex-col">
          <div className="flex items-start justify-between">
            <h3 className="font-serif font-medium text-lg text-gray-900 line-clamp-2 leading-tight">
              {product.name}
            </h3>
            <span className="text-xl font-serif font-medium text-gray-900 ml-4">
              ${product.price.toFixed(2)}
            </span>
          </div>
          
          {product.brand && (
            <p className="text-sm text-gray-500 uppercase tracking-wide font-light">{product.brand}</p>
          )}
          
          <div className="flex items-center justify-between text-xs text-gray-500 uppercase tracking-wide">
            <span>{product.category}</span>
            <span>{product.stock} in stock</span>
          </div>

          {sizeOptions.length > 1 && (
            <p className="text-xs text-gray-500 uppercase tracking-wide">
              Sizes: {sizeOptions.join(', ')}
            </p>
          )}
          
          {product.description && (
            <p className="text-sm text-gray-600 line-clamp-2 font-light leading-relaxed">
              {product.description}
            </p>
          )}
          
          {/* Spacer to push buttons to bottom */}
          <div className="flex-1 min-h-[20px]"></div>
          
          <div className="flex gap-3 pt-2 mt-auto">
            <Button
              className="flex-1 gradient-button text-white rounded-full font-medium"
              disabled={isOutOfStock}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                addToCart(product, 1, defaultSize);
              }}
            >
              {isOutOfStock ? 'Out of Stock' : cartActive ? 'Added' : 'Add to Cart'}
            </Button>
            <Link href={`/products/${product._id}`}>
              <Button
                variant="outline"
                className="border-gray-300 text-gray-700 hover:bg-gray-50 rounded-full font-medium"
              >
                View
              </Button>
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
