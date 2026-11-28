'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShoppingBag, Sparkles, PackageSearch, ShieldCheck, Menu, X, Store } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useSettings } from '@/context/SettingsContext';

export default function Navbar() {
  const { totalItems, subtotal } = useCart();
  const { settings } = useSettings();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

      <div className="w-full max-w-7xl 2xl:max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
        <div className="flex items-center justify-between h-16 sm:h-18 gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center text-white shadow-md shadow-orange-500/20 group-hover:scale-105 transition-transform overflow-hidden shrink-0">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt={settings.storeName} className="w-full h-full object-contain p-1" />
              ) : (
                <Sparkles className="w-6 h-6" />
              )}
            </div>
            <div>
              <span className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 group-hover:text-orange-600 transition-colors">
                {settings.storeName || 'DiDi Store'}
              </span>
              <p className="text-[10px] text-slate-500 font-medium hidden sm:block">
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
          <div className="flex items-center gap-2 sm:gap-3">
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
              className="relative flex items-center gap-2 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs sm:text-sm shadow-md shadow-orange-500/25 transition active:scale-95"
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
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition border border-slate-200"
              title="Cổng quản lý nội bộ"
            >
              <ShieldCheck className="w-4 h-4 text-slate-400" />
              <span className="hidden md:inline">Quản Lý</span>
            </Link>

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
              <Link
                onClick={() => setMobileMenuOpen(false)}
                href="/admin/login"
                className="flex items-center justify-center gap-2 w-full py-2.5 text-xs font-medium text-slate-500 bg-white border border-slate-200 rounded-lg"
              >
                <ShieldCheck className="w-4 h-4" />
                Đăng nhập nhân viên
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
