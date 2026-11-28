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
  Bell,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { User, UserRole } from '@/lib/types';
import { hasPermission, ROLE_LABELS } from '@/lib/permissions';
import { useSettings } from '@/context/SettingsContext';
import { OrderNotificationProvider, useOrderNotification } from '@/context/OrderNotificationContext';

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
  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  return (
    <OrderNotificationProvider>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </OrderNotificationProvider>
  );
}

function AdminLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { settings } = useSettings();
  const { pendingCount, soundEnabled, toggleSound } = useOrderNotification();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // Restore collapsed state from localStorage on desktop
  useEffect(() => {
    try {
      const saved = localStorage.getItem('didi_admin_sidebar_collapsed');
      if (saved !== null) {
        setCollapsed(saved === 'true');
      }
    } catch {}
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('didi_admin_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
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
  }, [pathname, router]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/me', { method: 'POST' });
      router.push('/admin/login');
      router.refresh();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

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
      <aside
        className={`hidden lg:flex ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        } bg-slate-900 text-slate-300 flex-col shrink-0 border-r border-slate-800 transition-all duration-300 ease-in-out select-none`}
      >
        {/* Brand */}
        <div
          className={`p-4 border-b border-slate-800 flex items-center ${
            collapsed ? 'justify-center' : 'justify-between'
          } gap-2.5 transition-all duration-300`}
        >
          <Link href="/admin" className="flex items-center gap-3 group min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center text-white font-bold shadow-md shadow-orange-500/20 shrink-0 group-hover:scale-105 transition-transform overflow-hidden">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt={settings.storeName} className="w-full h-full object-contain p-1" />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
            </div>
            {!collapsed && (
              <div className="min-w-0 transition-opacity duration-200">
                <h2 className="font-black text-white text-base leading-tight truncate">{settings.storeName || 'DiDi Admin'}</h2>
                <p className="text-[10px] text-slate-400 font-medium truncate">Quản Trị Hệ Thống</p>
              </div>
            )}
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition"
              title="Thu gọn thanh menu"
              aria-label="Thu gọn thanh menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Current User Role Info Badge */}
        {collapsed ? (
          <div className="my-3 mx-2 p-2 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex flex-col items-center justify-center group relative cursor-pointer" title={`${user.fullName} (${roleInfo.label})`}>
            <div className="w-8 h-8 rounded-full bg-slate-700 text-white flex items-center justify-center text-xs font-bold uppercase overflow-hidden shrink-0 ring-2 ring-orange-500/40">
              {user.avatar ? (
                <img src={user.avatar} alt={user.fullName} className="w-full h-full object-cover" />
              ) : (
                user.fullName.charAt(0)
              )}
            </div>
            <span className="mt-1 text-[8px] font-black uppercase text-orange-400 truncate max-w-[56px]">
              {roleInfo.label.split(' ')[0]}
            </span>
            {/* Popover tooltip */}
            <div className="absolute left-full ml-2 px-2.5 py-1.5 bg-slate-950 text-white text-[11px] font-semibold rounded-lg shadow-xl border border-slate-700 whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
              <p className="font-bold">{user.fullName}</p>
              <p className="text-[10px] text-orange-400">{roleInfo.label}</p>
            </div>
          </div>
        ) : (
          <div className="p-4 mx-3 my-3 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1.5 transition-all duration-300">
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
        )}

        {/* Navigation list */}
        <nav className="flex-1 px-2.5 py-2 space-y-1 overflow-y-auto overflow-x-hidden">
          {allowedNavItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            const isOrdersItem = item.href === '/admin/orders';

            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.title : undefined}
                className={`flex items-center ${
                  collapsed ? 'justify-center px-0 py-3' : 'gap-3 px-3.5 py-2.5'
                } rounded-xl text-xs font-bold transition-all group relative ${
                  isActive
                    ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <div className="relative shrink-0 flex items-center justify-center">
                  <Icon className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  {collapsed && isOrdersItem && pendingCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center animate-bounce shadow-md">
                      {pendingCount > 99 ? '99+' : pendingCount}
                    </span>
                  )}
                </div>
                {!collapsed && <span className="truncate flex-1">{item.title}</span>}
                {!collapsed && isOrdersItem && pendingCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white animate-pulse shadow-xs shrink-0">
                    {pendingCount > 99 ? '99+' : pendingCount}
                  </span>
                )}
                {/* Popover tooltip on collapsed hover */}
                {collapsed && (
                  <div className="absolute left-full ml-2 px-2.5 py-1.5 bg-slate-950 text-white text-[11px] font-semibold rounded-lg shadow-xl border border-slate-700 whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 flex items-center gap-2">
                    <span>{item.title}</span>
                    {isOrdersItem && pendingCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9px] font-black">
                        {pendingCount}
                      </span>
                    )}
                  </div>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer Actions */}
        <div className="p-2.5 border-t border-slate-800 space-y-1">
          <Link
            href="/"
            target="_blank"
            title={collapsed ? "Mở Trang Khách Hàng ↗" : undefined}
            className={`flex items-center ${
              collapsed ? 'justify-center p-2.5' : 'gap-2 px-3 py-2'
            } text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition group relative`}
          >
            <Store className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Mở Trang Khách Hàng ↗</span>}
            {collapsed && (
              <div className="absolute left-full ml-2 px-2.5 py-1.5 bg-slate-950 text-white text-[11px] font-semibold rounded-lg shadow-xl border border-slate-700 whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
                Mở Trang Khách Hàng ↗
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? "Đăng xuất tài khoản" : undefined}
            className={`w-full flex items-center ${
              collapsed ? 'justify-center p-2.5' : 'gap-2 px-3 py-2'
            } text-xs font-medium text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 rounded-xl transition group relative`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Đăng xuất tài khoản</span>}
            {collapsed && (
              <div className="absolute left-full ml-2 px-2.5 py-1.5 bg-slate-950 text-rose-300 text-[11px] font-semibold rounded-lg shadow-xl border border-rose-900/40 whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
                Đăng xuất tài khoản
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            {/* Slidebar Menu Toggle Button (Hamburger icon like storefront) */}
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                  setMobileSidebarOpen(!mobileSidebarOpen);
                } else {
                  toggleCollapsed();
                }
              }}
              className="p-2 rounded-xl text-slate-700 hover:text-orange-600 hover:bg-orange-50 border border-slate-200 hover:border-orange-200 transition active:scale-95 shadow-2xs flex items-center justify-center cursor-pointer"
              title={collapsed ? "Mở rộng thanh slidebar menu" : "Thu gọn thanh slidebar menu"}
              aria-label="Thu phóng slidebar menu"
            >
              <Menu className="w-5 h-5 text-slate-700" />
            </button>

            <div className="text-xs text-slate-500 font-medium hidden sm:block">
              Vai trò hiện tại:{' '}
              <span className={`px-2 py-0.5 rounded font-black uppercase text-[10px] ${roleInfo.color}`}>
                {roleInfo.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Real-time Order Notification Bell */}
            <Link
              href="/admin/orders?status=pending"
              className="relative p-2 rounded-xl text-slate-700 hover:text-orange-600 hover:bg-orange-50 border border-slate-200 hover:border-orange-200 transition"
              title="Đơn hàng chờ xử lý"
            >
              <Bell className="w-4 h-4" />
              {pendingCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center animate-bounce shadow-md">
                  {pendingCount > 99 ? '99+' : pendingCount}
                </span>
              )}
            </Link>

            {/* Audio Alert Chime Toggle */}
            <button
              type="button"
              onClick={toggleSound}
              className={`p-2 rounded-xl border transition flex items-center gap-1.5 text-xs font-semibold ${
                soundEnabled
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200'
              }`}
              title={soundEnabled ? 'Chuông báo đơn mới: BẬT (bấm để tắt)' : 'Chuông báo đơn mới: TẮT (bấm để bật)'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
              <span className="hidden sm:inline">{soundEnabled ? 'Chuông Bật' : 'Chuông Tắt'}</span>
            </button>

            <Link
              href="/"
              target="_blank"
              className="text-xs font-semibold text-orange-600 hover:bg-orange-50 px-3 py-1.5 rounded-xl border border-orange-200 transition hidden sm:inline-flex"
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
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center text-white font-bold overflow-hidden shrink-0">
                  {settings.logoUrl ? (
                    <img src={settings.logoUrl} alt={settings.storeName} className="w-full h-full object-contain p-0.5" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                </div>
                <span className="font-black text-white text-base truncate">{settings.storeName || 'DiDi Admin'}</span>
              </div>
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
                const isOrdersItem = item.href === '/admin/orders';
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
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1">{item.title}</span>
                    {isOrdersItem && pendingCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white animate-pulse">
                        {pendingCount > 99 ? '99+' : pendingCount}
                      </span>
                    )}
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
