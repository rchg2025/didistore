'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, ShieldCheck, Phone, MapPin, Clock } from 'lucide-react';
import { useSettings } from '@/context/SettingsContext';

export default function Footer() {
  const { settings } = useSettings();

  return (
    <footer className="bg-slate-900 text-slate-400 py-8 border-t border-slate-800 text-xs">
      <div className="w-full max-w-7xl 2xl:max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-6 border-b border-slate-800">
          <div className="space-y-1.5 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center text-white font-bold overflow-hidden shrink-0 shadow-sm">
                {settings.logoUrl ? (
                  <img src={settings.logoUrl} alt={settings.storeName} className="w-full h-full object-contain p-0.5" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
              </div>
              <span className="text-base font-black text-white">
                {settings.storeName || 'DiDi Store'}
              </span>
              <span className="text-[10px] bg-slate-800 text-orange-400 px-2 py-0.5 rounded font-bold">
                Bán Tại Quầy & Tại Chỗ
              </span>
            </div>
            <p className="text-slate-400 text-[11px]">
              {settings.slogan || 'Đặt hàng trực tiếp tại quầy: Tượng tô màu • Đất nặn sáng tạo • Nước uống • Nước hoa • Đồ ăn vặt'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-300">
            {settings.address && (
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                <span>{settings.address}</span>
              </span>
            )}
            {settings.hotline && (
              <span className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                <a href={`tel:${settings.hotline}`} className="hover:text-orange-400 transition font-medium">
                  Hotline: {settings.hotline}
                </a>
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              <span>{settings.openingHours || '08:00 - 22:00'}</span>
            </span>
          </div>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
          <p>© {new Date().getFullYear()} {settings.storeName || 'DiDi Store'}. Đặt hàng tại chỗ nhanh chóng không cần đăng nhập.</p>
          <div className="flex items-center gap-4">
            <Link href="/order-tracking" className="hover:text-orange-400 transition">
              Theo dõi đơn hàng
            </Link>
            <Link href="/admin/login" className="hover:text-white transition flex items-center gap-1 text-slate-400">
              <ShieldCheck className="w-3 h-3" />
              <span>Cổng Quản Trị</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
