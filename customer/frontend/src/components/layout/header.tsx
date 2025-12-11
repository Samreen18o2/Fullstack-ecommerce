'use client';

import React, { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '../ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useCompare } from '@/contexts/CompareContext';
import { Bell, User, X, Mail, Shield } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { io, Socket } from 'socket.io-client';
import {
  CUSTOMER_MESSAGES_STORAGE_KEY,
  CUSTOMER_MESSAGES_VIEWED_EVENT,
  getCustomerMessagesLastViewed,
  markCustomerMessagesViewed
} from '@/utils/messageReadTracker';

interface NotificationItem {
  id: string;
  conversationId: string;
  subject: string;
  preview: string;
  createdAt: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  API_BASE_URL.replace(/\/api$/, '');

export const Header: React.FC = () => {
  const { user, logout } = useAuth();
  const { cartCount, wishlistCount } = useCart();
  const { compareItems } = useCompare();
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [hasUnread, setHasUnread] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const computeHasUnread = useCallback((items: NotificationItem[]) => {
    const lastViewed = getCustomerMessagesLastViewed();
    return items.some((item) => new Date(item.createdAt).getTime() > lastViewed);
  }, []);

  const fetchLatestReplies = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setHasUnread(false);
      return;
    }

    // Prefer skipping the network call entirely if no token is available yet.
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      setNotifications([]);
      setHasUnread(false);
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/contact/messages?userId=${user.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Cache-Control': 'no-cache'
        },
        cache: 'no-store'
      });

      if (!response.ok) {
        // Treat non-200 responses as empty states instead of hard errors
        setNotifications([]);
        setHasUnread(false);
        return;
      }

      const data = await response.json();
      const replies = (data.conversations || [])
        .map((conv: any) => conv.messages || [])
        .flat()
        .filter((msg: any) => msg.adminReply)
        .sort(
          (a: any, b: any) =>
            new Date(b.repliedAt || b.createdAt).getTime() - new Date(a.repliedAt || a.createdAt).getTime()
        )
        .slice(0, 5)
        .map((msg: any) => ({
          id: msg.id,
          conversationId: msg.conversationId,
          subject: msg.subject ?? 'Support reply',
          preview: msg.adminReply ?? '',
          createdAt: msg.repliedAt || msg.createdAt
        }));

      setNotifications(replies);
      setHasUnread(computeHasUnread(replies));
    } catch (error: any) {
      // Notifications are non-critical. Silence network errors unless debugging.
      setNotifications([]);
      setHasUnread(false);

      if (process.env.NODE_ENV === 'development') {
        if (error?.name === 'TypeError' && error?.message === 'Failed to fetch') {
          // Backend might be offline; avoid spamming the console further.
          return;
        }
        console.warn('Customer notification fetch error (non-critical):', error?.message || error);
      }
    }
  }, [user, computeHasUnread]);

  useEffect(() => {
    fetchLatestReplies();
  }, [fetchLatestReplies]);

  useEffect(() => {
    if (!user) return;
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) return;

    let socket: Socket | null = null;

    try {
      socket = io(SOCKET_URL, {
        auth: { token },
        withCredentials: true,
        reconnection: false, // Disable auto-reconnection to prevent spam
        timeout: 5000,
        transports: ['websocket', 'polling'] // Try websocket first
      });

      const handleReply = (payload: { conversationId: string; message: any }) => {
        if (!payload?.message || !payload.message.adminReply) return;

        setNotifications(prev => {
          const filtered = prev.filter(item => item.id !== payload.message.id);
          const updated: NotificationItem[] = [
            {
              id: payload.message.id,
              conversationId: payload.conversationId,
              subject: payload.message.subject ?? 'Support reply',
              preview: payload.message.adminReply ?? '',
              createdAt: payload.message.repliedAt || payload.message.createdAt
            },
            ...filtered
          ];
          const nextSlice = updated.slice(0, 5);
          setHasUnread(computeHasUnread(nextSlice));
          return nextSlice;
        });
      };

      socket.on('message:reply', handleReply);
      socket.on('message:update', handleReply);

      // Suppress connection errors silently - they're expected if auth fails or server is down
      socket.on('connect_error', () => {
        // Silently disconnect - don't spam console with errors
        socket?.disconnect();
      });

    } catch (error) {
      // Silently handle initialization errors
    }

    return () => {
      if (socket) {
        socket.off('message:reply');
        socket.off('message:update');
        socket.disconnect();
      }
    };
  }, [user, computeHasUnread]);

  useEffect(() => {
    if (!dropdownOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [dropdownOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleMessagesViewed = () => {
      setHasUnread(false);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === CUSTOMER_MESSAGES_STORAGE_KEY) {
        setHasUnread(computeHasUnread(notifications));
      }
    };

    window.addEventListener(CUSTOMER_MESSAGES_VIEWED_EVENT, handleMessagesViewed);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(CUSTOMER_MESSAGES_VIEWED_EVENT, handleMessagesViewed);
      window.removeEventListener('storage', handleStorage);
    };
  }, [notifications, computeHasUnread]);

  const handleBellClick = () => {
    if (!user) {
      router.push('/auth/login');
      return;
    }
    setDropdownOpen(prev => !prev);
    if (!dropdownOpen) {
      setHasUnread(false);
    }
  };

  const handleNotificationClick = () => {
    setDropdownOpen(false);
    markCustomerMessagesViewed();
    router.push('/messages');
  };

  const handleUserIconClick = () => {
    setUserModalOpen(true);
  };

  const handleCloseUserModal = () => {
    setUserModalOpen(false);
  };

  const handleLogout = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setUserModalOpen(false);
    logout();
  };

  useEffect(() => {
    if (!searchOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [searchOpen]);

  useEffect(() => {
    if (searchOpen) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 100);
      return () => clearTimeout(timer);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!userModalOpen) return;

    // Lock body scroll when modal is open
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = 'hidden';

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleCloseUserModal();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => {
      document.body.style.overflow = originalStyle;
      document.removeEventListener('keydown', handleEscape);
    };
  }, [userModalOpen]);

  // Close modal when user logs out
  useEffect(() => {
    if (!user && userModalOpen) {
      setUserModalOpen(false);
    }
  }, [user, userModalOpen]);

  const handleSearchSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!searchTerm.trim()) {
      setSearchMessage('Please enter a product name.');
      return;
    }
    setSearchLoading(true);
    setSearchMessage(null);
    try {
      const trimmedTerm = searchTerm.trim();
      const response = await apiClient.getProducts({ search: trimmedTerm, limit: 24 });
      const totalMatches = response.pagination?.total ?? response.products.length;

      if (!totalMatches) {
        setSearchMessage('No matching products found.');
        return;
      }

      setSearchOpen(false);
      setSearchTerm('');

      if (totalMatches === 1 && response.products[0]) {
        const productId = response.products[0]._id;
        router.push(`/products/${productId}`);
      } else {
        router.push(`/products?search=${encodeURIComponent(trimmedTerm)}`);
      }
    } catch (error) {
      console.error('Header search failed:', error);
      setSearchMessage('Something went wrong. Please try again.');
    } finally {
      setSearchLoading(false);
    }
  };

  return (
    <>
      <header className="bg-white/95 backdrop-blur-sm border-b border-gray-100 sticky top-0 z-50 soft-shadow">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            {/* Logo */}
            <Link href="/" className="flex items-center space-x-3 group">
              <div className="w-10 h-10 bg-gradient-to-br from-gray-800 to-gray-900 rounded-full flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                <span className="text-white font-serif font-bold text-lg">S</span>
              </div>
              <span className="text-2xl font-serif font-medium text-gray-900">ShopMart</span>
            </Link>

            {/* Navigation */}
            <nav className="hidden md:flex items-center space-x-12">
              <Link 
                href="/" 
                className="text-gray-600 hover:text-gray-900 font-medium transition-colors duration-300 relative group"
              >
                Home
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gray-900 transition-all duration-300 group-hover:w-full"></span>
              </Link>
              <Link 
                href="/products" 
                className="text-gray-600 hover:text-gray-900 font-medium transition-colors duration-300 relative group"
              >
                Products
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gray-900 transition-all duration-300 group-hover:w-full"></span>
              </Link>
              <Link 
                href="/about" 
                className="text-gray-600 hover:text-gray-900 font-medium transition-colors duration-300 relative group"
              >
                About
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gray-900 transition-all duration-300 group-hover:w-full"></span>
              </Link>
              <Link 
                href="/contact" 
                className="text-gray-600 hover:text-gray-900 font-medium transition-colors duration-300 relative group"
              >
                Contact
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gray-900 transition-all duration-300 group-hover:w-full"></span>
              </Link>
            </nav>

            {/* Actions */}
            <div className="flex items-center space-x-6">
              <button
                className="p-2 text-gray-500 hover:text-gray-900 transition-colors duration-300 hover:scale-110"
                onClick={() => setSearchOpen(true)}
                aria-label="Search products"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>
              <Link
                href="/wishlist"
                className="p-2 text-gray-500 hover:text-gray-900 transition-colors duration-300 hover:scale-110 relative"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 20.25l-1.45-1.32C5.4 14.4 2 11.36 2 7.5 2 5 4 3 6.5 3c1.74 0 3.41.81 4.5 2.09C12.09 3.81 13.76 3 15.5 3 18 3 20 5 20 7.5c0 3.86-3.4 6.9-8.55 11.43L12 20.25z" />
                </svg>
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[1.25rem] h-5 bg-gray-900 rounded-full flex items-center justify-center px-1">
                    <span className="text-xs text-white font-medium">{wishlistCount}</span>
                  </span>
                )}
              </Link>
              <Link
                href="/cart"
                className="p-2 text-gray-500 hover:text-gray-900 transition-colors duration-300 hover:scale-110 relative"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[1.25rem] h-5 bg-gray-900 rounded-full flex items-center justify-center px-1">
                    <span className="text-xs text-white font-medium">{cartCount}</span>
                  </span>
                )}
              </Link>
              <Link
                href="/compare"
                className="p-2 text-gray-500 hover:text-gray-900 transition-colors duration-300 hover:scale-110 relative"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                {compareItems.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[1.25rem] h-5 bg-gray-900 rounded-full flex items-center justify-center px-1">
                    <span className="text-xs text-white font-medium">{compareItems.length}</span>
                  </span>
                )}
              </Link>
              {user ? (
                <div className="flex items-center space-x-4">
                  <div className="relative" ref={dropdownRef}>
                    <button
                      className="p-2 text-gray-500 hover:text-gray-900 transition-colors duration-300 hover:scale-110 relative"
                      onClick={handleBellClick}
                      aria-label="Notifications"
                    >
                      <Bell className="h-5 w-5" />
                      {hasUnread && (
                        <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-red-500" />
                      )}
                    </button>

                    {dropdownOpen && (
                      <div className="absolute right-0 mt-2 w-72 rounded-lg border border-gray-200 bg-white shadow-lg z-50">
                        <div className="px-4 py-3 border-b border-gray-100">
                          <p className="text-sm font-semibold text-gray-900">Latest replies</p>
                          <p className="text-xs text-gray-500">Click to open conversation</p>
                        </div>

                        <div className="max-h-80 overflow-y-auto">
                          {notifications.length === 0 ? (
                            <div className="px-4 py-6 text-center text-sm text-gray-500">
                              No replies yet
                            </div>
                          ) : (
                            <ul className="divide-y divide-gray-100">
                              {notifications.map((notification) => (
                                <li key={notification.id}>
                                  <button
                                    onClick={handleNotificationClick}
                                    className="w-full text-left px-4 py-3 hover:bg-gray-50 focus:outline-none"
                                  >
                                    <p className="text-sm font-medium text-gray-900 line-clamp-1">
                                      {notification.subject}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      {new Date(notification.createdAt).toLocaleString()}
                                    </p>
                                    <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                                      {notification.preview || 'View conversation'}
                                    </p>
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="border-t border-gray-100">
                          <button
                            className="w-full px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50"
                            onClick={handleNotificationClick}
                          >
                            View all messages
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <span className="text-sm text-gray-700">
                    Welcome, {user.firstName}
                  </span>
                  <Button 
                    variant="ghost"
                    size="icon"
                    className="cursor-pointer"
                    onClick={handleUserIconClick}
                    title="View account details"
                  >
                    <User className="h-5 w-5" />
                  </Button>
                  <Button 
                    onClick={() => logout()}
                    variant="outline" 
                    className="text-gray-700 border-gray-300 hover:bg-gray-50"
                  >
                    Logout
                  </Button>
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <Link href="/auth/login">
                    <Button variant="outline" className="text-gray-700 border-gray-300 hover:bg-gray-50">
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/auth/register">
                    <Button className="gradient-button text-white px-6 py-2 rounded-full font-medium">
                      Sign Up
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {searchOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] flex items-start justify-center pt-24 px-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Search Products</h2>
              <button
                onClick={() => setSearchOpen(false)}
                className="text-gray-500 hover:text-gray-900"
                aria-label="Close search"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSearchSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search for a product by name, brand, or category"
                  className="flex-1 rounded-xl border border-gray-200 px-4 py-3 focus:ring-2 focus:ring-gray-900 focus:outline-none"
                />
                <Button
                  type="submit"
                  className="gradient-button text-white rounded-full px-6 py-3"
                  disabled={searchLoading}
                >
                  {searchLoading ? 'Searching...' : 'Search'}
                </Button>
              </div>
              {searchMessage && (
                <p className="text-sm text-rose-500">{searchMessage}</p>
              )}
              <p className="text-xs text-gray-500">
                Tip: We&apos;ll take you directly to the best matching product.
              </p>
            </form>
          </div>
        </div>
      )}

      {/* User Detail Modal */}
      {userModalOpen && user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={handleCloseUserModal}
          />
          
          {/* Modal */}
          <div 
            className="relative bg-white rounded-lg shadow-xl max-w-md w-full mx-4 z-50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              {/* Header */}
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                    <User className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      Account Details
                    </h3>
                    <p className="text-sm text-gray-500">Your profile information</p>
                  </div>
                </div>
                <button
                  onClick={handleCloseUserModal}
                  className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* User Info */}
              <div className="space-y-4">
                <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <User className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-500">Full Name</p>
                    <p className="text-base font-semibold text-gray-900 truncate">
                      {user.firstName} {user.lastName}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <Mail className="h-5 w-5 text-gray-400 mt-2.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-500">Email</p>
                    <p className="text-base text-gray-900 truncate">{user.email}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <Shield className="h-5 w-5 text-gray-400 mt-2.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-500">Account Status</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        user.isActive 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-6 flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1 cursor-pointer"
                  onClick={() => {
                    handleCloseUserModal();
                    router.push('/orders');
                  }}
                >
                  View Orders
                </Button>
                <Button
                  variant="outline"
                  className="cursor-pointer text-red-600 hover:text-red-700 hover:bg-red-50"
                  onClick={handleLogout}
                >
                  Logout
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
