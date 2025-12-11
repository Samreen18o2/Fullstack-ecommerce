'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCompare } from '@/contexts/CompareContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getProductSizeOptions } from '@/lib/product-utils';

export default function ComparePage() {
  const { compareItems, removeFromCompare, clearCompare } = useCompare();

  if (compareItems.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="bg-white rounded-2xl border border-gray-100 p-12 shadow-sm">
            <svg
              className="mx-auto h-16 w-16 text-gray-400 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <h1 className="text-3xl font-serif font-semibold text-gray-900 mb-4">
              No Products to Compare
            </h1>
            <p className="text-lg text-gray-600 mb-8">
              Add products to compare their features, prices, and specifications.
            </p>
            <Link href="/products">
              <Button className="gradient-button text-white rounded-full px-8 py-3">
                Browse Products
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const allAttributes = new Set<string>();
  compareItems.forEach(product => {
    if (product.brand) allAttributes.add('brand');
    if (product.category) allAttributes.add('category');
    if (product.size) allAttributes.add('size');
    if (product.color) allAttributes.add('color');
    if (product.material) allAttributes.add('material');
    if (product.description) allAttributes.add('description');
  });

  const attributes = Array.from(allAttributes);

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-serif font-semibold text-gray-900 mb-2">
              Compare Products
            </h1>
            <p className="text-gray-600">
              Compare {compareItems.length} product{compareItems.length !== 1 ? 's' : ''}
            </p>
          </div>
          <Button
            variant="outline"
            onClick={clearCompare}
            className="rounded-full"
          >
            Clear All
          </Button>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 w-48">
                    Product
                  </th>
                  {compareItems.map((product) => (
                    <th
                      key={product._id}
                      className="px-6 py-4 text-center text-sm font-semibold text-gray-900 min-w-[200px]"
                    >
                      <div className="flex flex-col items-center">
                        <button
                          onClick={() => removeFromCompare(product._id)}
                          className="ml-auto mb-2 text-gray-400 hover:text-gray-600 transition-colors"
                          aria-label="Remove from compare"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                        <Link href={`/products/${product._id}`}>
                          <div className="relative w-32 h-32 mb-3 rounded-lg overflow-hidden bg-gray-50">
                            {product.images?.length > 0 ? (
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
                        </Link>
                        <Link href={`/products/${product._id}`}>
                          <h3 className="font-medium text-gray-900 mb-2 hover:text-gray-600 transition-colors">
                            {product.name}
                          </h3>
                        </Link>
                        <p className="text-2xl font-bold text-gray-900 mb-4">
                          ${product.price.toFixed(2)}
                        </p>
                        <Link href={`/products/${product._id}`}>
                          <Button
                            size="sm"
                            className="gradient-button text-white rounded-full"
                          >
                            View Details
                          </Button>
                        </Link>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="px-6 py-4 text-sm font-medium text-gray-700">Price</td>
                  {compareItems.map((product) => (
                    <td key={product._id} className="px-6 py-4 text-center text-sm text-gray-900">
                      ${product.price.toFixed(2)}
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="px-6 py-4 text-sm font-medium text-gray-700">Stock</td>
                  {compareItems.map((product) => (
                    <td key={product._id} className="px-6 py-4 text-center text-sm text-gray-900">
                      <span
                        className={`${
                          product.stock > 0 ? 'text-green-600' : 'text-red-600'
                        } font-medium`}
                      >
                        {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                      </span>
                    </td>
                  ))}
                </tr>
                {attributes.includes('category') && (
                  <tr className="border-b border-gray-100">
                    <td className="px-6 py-4 text-sm font-medium text-gray-700">Category</td>
                    {compareItems.map((product) => (
                      <td key={product._id} className="px-6 py-4 text-center text-sm text-gray-900">
                        {product.category || '-'}
                      </td>
                    ))}
                  </tr>
                )}
                {attributes.includes('brand') && (
                  <tr className="border-b border-gray-100">
                    <td className="px-6 py-4 text-sm font-medium text-gray-700">Brand</td>
                    {compareItems.map((product) => (
                      <td key={product._id} className="px-6 py-4 text-center text-sm text-gray-900">
                        {product.brand || '-'}
                      </td>
                    ))}
                  </tr>
                )}
                {attributes.includes('size') && (
                  <tr className="border-b border-gray-100">
                    <td className="px-6 py-4 text-sm font-medium text-gray-700">Size</td>
                    {compareItems.map((product) => {
                      const sizes = getProductSizeOptions(product);
                      return (
                        <td key={product._id} className="px-6 py-4 text-center text-sm text-gray-900">
                          {sizes.length > 0 ? sizes.join(', ') : product.size || '-'}
                        </td>
                      );
                    })}
                  </tr>
                )}
                {attributes.includes('color') && (
                  <tr className="border-b border-gray-100">
                    <td className="px-6 py-4 text-sm font-medium text-gray-700">Color</td>
                    {compareItems.map((product) => (
                      <td key={product._id} className="px-6 py-4 text-center text-sm text-gray-900">
                        {product.color || '-'}
                      </td>
                    ))}
                  </tr>
                )}
                {attributes.includes('material') && (
                  <tr className="border-b border-gray-100">
                    <td className="px-6 py-4 text-sm font-medium text-gray-700">Material</td>
                    {compareItems.map((product) => (
                      <td key={product._id} className="px-6 py-4 text-center text-sm text-gray-900">
                        {product.material || '-'}
                      </td>
                    ))}
                  </tr>
                )}
                {attributes.includes('description') && (
                  <tr className="border-b border-gray-100">
                    <td className="px-6 py-4 text-sm font-medium text-gray-700">Description</td>
                    {compareItems.map((product) => (
                      <td key={product._id} className="px-6 py-4 text-center text-sm text-gray-600 max-w-xs">
                        {product.description ? (
                          <p className="line-clamp-3">{product.description}</p>
                        ) : (
                          '-'
                        )}
                      </td>
                    ))}
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

