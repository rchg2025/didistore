'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShoppingBag, Sparkles, PackageSearch, ShieldCheck, Menu, X, Store, LogOut } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useSettings } from '@/context/SettingsContext';
import { User } from '@/lib/types';

export default function Navbar() {
  const { totalItems, subtotal } = useCart();
  const { settings } = useSettings();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    async function checkUser() {
      try {
        const cached = localStorage.getItem('didi_user');
        if (cached) {
          try {
            setCurrentUser(JSON.parse(cached));
          } catch {}
        }

        const res = await fetch('/api/auth/me');
        const data = await res.json();
        if (res.ok && data.user) {
          setCurrentUser(data.user);
          localStorage.setItem('didi_user', JSON.stringify(data.user));
        } else {
          setCurrentUser(null);
          localStorage.removeItem('didi_user');
        }
      } catch {
        // preserve cached user if temporary network blip
      }
    }
    checkUser();

    const handleAuthChange = () => {
      const cached = localStorage.getItem('didi_user');
      if (cached) {
        try {
          setCurrentUser(JSON.parse(cached));
        } catch {
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
    };

    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('didi_auth_change', handleAuthChange);
    return () => {
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('didi_auth_change', handleAuthChange);
    };
  }, []);

  const handleLogout = async () => {
    try {
      localStorage.removeItem('didi_user');
      setCurrentUser(null);
      window.dispatchEvent(new CustomEvent('didi_auth_change'));
      await fetch('/api/auth/me', { method: 'POST' });
      window.location.reload();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const handleCategoryNav = (slug: string) => {
    setMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('didi_select_category', { detail: slug }));
      if (window.location.pathname === '/') {
        const el = document.getElementById('menu-grid');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-orange-100 shadow-xs transition-all">
      {/* Top Banner Notice: On-site ordering */}
      <div className="bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 text-white text-xs font-semibold py-1.5 px-4 text-center flex items-center justify-center gap-2">
        <Store className="w-3.5 h-3.5" />
        <span>{settings.storeName || 'DiDi Store'}: {settings.slogan || 'Đặt Hàng Trực Tiếp Tại Quầy & Tại Chỗ • Không Cần Tạo Tài Khoản'}</span>
      </div>

      <div className="w-full max-w-7xl 2xl:max-w-[1700px] mx-auto px-3 sm:px-6 lg:px-8 xl:px-12">
        <div className="flex items-center justify-between h-16 sm:h-18 gap-2 sm:gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center text-white shadow-md shadow-orange-500/20 group-hover:scale-105 transition-transform overflow-hidden shrink-0">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt={settings.storeName} className="w-full h-full object-contain p-1" />
              ) : (
                <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />
              )}
            </div>
            <div className="min-w-0">
              <span className="block text-base sm:text-2xl font-black tracking-tight text-slate-900 group-hover:text-orange-600 transition-colors truncate">
                {settings.storeName || 'DiDi Store'}
              </span>
              <p className="text-[10px] text-slate-500 font-medium hidden sm:block truncate">
                {settings.slogan || 'Tượng • Đất Nặn • Nước Uống • Nước Hoa • Đồ Ăn Vặt'}
              </p>
            </div>
          </Link>

          {/* Quick Categories Navigation (Desktop) */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2 text-xs font-bold text-slate-700">
            <Link
              href="/?cat=tuong#menu-grid"
              onClick={() => handleCategoryNav('tuong')}
              className="px-3 py-1.5 rounded-full hover:bg-orange-50 hover:text-orange-600 transition flex items-center gap-1.5 cursor-pointer"
            >
              <span>🎨</span> Tượng Tô Màu
            </Link>
            <Link
              href="/?cat=dat-nan#menu-grid"
              onClick={() => handleCategoryNav('dat-nan')}
              className="px-3 py-1.5 rounded-full hover:bg-orange-50 hover:text-orange-600 transition flex items-center gap-1.5 cursor-pointer"
            >
              <span>🧸</span> Đất Nặn
            </Link>
            <Link
              href="/?cat=nuoc-uong#menu-grid"
              onClick={() => handleCategoryNav('nuoc-uong')}
              className="px-3 py-1.5 rounded-full hover:bg-orange-50 hover:text-orange-600 transition flex items-center gap-1.5 cursor-pointer"
            >
              <span>🧋</span> Nước Uống
            </Link>
            <Link
              href="/?cat=nuoc-hoa#menu-grid"
              onClick={() => handleCategoryNav('nuoc-hoa')}
              className="px-3 py-1.5 rounded-full hover:bg-orange-50 hover:text-orange-600 transition flex items-center gap-1.5 cursor-pointer"
            >
              <span>✨</span> Nước Hoa
            </Link>
            <Link
              href="/?cat=do-an-vat#menu-grid"
              onClick={() => handleCategoryNav('do-an-vat')}
              className="px-3 py-1.5 rounded-full hover:bg-orange-50 hover:text-orange-600 transition flex items-center gap-1.5 cursor-pointer"
            >
              <span>🍿</span> Đồ Ăn Vặt
            </Link>
          </nav>

          {/* Actions: Track order, Cart, Admin Login */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Track order */}
            <Link
              href="/order-tracking"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-orange-50 hover:text-orange-600 rounded-xl transition border border-slate-200"
            >
              <PackageSearch className="w-4 h-4 text-orange-500" />
              <span>Theo dõi đơn</span>
            </Link>

            {/* Cart Button */}
            <Link
              href="/cart"
              className="relative flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs sm:text-sm shadow-md shadow-orange-500/25 transition active:scale-95 whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>Giỏ hàng</span>
              {totalItems > 0 && (
                <span className="min-w-5 h-5 px-1.5 flex items-center justify-center text-xs font-black bg-white text-orange-600 rounded-full shadow-inner animate-bounce">
                  {totalItems}
                </span>
              )}
            </Link>

            {/* Admin Portal entry */}
            {currentUser ? (
              <div className="flex items-center gap-1.5 bg-orange-50/80 border border-orange-200/90 rounded-xl p-1 pr-1.5 shadow-2xs">
                <Link
                  href="/admin"
                  className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-orange-100/70 transition group"
                  title={`Đang đăng nhập: ${currentUser.fullName} (${currentUser.role}) - Bấm để vào trang Quản Trị`}
                >
                  <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-orange-500 to-amber-500 text-white flex items-center justify-center text-[10px] font-bold overflow-hidden shadow-2xs shrink-0 ring-1 ring-orange-400/40">
                    {currentUser.avatar ? (
                      <img src={currentUser.avatar} alt={currentUser.fullName} className="w-full h-full object-cover" />
                    ) : (
                      currentUser.fullName.charAt(0)
                    )}
                  </div>
                  <div className="hidden sm:flex flex-col text-left leading-tight">
                    <span className="text-xs font-bold text-slate-900 group-hover:text-orange-600 transition truncate max-w-[120px]">
                      {currentUser.fullName}
                    </span>
                    <span className="text-[9px] text-orange-600 font-semibold tracking-wide uppercase">
                      Quản Trị ↗
                    </span>
                  </div>
                  <span className="sm:hidden text-xs font-bold text-orange-700">Quản Trị</span>
                </Link>
                <div className="h-4 w-px bg-orange-200"></div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                  title="Đăng xuất khỏi hệ thống"
                  aria-label="Đăng xuất"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href="/admin/login"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-orange-600 hover:bg-orange-50 transition border border-slate-200 hover:border-orange-200 shadow-2xs"
                title="Cổng quản lý nội bộ"
              >
                <ShieldCheck className="w-4 h-4 text-slate-400" />
                <span className="hidden md:inline">Quản Lý</span>
              </Link>
            )}

            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-slate-600 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-slate-100 space-y-2 animate-in fade-in duration-200">
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-700 pb-2">
              <Link
                onClick={() => handleCategoryNav('tuong')}
                href="/?cat=tuong#menu-grid"
                className="p-2.5 rounded-lg bg-orange-50 text-orange-700 flex items-center gap-2"
              >
                <span>🎨</span> Tượng Tô Màu
              </Link>
              <Link
                onClick={() => handleCategoryNav('dat-nan')}
                href="/?cat=dat-nan#menu-grid"
                className="p-2.5 rounded-lg bg-orange-50 text-orange-700 flex items-center gap-2"
              >
                <span>🧸</span> Đất Nặn
              </Link>
              <Link
                onClick={() => handleCategoryNav('nuoc-uong')}
                href="/?cat=nuoc-uong#menu-grid"
                className="p-2.5 rounded-lg bg-orange-50 text-orange-700 flex items-center gap-2"
              >
                <span>🧋</span> Nước Uống
              </Link>
              <Link
                onClick={() => handleCategoryNav('nuoc-hoa')}
                href="/?cat=nuoc-hoa#menu-grid"
                className="p-2.5 rounded-lg bg-orange-50 text-orange-700 flex items-center gap-2"
              >
                <span>✨</span> Nước Hoa
              </Link>
              <Link
                onClick={() => handleCategoryNav('do-an-vat')}
                href="/?cat=do-an-vat#menu-grid"
                className="col-span-2 p-2.5 rounded-lg bg-orange-50 text-orange-700 flex items-center justify-center gap-2"
              >
                <span>🍿</span> Đồ Ăn Vặt
              </Link>
            </div>
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              <Link
                onClick={() => setMobileMenuOpen(false)}
                href="/order-tracking"
                className="flex items-center justify-center gap-2 w-full py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg"
              >
                <PackageSearch className="w-4 h-4 text-orange-500" />
                Theo dõi tình trạng đơn
              </Link>
              {currentUser ? (
                <div className="p-2.5 rounded-xl bg-orange-50/80 border border-orange-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-orange-500 text-white flex items-center justify-center text-xs font-bold uppercase overflow-hidden shrink-0">
                        {currentUser.avatar ? (
                          <img src={currentUser.avatar} alt={currentUser.fullName} className="w-full h-full object-cover" />
                        ) : (
                          currentUser.fullName.charAt(0)
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{currentUser.fullName}</div>
                        <div className="text-[10px] text-orange-600 font-semibold uppercase">{currentUser.role}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="text-xs text-rose-600 hover:text-rose-700 font-semibold px-2 py-1 rounded-lg hover:bg-rose-50 transition shrink-0 cursor-pointer"
                    >
                      Đăng xuất
                    </button>
                  </div>
                  <Link
                    onClick={() => setMobileMenuOpen(false)}
                    href="/admin"
                    className="flex items-center justify-center gap-1.5 w-full py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-lg shadow-xs transition"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Vào Trang Quản Trị Hệ Thống ↗</span>
                  </Link>
                </div>
              ) : (
                <Link
                  onClick={() => setMobileMenuOpen(false)}
                  href="/admin/login"
                  className="flex items-center justify-center gap-2 w-full py-2.5 text-xs font-medium text-slate-500 bg-white border border-slate-200 rounded-lg"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Đăng nhập nhân viên
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
