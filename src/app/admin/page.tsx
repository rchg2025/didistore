'use client';

import React, { useEffect, useState } from 'react';
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  AlertTriangle,
  Package,
  Clock,
  ArrowRight,
  CheckCircle2,
  Users,
  Store,
} from 'lucide-react';
import Link from 'next/link';
import { DashboardStats, OrderStatus } from '@/lib/types';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await fetch('/api/stats');
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (e) {
        console.error('Failed to load stats', e);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="bg-white rounded-2xl p-8 text-center text-xs text-slate-500">
        Bạn không có quyền truy cập trang tổng quan này hoặc đã có lỗi xảy ra.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Title & Quick POS action */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">
            Bảng Tổng Quan Hoạt Động
          </h1>
          <p className="text-xs text-slate-500">
            Theo dõi doanh số, đơn hàng và tình trạng tồn kho của DiDi Store hôm nay
          </p>
        </div>

        <Link
          href="/admin/pos"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow-md shadow-orange-500/25 transition active:scale-95"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Vào Bán Hàng Tại Quầy (POS)</span>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500">Doanh thu hôm nay</span>
            <div className="text-xl font-black text-slate-900">
              {formatPrice(stats.todayRevenue)}
            </div>
            <span className="text-[11px] text-emerald-600 font-medium">
              {stats.todayOrdersCount} đơn hàng phát sinh
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0 border border-orange-100">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        {/* Month Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500">Doanh thu tháng này</span>
            <div className="text-xl font-black text-slate-900">
              {formatPrice(stats.monthRevenue)}
            </div>
            <span className="text-[11px] text-slate-400">Doanh thu tạm tính</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        {/* Pending Orders */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500">Đơn chờ xác nhận</span>
            <div className="text-xl font-black text-amber-600">
              {stats.pendingOrdersCount} đơn
            </div>
            <Link
              href="/admin/orders?status=pending"
              className="text-[11px] text-orange-600 hover:underline font-semibold"
            >
              Xem và duyệt đơn ngay →
            </Link>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        {/* Low Stock Warning */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500">Cảnh báo sắp hết hàng</span>
            <div className={`text-xl font-black ${stats.lowStockCount > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              {stats.lowStockCount} món
            </div>
            <Link
              href="/admin/products"
              className="text-[11px] text-slate-400 hover:text-slate-600 font-medium"
            >
              Tổng {stats.totalProducts} mặt hàng
            </Link>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 7 Days Revenue Trend */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="font-bold text-sm text-slate-900 mb-4 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-orange-500" />
          <span>Biểu Đồ Doanh Thu 7 Ngày Gần Nhất</span>
        </h3>

        <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-6">
          {stats.revenueByDays.map((d, i) => {
            const maxRev = Math.max(...stats.revenueByDays.map((x) => x.revenue), 100000);
            const heightPercent = Math.max(10, Math.round((d.revenue / maxRev) * 100));

            return (
              <div key={i} className="flex flex-col items-center gap-2 h-full justify-end group">
                <span className="text-[10px] font-bold text-slate-500 group-hover:text-orange-600 transition">
                  {d.revenue > 0 ? `${Math.round(d.revenue / 1000)}k` : '0đ'}
                </span>
                <div
                  style={{ height: `${heightPercent}%` }}
                  className="w-full max-w-[48px] bg-gradient-to-t from-orange-500 to-amber-400 rounded-xl group-hover:from-orange-600 group-hover:to-amber-500 transition-all shadow-xs"
                ></div>
                <span className="text-[11px] font-medium text-slate-400">{d.date}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two columns: Recent Orders & Top Selling */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Orders (8 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Package className="w-4 h-4 text-orange-500" />
              <span>Đơn Hàng Gần Đây</span>
            </h3>
            <Link
              href="/admin/orders"
              className="text-xs font-semibold text-orange-600 hover:underline"
            >
              Xem tất cả →
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {stats.recentOrders.map((ord) => (
              <div key={ord.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 font-mono">#{ord.code}</span>
                    <span className="text-slate-600 font-medium">{ord.customerName}</span>
                    {ord.channel === 'pos' && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-100 text-purple-700">
                        Tại quầy
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {new Date(ord.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} • {ord.items.length} món
                  </p>
                </div>

                <div className="text-right">
                  <div className="font-black text-slate-900">{formatPrice(ord.finalAmount)}</div>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mt-0.5 ${
                      ord.orderStatus === 'completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : ord.orderStatus === 'cancelled'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {ord.orderStatus}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Selling Products (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>Sản Phẩm Bán Chạy Nhất</span>
            </h3>
          </div>

          <div className="divide-y divide-slate-100">
            {stats.topSellingProducts.map((item, idx) => (
              <div key={item.product.id} className="py-2.5 flex items-center gap-3 text-xs">
                <span className="w-5 font-black text-slate-400 text-center">#{idx + 1}</span>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-slate-900 truncate">{item.product.name}</h4>
                  <p className="text-[11px] text-slate-500">
                    Đã bán: <strong className="text-orange-600">{item.soldCount}</strong> {item.product.unit}
                  </p>
                </div>
                <div className="font-black text-slate-900 text-right">
                  {formatPrice(item.revenue)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
