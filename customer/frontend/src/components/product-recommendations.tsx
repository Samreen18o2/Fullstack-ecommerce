'use client';

import React, { useState, useEffect } from 'react';
import { Product } from '@/types/product';
import { ProductCard } from './product-card';
import { apiClient } from '@/lib/api';

interface ProductRecommendationsProps {
  title: string;
  productId?: string;
  userId?: string;
  type: 'related' | 'frequently-bought-together' | 'recommended-for-you' | 'people-also-viewed';
  limit?: number;
  className?: string;
}

export const ProductRecommendations: React.FC<ProductRecommendationsProps> = ({
  title,
  productId,
  userId,
  type,
  limit = 8,
  className = ''
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRecommendations = async () => {
      if (!productId && type !== 'recommended-for-you') {
        setLoading(false);
        return;
      }

      if (type === 'recommended-for-you' && !userId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        let response;
        switch (type) {
          case 'related':
            response = await apiClient.getRelatedProducts(productId!, limit);
            break;
          case 'frequently-bought-together':
            response = await apiClient.getFrequentlyBoughtTogether(productId!, limit);
            break;
          case 'recommended-for-you':
            response = await apiClient.getRecommendedForYou(userId!, limit);
            break;
          case 'people-also-viewed':
            response = await apiClient.getPeopleAlsoViewed(productId!, limit);
            break;
          default:
            throw new Error('Invalid recommendation type');
        }

        setProducts(response.products || []);
      } catch (err: any) {
        console.error(`Error fetching ${type} recommendations:`, err);
        setError(err.message || 'Failed to load recommendations');
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchRecommendations();
  }, [productId, userId, type, limit]);

  if (loading) {
    return (
      <div className={`${className}`}>
        <h2 className="text-2xl font-serif font-semibold text-gray-900 mb-6">{title}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-gray-200 aspect-square rounded-lg mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || products.length === 0) {
    return null; // Don't show section if no recommendations
  }

  return (
    <div className={`${className}`}>
      <h2 className="text-2xl font-serif font-semibold text-gray-900 mb-6">{title}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {products.map((product) => (
          <ProductCard key={product._id} product={product} />
        ))}
      </div>
    </div>
  );
};

