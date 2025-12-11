'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { 
  LayoutDashboard, 
  Package, 
  Plus, 
  Shirt, 
  ShoppingBag, 
  SprayCan, 
  Users,
  MessageSquare,
  CreditCard,
  RefreshCw
} from 'lucide-react'

const navigation = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { name: 'All Products', href: '/admin/products', icon: Package },
  { name: 'Add Product', href: '/admin/products/new', icon: Plus },
  { name: 'User Management', href: '/admin/users', icon: Users },
  { name: 'Orders & Payments', href: '/admin/orders', icon: CreditCard },
  { name: 'Returns & Refunds', href: '/admin/returns', icon: RefreshCw },
  { name: 'Messages', href: '/admin/messages', icon: MessageSquare },
  { name: 'Shirts', href: '/admin/products?category=SHIRT', icon: Shirt },
  { name: 'Pants', href: '/admin/products?category=PANTS', icon: Package },
  { name: 'Bags', href: '/admin/products?category=BAGS', icon: ShoppingBag },
  { name: 'Perfumes', href: '/admin/products?category=PERFUMES', icon: SprayCan },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <div className="flex h-full w-64 flex-col bg-gray-900">
      <div className="flex h-16 shrink-0 items-center px-6">
        <h1 className="text-xl font-bold text-white">Admin Panel</h1>
      </div>
      <nav className="flex flex-1 flex-col px-3 py-4">
        <ul className="flex flex-1 flex-col gap-y-2">
          {navigation.map((item) => {
            const isActive = pathname === item.href || 
              (item.href.includes('?') && pathname.startsWith(item.href.split('?')[0]))
            
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={cn(
                    'group flex gap-x-3 rounded-md p-3 text-sm font-semibold leading-6 transition-colors cursor-pointer',
                    isActive
                      ? 'bg-gray-800 text-white'
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  )}
                >
                  <item.icon className="h-6 w-6 shrink-0" />
                  {item.name}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
