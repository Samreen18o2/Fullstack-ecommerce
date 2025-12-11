'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isActive: boolean;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: (reason?: { type: 'blocked' | 'deleted'; message?: string }) => void;
  isLoading: boolean;
  checkAuthStatus: () => Promise<boolean>;
  logoutReason: { type: 'blocked' | 'deleted'; message?: string } | null;
  clearLogoutReason: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [logoutReason, setLogoutReason] = useState<{ type: 'blocked' | 'deleted'; message?: string } | null>(null);
  const router = useRouter();

  useEffect(() => {
    // Check for stored auth data on mount
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    const storedLogoutReason = localStorage.getItem('logoutReason');

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }

    // Check for logout reason (user was blocked/deleted)
    if (storedLogoutReason) {
      try {
        const reason = JSON.parse(storedLogoutReason);
        setLogoutReason(reason);
        localStorage.removeItem('logoutReason');
      } catch (e) {
        localStorage.removeItem('logoutReason');
      }
    }

    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        return true;
      } else {
        throw new Error(data.error || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const logout = (reason?: { type: 'blocked' | 'deleted'; message?: string }) => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    // Store logout reason if provided
    if (reason) {
      localStorage.setItem('logoutReason', JSON.stringify(reason));
      setLogoutReason(reason);
    }
    
    router.push('/login');
  };

  const clearLogoutReason = () => {
    setLogoutReason(null);
    localStorage.removeItem('logoutReason');
  };

  // Check if current user is still valid (not blocked/deleted)
  const checkAuthStatus = async (): Promise<boolean> => {
    const storedToken = localStorage.getItem('token');
    if (!storedToken || !user) {
      return false;
    }

    try {
      // Use a lightweight endpoint to check auth status
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${storedToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.status === 401) {
        // User is blocked/deleted, logout immediately with reason
        const errorData = await response.json().catch(() => ({}));
        const isBlocked = errorData.error?.toLowerCase().includes('deactivated') || 
                         errorData.error?.toLowerCase().includes('blocked');
        logout({
          type: isBlocked ? 'blocked' : 'deleted',
          message: errorData.error || 'Your account access has been revoked'
        });
        return false;
      }

      if (response.ok) {
        const data = await response.json();
        // Update user data if it changed
        if (data.user) {
          setUser(data.user);
          localStorage.setItem('user', JSON.stringify(data.user));
        }
        return true;
      }

      return false;
    } catch (error: any) {
      // Network error - don't logout, just return false silently
      // Only log in development mode and if it's not a network error
      if (process.env.NODE_ENV === 'development' && 
          !(error.name === 'TypeError' && error.message === 'Failed to fetch')) {
        console.warn('Auth check error (non-critical):', error.message || error);
      }
      return false;
    }
  };

  const value = {
    user,
    token,
    login,
    logout,
    isLoading,
    checkAuthStatus,
    logoutReason,
    clearLogoutReason
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
