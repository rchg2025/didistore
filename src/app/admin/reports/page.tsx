'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, DollarSign, Package, Download } from 'lucide-react';
import { DashboardStats } from '@/lib/types';

export default function AdminReportsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await fetch('/api/stats');
        if (res.ok) setStats(await res.json());
      } catch (e) {
        console.error(e);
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
    return <div className="p-8 text-xs text-slate-400">Đang tải dữ liệu báo cáo...</div>;
  }

  if (!stats) {
    return <div className="p-8 text-xs text-slate-400">Không có dữ liệu báo cáo</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">
            Báo Cáo Doanh Thu & Hiệu Quả Kinh Doanh
          </h1>
          <p className="text-xs text-slate-500">
            Dành cho Quản Lý (Manager) và Quản Trị Viên (Admin)
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs font-semibold text-slate-500">Tổng doanh thu hôm nay</span>
          <div className="text-2xl font-black text-orange-600">
            {formatPrice(stats.todayRevenue)}
          </div>
          <p className="text-[11px] text-slate-400">{stats.todayOrdersCount} đơn hàng thành công</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs font-semibold text-slate-500">Doanh thu tháng này</span>
          <div className="text-2xl font-black text-emerald-600">
            {formatPrice(stats.monthRevenue)}
          </div>
          <p className="text-[11px] text-slate-400">Ước tính lợi nhuận: ~{formatPrice(Math.round(stats.monthRevenue * 0.45))}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs font-semibold text-slate-500">Tổng sản phẩm kinh doanh</span>
          <div className="text-2xl font-black text-slate-900">
            {stats.totalProducts} mặt hàng
          </div>
          <p className="text-[11px] text-amber-600">{stats.lowStockCount} mặt hàng cần nhập thêm</p>
        </div>
      </div>

      {/* 7-day Breakdown Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <h3 className="font-bold text-sm text-slate-900">
          Chi Tiết Doanh Thu Theo Từng Ngày (7 Ngày Qua)
        </h3>

        {/* Desktop Table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
              <tr>
                <th className="py-2.5 px-4">Ngày</th>
                <th className="py-2.5 px-4">Số đơn hàng</th>
                <th className="py-2.5 px-4">Doanh thu</th>
                <th className="py-2.5 px-4">Ước tính lợi nhuận gộp (45%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.revenueByDays.map((d, i) => (
                <tr key={i} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-bold text-slate-800">{d.date}</td>
                  <td className="py-2.5 px-4 font-semibold text-slate-700">{d.orders} đơn</td>
                  <td className="py-2.5 px-4 font-black text-orange-600">{formatPrice(d.revenue)}</td>
                  <td className="py-2.5 px-4 font-mono text-emerald-600">
                    {formatPrice(Math.round(d.revenue * 0.45))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Card List */}
        <div className="block sm:hidden divide-y divide-slate-100 -mx-4">
          {stats.revenueByDays.map((d, i) => (
            <div key={i} className="p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-xs">{d.date}</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {d.orders} đơn hàng
                </span>
              </div>
              <div className="flex items-center justify-between text-xs bg-slate-50 p-2 rounded-xl">
                <div>
                  <span className="text-slate-400 text-[10px] block">Doanh thu</span>
                  <span className="font-black text-orange-600">{formatPrice(d.revenue)}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 text-[10px] block">Lợi nhuận gộp (~45%)</span>
                  <span className="font-mono font-bold text-emerald-600">{formatPrice(Math.round(d.revenue * 0.45))}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
