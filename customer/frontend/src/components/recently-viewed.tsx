'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRecentlyViewed } from '@/contexts/RecentlyViewedContext';
import { ProductCard } from './product-card';
import { Button } from './ui/button';

interface RecentlyViewedProps {
  maxItems?: number;
  showTitle?: boolean;
}

export const RecentlyViewed: React.FC<RecentlyViewedProps> = ({ 
  maxItems = 6, 
  showTitle = true 
}) => {
  const { recentlyViewed, clearRecentlyViewed } = useRecentlyViewed();
  const displayItems = recentlyViewed.slice(0, maxItems);

  if (displayItems.length === 0) {
    return null;
  }

  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {showTitle && (
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-serif font-semibold text-gray-900">
              Recently Viewed
            </h2>
            {recentlyViewed.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearRecentlyViewed}
                className="text-gray-600 hover:text-gray-900"
              >
                Clear History
              </Button>
            )}
          </div>
        )}
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {displayItems.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
};

