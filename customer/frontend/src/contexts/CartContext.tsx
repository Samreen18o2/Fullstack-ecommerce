'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Product } from '@/types/product';
import { useNotification } from './NotificationContext';

export interface CartItem {
  product: Product;
  quantity: number;
  selectedSize?: string;
}

interface CartContextValue {
  cartItems: CartItem[];
  wishlistItems: Product[];
  cartCount: number;
  wishlistCount: number;
  addToCart: (product: Product, quantity?: number, selectedSize?: string) => void;
  removeFromCart: (productId: string, selectedSize?: string) => void;
  updateCartQuantity: (productId: string, quantity: number, selectedSize?: string) => void;
  clearCart: () => void;
  toggleWishlist: (product: Product) => void;
  removeFromWishlist: (productId: string) => void;
  isInCart: (productId: string, selectedSize?: string) => boolean;
  isInWishlist: (productId: string) => boolean;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

const CART_STORAGE_KEY = 'shopmart_cart_items';
const WISHLIST_STORAGE_KEY = 'shopmart_wishlist_items';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const { showToast } = useNotification();

  useEffect(() => {
    try {
      const storedCart = localStorage.getItem(CART_STORAGE_KEY);
      const storedWishlist = localStorage.getItem(WISHLIST_STORAGE_KEY);

      if (storedCart) {
        setCartItems(JSON.parse(storedCart));
      }

      if (storedWishlist) {
        setWishlistItems(JSON.parse(storedWishlist));
      }
    } catch (error) {
      console.warn('Failed to load cart data from storage', error);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch (error) {
      console.warn('Failed to persist cart items', error);
    }
  }, [cartItems, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistItems));
    } catch (error) {
      console.warn('Failed to persist wishlist items', error);
    }
  }, [wishlistItems, hydrated]);

  const addToCart = useCallback((product: Product, quantity = 1, selectedSize?: string) => {
    const normalizedSize = selectedSize?.trim() || undefined;
    let toastMessage: string | null = null;
    
    setCartItems(prev => {
      const existing = prev.find(
        item =>
          item.product._id === product._id &&
          item.selectedSize === normalizedSize
      );
      if (existing) {
        const newQuantity = Math.min(existing.quantity + quantity, product.stock);
        toastMessage = newQuantity === existing.quantity
          ? `${product.name} is already at maximum stock in your cart`
          : `Updated ${product.name} quantity to ${newQuantity}`;
        return prev.map(item =>
          item.product._id === product._id && item.selectedSize === normalizedSize
            ? {
                ...item,
                quantity: newQuantity,
              }
            : item
        );
      }

      toastMessage = `${product.name} added to cart`;
      return [...prev, { product, quantity: Math.min(quantity, product.stock), selectedSize: normalizedSize }];
    });
    
    // Show toast after state update
    if (toastMessage) {
      setTimeout(() => showToast(toastMessage!, 'success'), 0);
    }
  }, [showToast]);

  const removeFromCart = useCallback((productId: string, selectedSize?: string) => {
    let toastMessage: string | null = null;
    
    setCartItems(prev => {
      const itemToRemove = prev.find(item => {
        if (item.product._id !== productId) return false;
        if (selectedSize === undefined) return true;
        return item.selectedSize === selectedSize;
      });
      
      if (itemToRemove) {
        toastMessage = `${itemToRemove.product.name} removed from cart`;
      }
      
      return prev.filter(item => {
        if (item.product._id !== productId) return true;
        if (selectedSize === undefined) return false;
        return item.selectedSize !== selectedSize;
      });
    });
    
    // Show toast after state update
    if (toastMessage) {
      setTimeout(() => showToast(toastMessage!, 'info'), 0);
    }
  }, [showToast]);

  const updateCartQuantity = useCallback((productId: string, quantity: number, selectedSize?: string) => {
    setCartItems(prev =>
      prev
        .map(item => {
          if (item.product._id !== productId) {
            return item;
          }

          if (selectedSize !== undefined && item.selectedSize !== selectedSize) {
            return item;
          }

          return {
            ...item,
            quantity: Math.min(Math.max(quantity, 1), item.product.stock),
          };
        })
        .filter(item => item.quantity > 0)
    );
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
    // Defer toast to avoid updating state during render
    setTimeout(() => showToast('Cart cleared', 'info'), 0);
  }, [showToast]);

  const toggleWishlist = useCallback((product: Product) => {
    let toastMessage: string | null = null;
    let toastType: 'success' | 'info' = 'success';
    
    setWishlistItems(prev => {
      const exists = prev.some(item => item._id === product._id);
      if (exists) {
        toastMessage = `${product.name} removed from wishlist`;
        toastType = 'info';
        return prev.filter(item => item._id !== product._id);
      }
      toastMessage = `${product.name} added to wishlist`;
      toastType = 'success';
      return [...prev, product];
    });
    
    // Show toast after state update
    if (toastMessage) {
      setTimeout(() => showToast(toastMessage!, toastType), 0);
    }
  }, [showToast]);

  const removeFromWishlist = useCallback((productId: string) => {
    setWishlistItems(prev => prev.filter(item => item._id !== productId));
  }, []);

  const isInCart = useCallback(
    (productId: string, selectedSize?: string) =>
      cartItems.some(item => {
        if (item.product._id !== productId) return false;
        if (selectedSize === undefined) return true;
        return item.selectedSize === selectedSize;
      }),
    [cartItems]
  );

  const isInWishlist = useCallback(
    (productId: string) => wishlistItems.some(item => item._id === productId),
    [wishlistItems]
  );

  const cartCount = useMemo(
    () => cartItems.reduce((total, item) => total + item.quantity, 0),
    [cartItems]
  );
  const wishlistCount = useMemo(() => wishlistItems.length, [wishlistItems]);

  const value: CartContextValue = {
    cartItems,
    wishlistItems,
    cartCount,
    wishlistCount,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    toggleWishlist,
    removeFromWishlist,
    isInCart,
    isInWishlist,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

