'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Layers,
  Users,
  BarChart3,
  Settings,
  LogOut,
  Sparkles,
  Store,
  Menu,
  X,
  CreditCard,
  ShieldCheck,
  Boxes,
} from 'lucide-react';
import { User, UserRole } from '@/lib/types';
import { hasPermission, ROLE_LABELS } from '@/lib/permissions';

interface NavItem {
  title: string;
  href: string;
  icon: any;
  requiredPermission: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    title: 'Tổng Quan',
    href: '/admin',
    icon: LayoutDashboard,
    requiredPermission: 'view_dashboard',
  },
  {
    title: 'Bán Hàng Tại Quầy (POS)',
    href: '/admin/pos',
    icon: ShoppingCart,
    requiredPermission: 'create_pos_order',
  },
  {
    title: 'Quản Lý Đơn Hàng',
    href: '/admin/orders',
    icon: Package,
    requiredPermission: 'manage_orders',
  },
  {
    title: 'Quản Lý Sản Phẩm',
    href: '/admin/products',
    icon: Store,
    requiredPermission: 'view_products',
  },
  {
    title: 'Quản Lý Kho & Nhập Hàng',
    href: '/admin/inventory',
    icon: Boxes,
    requiredPermission: 'view_inventory',
  },
  {
    title: 'Danh Mục Hàng Hóa',
    href: '/admin/categories',
    icon: Layers,
    requiredPermission: 'manage_categories',
  },
  {
    title: 'Báo Cáo Doanh Thu',
    href: '/admin/reports',
    icon: BarChart3,
    requiredPermission: 'view_reports',
  },
  {
    title: 'Quản Lý Nhân Viên',
    href: '/admin/staff',
    icon: Users,
    requiredPermission: 'manage_users',
  },
  {
    title: 'Cài Đặt Cửa Hàng & VietQR',
    href: '/admin/settings',
    icon: Settings,
    requiredPermission: 'manage_settings',
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // If on login page, skip admin layout frame
  const isLoginPage = pathname === '/admin/login';

  useEffect(() => {
    if (isLoginPage) {
      setLoading(false);
      return;
    }

    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        if (!res.ok || !data.user) {
          router.push('/admin/login');
          return;
        }
        setUser(data.user);
      } catch (err) {
        console.error('Auth check error:', err);
        router.push('/admin/login');
      } finally {
        setLoading(false);
      }
    }
    checkAuth();
  }, [pathname, isLoginPage, router]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/me', { method: 'POST' });
      router.push('/admin/login');
      router.refresh();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white text-xs gap-3">
        <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
        <span>Đang kiểm tra quyền hạn hệ thống...</span>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const roleInfo = ROLE_LABELS[user.role] || {
    label: user.role,
    color: 'bg-slate-100 text-slate-800',
    desc: '',
  };

  // Filter navigation items strictly by role permissions
  const allowedNavItems = NAV_ITEMS.filter((item) =>
    hasPermission(user.role, item.requiredPermission as any)
  );

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 bg-slate-900 text-slate-300 flex-col shrink-0 border-r border-slate-800">
        {/* Brand */}
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center text-white font-bold shadow-md shadow-orange-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-black text-white text-base leading-tight">DiDi Admin</h2>
            <p className="text-[10px] text-slate-400 font-medium">Hệ Thống Quản Lý RBAC</p>
          </div>
        </div>

        {/* Current User Role Info Badge */}
        <div className="p-4 mx-3 my-3 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-slate-700 text-white flex items-center justify-center text-xs font-bold uppercase overflow-hidden shrink-0">
              {user.avatar ? (
                <img src={user.avatar} alt={user.fullName} className="w-full h-full object-cover" />
              ) : (
                user.fullName.charAt(0)
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{user.fullName}</p>
              <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border ${roleInfo.color}`}>
                {roleInfo.label.split(' ')[0]}
              </span>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 leading-tight">
            {roleInfo.desc}
          </p>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {allowedNavItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.title}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer Actions */}
        <div className="p-3 border-t border-slate-800 space-y-1">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
          >
            <Store className="w-4 h-4" />
            <span>Mở Trang Khách Hàng ↗</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 rounded-xl transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Đăng xuất tài khoản</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-slate-500 font-medium hidden sm:block">
              Vai trò hiện tại:{' '}
              <span className={`px-2 py-0.5 rounded font-black uppercase text-[10px] ${roleInfo.color}`}>
                {roleInfo.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-xs font-semibold text-orange-600 hover:bg-orange-50 px-3 py-1.5 rounded-xl border border-orange-200 transition"
            >
              Xem Cửa Hàng
            </Link>

            <div className="h-4 w-px bg-slate-200"></div>

            <div className="flex items-center gap-2">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-slate-900 leading-none">{user.fullName}</p>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">{user.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition"
                title="Đăng xuất"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Content View */}
        <main className="flex-1 p-3 sm:p-5 lg:p-6 w-full max-w-full">
          {children}
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          ></div>
          <div className="relative w-64 bg-slate-900 text-slate-300 flex flex-col h-full shadow-2xl z-10">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <span className="font-black text-white text-base">DiDi Admin</span>
              <button
                onClick={() => setMobileSidebarOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile Nav */}
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {allowedNavItems.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileSidebarOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold ${
                      isActive
                        ? 'bg-orange-500 text-white'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.title}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="p-3 border-t border-slate-800 space-y-2">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-400 hover:bg-rose-950/40 rounded-xl"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
