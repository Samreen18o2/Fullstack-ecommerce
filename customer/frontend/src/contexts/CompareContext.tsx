'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { Product } from '@/types/product';
import { useNotification } from './NotificationContext';

interface CompareContextValue {
  compareItems: Product[];
  addToCompare: (product: Product) => void;
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
  isInCompare: (productId: string) => boolean;
  maxItems: number;
}

const CompareContext = createContext<CompareContextValue | undefined>(undefined);

const COMPARE_STORAGE_KEY = 'shopmart_compare_items';
const MAX_COMPARE_ITEMS = 4;

export const CompareProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [compareItems, setCompareItems] = useState<Product[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const { showToast } = useNotification();

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(COMPARE_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setCompareItems(Array.isArray(parsed) ? parsed : []);
      }
    } catch (error) {
      console.warn('Failed to load compare items', error);
    } finally {
      setHydrated(true);
    }
  }, []);

  // Save to localStorage when compareItems changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareItems));
    } catch (error) {
      console.warn('Failed to persist compare items', error);
    }
  }, [compareItems, hydrated]);

  const addToCompare = useCallback(
    (product: Product) => {
      let toastMessage: string | null = null;
      let toastType: 'success' | 'info' | 'warning' = 'success';
      
      setCompareItems(prev => {
        // Check if already in compare
        if (prev.some(item => item._id === product._id)) {
          toastMessage = `${product.name} is already in compare`;
          toastType = 'info';
          return prev;
        }

        // Check if at max capacity
        if (prev.length >= MAX_COMPARE_ITEMS) {
          toastMessage = `You can compare up to ${MAX_COMPARE_ITEMS} products. Please remove one first.`;
          toastType = 'warning';
          return prev;
        }

        toastMessage = `${product.name} added to compare`;
        toastType = 'success';
        return [...prev, product];
      });
      
      // Show toast after state update
      if (toastMessage) {
        setTimeout(() => showToast(toastMessage!, toastType), 0);
      }
    },
    [showToast]
  );

  const removeFromCompare = useCallback(
    (productId: string) => {
      let toastMessage: string | null = null;
      
      setCompareItems(prev => {
        const item = prev.find(p => p._id === productId);
        if (item) {
          toastMessage = `${item.name} removed from compare`;
        }
        return prev.filter(p => p._id !== productId);
      });
      
      // Show toast after state update
      if (toastMessage) {
        setTimeout(() => showToast(toastMessage!, 'info'), 0);
      }
    },
    [showToast]
  );

  const clearCompare = useCallback(() => {
    setCompareItems([]);
    // Defer toast to avoid updating state during render
    setTimeout(() => showToast('Compare list cleared', 'info'), 0);
  }, [showToast]);

  const isInCompare = useCallback(
    (productId: string) => compareItems.some(item => item._id === productId),
    [compareItems]
  );

  return (
    <CompareContext.Provider
      value={{
        compareItems,
        addToCompare,
        removeFromCompare,
        clearCompare,
        isInCompare,
        maxItems: MAX_COMPARE_ITEMS,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
};

export const useCompare = () => {
  const context = useContext(CompareContext);
  if (!context) {
    throw new Error('useCompare must be used within a CompareProvider');
  }
  return context;
};

