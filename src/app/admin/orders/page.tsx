'use client';

import React, { Suspense, useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Package,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Truck,
  Box,
  Check,
  XCircle,
  Eye,
  Printer,
  ChevronDown,
  Phone,
  MapPin,
  Calendar,
  RotateCcw,
  ArrowUpDown,
  RefreshCw,
  Volume2,
  VolumeX,
  Bell,
  Trash2,
} from 'lucide-react';
import { Order, OrderStatus, PaymentStatus, User } from '@/lib/types';
import Image from 'next/image';
import Pagination from '@/components/Pagination';
import SmartSelect from '@/components/SmartSelect';
import OrderInvoiceModal from '@/components/OrderInvoiceModal';
import { useOrderNotification } from '@/context/OrderNotificationContext';

const STATUS_TABS: { key: string; label: string }[] = [
  { key: 'all', label: 'Tất cả đơn' },
  { key: 'pending', label: 'Chờ xác nhận' },
  { key: 'confirmed', label: 'Đã xác nhận' },
  { key: 'preparing', label: 'Đang chuẩn bị' },
  { key: 'shipping', label: 'Đang giao' },
  { key: 'completed', label: 'Hoàn thành' },
  { key: 'cancelled', label: 'Đã hủy' },
];

function OrdersContent() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get('status') || 'all';
  const { pendingCount, soundEnabled, toggleSound, playNotificationSound } = useOrderNotification();

  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedStatus, setSelectedStatus] = useState(initialStatus);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Current logged in user for admin role checks
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Selected Order for Modal
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updating, setUpdating] = useState(false);

  // Delete Order confirmation modal
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Bulk Selection & Delete
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(new Set());
  const [bulkOrderDeleteModalOpen, setBulkOrderDeleteModalOpen] = useState(false);
  const [bulkOrderDeleting, setBulkOrderDeleting] = useState(false);

  // Print Order Invoice Modal
  const [orderToPrint, setOrderToPrint] = useState<Order | null>(null);

  // Check auth user
  useEffect(() => {
    async function checkUser() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setCurrentUser(data.user);
        }
      } catch {}
    }
    checkUser();
  }, []);

  const isAdmin = currentUser?.role === 'admin';

  // Smart filters & Pagination states
  const [channelFilter, setChannelFilter] = useState<'all' | 'pos' | 'online'>('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<'all' | 'banking' | 'cod'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday' | '7days' | 'month'>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'amount_desc' | 'amount_asc'>('newest');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);

  const handleDeleteOrder = async () => {
    if (!orderToDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/orders/${orderToDelete.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Lỗi khi xóa đơn hàng');
      }
      setOrders((prev) => prev.filter((o) => o.id !== orderToDelete.id && o.code !== orderToDelete.code));
      if (selectedOrder?.id === orderToDelete.id) {
        setSelectedOrder(null);
      }
      setOrderToDelete(null);
    } catch (err: any) {
      alert(err.message || 'Lỗi xóa đơn hàng');
    } finally {
      setDeleting(false);
    }
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const url = selectedStatus === 'all' ? '/api/orders' : `/api/orders?status=${selectedStatus}`;
      const res = await fetch(url);
      if (res.ok) {
        setOrders(await res.json());
      }
    } catch (e) {
      console.error('Error fetching orders:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();

    // Listen to new order event to auto-refresh orders list
    const handleNewOrder = () => {
      fetchOrders();
    };
    window.addEventListener('didi_new_order', handleNewOrder);
    return () => {
      window.removeEventListener('didi_new_order', handleNewOrder);
    };
  }, [selectedStatus]);

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const broadcastOrderUpdate = (updated: Order) => {
    if (typeof window !== 'undefined') {
      try {
        const bc = new BroadcastChannel('didi_order_channel');
        bc.postMessage({ type: 'order_status_updated', order: updated });
        bc.close();
      } catch {}
      try {
        localStorage.setItem(
          'didi_last_order_update',
          JSON.stringify({
            id: updated.id,
            code: updated.code,
            orderStatus: updated.orderStatus,
            paymentStatus: updated.paymentStatus,
            time: Date.now(),
          })
        );
      } catch {}
    }
  };

  const handleUpdateStatus = async (newStatus: OrderStatus) => {
    if (!selectedOrder) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/orders/${selectedOrder.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderStatus: newStatus }),
      });
      if (res.ok) {
        const updated = await res.json();
        setSelectedOrder(updated);
        setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
        broadcastOrderUpdate(updated);
      }
    } catch (e) {
      alert('Lỗi cập nhật trạng thái đơn');
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdatePaymentStatus = async (newPaymentStatus: PaymentStatus) => {
    if (!selectedOrder) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/orders/${selectedOrder.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentStatus: newPaymentStatus }),
      });
      if (res.ok) {
        const updated = await res.json();
        setSelectedOrder(updated);
        setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
        broadcastOrderUpdate(updated);
      }
    } catch (e) {
      alert('Lỗi cập nhật trạng thái thanh toán');
    } finally {
      setUpdating(false);
    }
  };

  // Bulk Selection Helpers
  const toggleSelectOrder = (id: string) => {
    setSelectedOrderIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllOrdersPage = () => {
    setSelectedOrderIds((prev) => {
      const next = new Set(prev);
      const allPageSelected = paginatedOrders.length > 0 && paginatedOrders.every((o) => next.has(o.id));
      if (allPageSelected) {
        paginatedOrders.forEach((o) => next.delete(o.id));
      } else {
        paginatedOrders.forEach((o) => next.add(o.id));
      }
      return next;
    });
  };

  const selectAllFilteredOrders = () => {
    setSelectedOrderIds(new Set(filteredOrders.map((o) => o.id)));
  };

  const clearOrderSelection = () => {
    setSelectedOrderIds(new Set());
  };

  const handleBulkDeleteOrders = async () => {
    if (selectedOrderIds.size === 0) return;
    setBulkOrderDeleting(true);
    try {
      const idsArray = Array.from(selectedOrderIds);
      const res = await fetch('/api/orders', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: idsArray }),
      });
      const data = await res.json();
      if (res.ok) {
        setOrders((prev) => prev.filter((o) => !selectedOrderIds.has(o.id)));
        setSelectedOrderIds(new Set());
        setBulkOrderDeleteModalOpen(false);
      } else {
        alert(data.error || 'Lỗi khi xóa nhiều đơn hàng');
      }
    } catch (e) {
      alert('Lỗi kết nối khi xóa đơn hàng');
    } finally {
      setBulkOrderDeleting(false);
    }
  };

  // Reset to page 1 whenever any filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedStatus, channelFilter, paymentStatusFilter, paymentMethodFilter, dateFilter, sortOrder]);

  const isFiltered =
    search.trim() !== '' ||
    selectedStatus !== 'all' ||
    channelFilter !== 'all' ||
    paymentStatusFilter !== 'all' ||
    paymentMethodFilter !== 'all' ||
    dateFilter !== 'all' ||
    sortOrder !== 'newest';

  const resetFilters = () => {
    setSearch('');
    setSelectedStatus('all');
    setChannelFilter('all');
    setPaymentStatusFilter('all');
    setPaymentMethodFilter('all');
    setDateFilter('all');
    setSortOrder('newest');
    setCurrentPage(1);
  };

  const channelOptions = [
    { value: 'all', label: 'Tất cả kênh', icon: '🏬' },
    { value: 'pos', label: 'Tại quầy (POS)', icon: '🍔' },
    { value: 'online', label: 'Khách Online', icon: '🌐' },
  ];

  const paymentStatusOptions = [
    { value: 'all', label: 'Tất cả thanh toán', icon: '💵' },
    { value: 'paid', label: 'Đã thu tiền', icon: '🟢' },
    { value: 'unpaid', label: 'Chưa thu tiền', icon: '🟡' },
  ];

  const paymentMethodOptions = [
    { value: 'all', label: 'Tất cả hình thức', icon: '💳' },
    { value: 'banking', label: 'VietQR / Chuyển khoản', icon: '📲' },
    { value: 'cod', label: 'Tiền mặt / Trực tiếp', icon: '💵' },
  ];

  const dateOptions = [
    { value: 'all', label: 'Toàn bộ thời gian', icon: '📅' },
    { value: 'today', label: 'Hôm nay', icon: '☀️' },
    { value: 'yesterday', label: 'Hôm qua', icon: '🌙' },
    { value: '7days', label: '7 ngày gần nhất', icon: '📆' },
    { value: 'month', label: 'Tháng này', icon: '🗓️' },
  ];

  const orderSortOptions = [
    { value: 'newest', label: 'Mới nhất', icon: '⚡' },
    { value: 'oldest', label: 'Cũ nhất', icon: '⏳' },
    { value: 'amount_desc', label: 'Giá trị: Cao → Thấp', icon: '💰' },
    { value: 'amount_asc', label: 'Giá trị: Thấp → Cao', icon: '🪙' },
  ];

  const filteredOrders = useMemo(() => {
    let result = orders.filter((o) => {
      // Search
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const matchCode = o.code.toLowerCase().includes(q);
        const matchName = o.customerName.toLowerCase().includes(q);
        const matchPhone = o.customerPhone.includes(q);
        if (!matchCode && !matchName && !matchPhone) return false;
      }

      // Channel
      if (channelFilter !== 'all' && o.channel !== channelFilter) return false;

      // Payment Status
      if (paymentStatusFilter !== 'all' && o.paymentStatus !== paymentStatusFilter) return false;

      // Payment Method
      if (paymentMethodFilter !== 'all' && o.paymentMethod !== paymentMethodFilter) return false;

      // Date Filter
      if (dateFilter !== 'all') {
        const orderDate = new Date(o.createdAt);
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfYesterday = new Date(startOfToday.getTime() - 86400000);

        if (dateFilter === 'today' && orderDate < startOfToday) return false;
        if (dateFilter === 'yesterday' && (orderDate < startOfYesterday || orderDate >= startOfToday)) return false;
        if (dateFilter === '7days' && orderDate < new Date(now.getTime() - 7 * 86400000)) return false;
        if (dateFilter === 'month') {
          const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
          if (orderDate < startOfMonth) return false;
        }
      }

      return true;
    });

    // Sorting
    result.sort((a, b) => {
      switch (sortOrder) {
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'amount_desc':
          return b.finalAmount - a.finalAmount;
        case 'amount_asc':
          return a.finalAmount - b.finalAmount;
        case 'newest':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

    return result;
  }, [orders, search, channelFilter, paymentStatusFilter, paymentMethodFilter, dateFilter, sortOrder]);

  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, currentPage, pageSize]);

  return (
    <div className="space-y-5 w-full">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
            <span>Quản Lý Đơn Hàng</span>
            {pendingCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-500 text-white animate-pulse flex items-center gap-1 shadow-sm">
                <Bell className="w-3.5 h-3.5" />
                {pendingCount} đơn mới
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500">
            Xem, xác nhận, cập nhật trạng thái đơn hàng và in hóa đơn cho khách
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
              soundEnabled
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
            }`}
            title="Bật/Tắt chuông báo khi có đơn mới"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-600" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundEnabled ? 'Chuông: Bật' : 'Chuông: Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={fetchOrders}
            className="px-3 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition flex items-center gap-1.5 shadow-2xs active:scale-95"
            title="Tải lại danh sách đơn hàng"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-orange-500' : 'text-slate-500'}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* Smart 1-Line Responsive Control & Filter Bar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
        {/* Row 1: Search + Smart Dropdowns */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Quick Search */}
          <div className="relative min-w-[180px] sm:min-w-[240px] flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã đơn, tên khách, SĐT..."
              className="w-full pl-9 pr-7 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          <SmartSelect
            label="Kênh"
            value={channelFilter}
            onChange={(val: any) => setChannelFilter(val)}
            options={channelOptions}
            searchPlaceholder="Tìm kênh..."
          />

          <SmartSelect
            label="Thu tiền"
            value={paymentStatusFilter}
            onChange={(val: any) => setPaymentStatusFilter(val)}
            options={paymentStatusOptions}
            searchPlaceholder="Tìm trạng thái thu tiền..."
          />

          <SmartSelect
            label="Hình thức"
            value={paymentMethodFilter}
            onChange={(val: any) => setPaymentMethodFilter(val)}
            options={paymentMethodOptions}
            searchPlaceholder="Tìm hình thức thanh toán..."
          />

          <SmartSelect
            label="Thời gian"
            value={dateFilter}
            onChange={(val: any) => setDateFilter(val)}
            options={dateOptions}
            searchPlaceholder="Tìm thời gian..."
          />

          <SmartSelect
            label="Sắp xếp"
            value={sortOrder}
            onChange={(val: any) => setSortOrder(val)}
            options={orderSortOptions}
            searchPlaceholder="Tìm kiểu sắp xếp..."
            align="right"
          />

          {/* Reset Filters button */}
          {isFiltered && (
            <button
              onClick={resetFilters}
              title="Đặt lại tất cả bộ lọc"
              className="px-3 py-2 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition flex items-center gap-1 shrink-0 whitespace-nowrap active:scale-95"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Xóa lọc ({filteredOrders.length}/{orders.length})</span>
            </button>
          )}
        </div>

        {/* Row 2: Status Tabs on 1 line */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-semibold no-scrollbar pt-2 border-t border-slate-100">
          {STATUS_TABS.map((tab) => {
            const isPendingTab = tab.key === 'pending';
            const badge = isPendingTab ? pendingCount : 0;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedStatus(tab.key)}
                className={`px-3 py-1.5 rounded-xl transition whitespace-nowrap active:scale-95 flex items-center gap-1.5 ${
                  selectedStatus === tab.key
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                {badge > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                      selectedStatus === tab.key
                        ? 'bg-white text-orange-600'
                        : 'bg-rose-500 text-white animate-pulse'
                    }`}
                  >
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden w-full">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400 animate-pulse">
            Đang tải danh sách đơn hàng...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400 space-y-2">
            <Package className="w-8 h-8 mx-auto text-slate-300" />
            <p>Không có đơn hàng nào khớp với bộ lọc</p>
            {isFiltered && (
              <button
                onClick={resetFilters}
                className="text-xs font-bold text-orange-600 hover:underline"
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>
        ) : (
          <div>
            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                  <tr>
                    {isAdmin && (
                      <th className="py-3 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={paginatedOrders.length > 0 && paginatedOrders.every((o) => selectedOrderIds.has(o.id))}
                          onChange={toggleSelectAllOrdersPage}
                          className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 border-slate-300 cursor-pointer"
                          title="Chọn tất cả trang này"
                        />
                      </th>
                    )}
                    <th className="py-3 px-3 w-14 text-center">STT</th>
                    <th className="py-3 px-4">Mã đơn</th>
                    <th className="py-3 px-4">Khách hàng</th>
                    <th className="py-3 px-4">Kênh</th>
                    <th className="py-3 px-4">Tổng tiền</th>
                    <th className="py-3 px-4">Thanh toán</th>
                    <th className="py-3 px-4">Trạng thái đơn</th>
                    <th className="py-3 px-4">Thời gian</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedOrders.map((ord, idx) => {
                    const stt = (currentPage - 1) * pageSize + idx + 1;
                    const isSelected = selectedOrderIds.has(ord.id);

                    return (
                      <tr
                        key={ord.id}
                        className={`transition ${isSelected ? 'bg-orange-50/70' : 'hover:bg-slate-50/80'}`}
                      >
                        {isAdmin && (
                          <td className="py-3 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectOrder(ord.id)}
                              className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 border-slate-300 cursor-pointer"
                            />
                          </td>
                        )}
                        <td className="py-3 px-3 text-center font-bold text-slate-400 font-mono text-[11px]">
                          {stt}
                        </td>
                        <td className="py-3 px-4 font-mono font-black text-slate-900">
                          #{ord.code}
                        </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-800">{ord.customerName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{ord.customerPhone}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            ord.channel === 'pos'
                              ? 'bg-purple-100 text-purple-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {ord.channel === 'pos' ? 'Tại quầy' : 'Online'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-black text-orange-600">
                        {formatPrice(ord.finalAmount)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              ord.paymentStatus === 'paid'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {ord.paymentStatus === 'paid' ? 'Đã thu tiền' : 'Chưa thu'}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {ord.paymentMethod === 'banking' ? 'VietQR' : 'COD'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            ord.orderStatus === 'completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : ord.orderStatus === 'cancelled'
                              ? 'bg-rose-100 text-rose-800'
                              : ord.orderStatus === 'shipping'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {STATUS_TABS.find((t) => t.key === ord.orderStatus)?.label || ord.orderStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-400 text-[11px]">
                        {new Date(ord.createdAt).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedOrder(ord)}
                            className="px-2.5 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold text-xs transition inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Chi tiết</span>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setOrderToPrint(ord);
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
                            title="In hóa đơn"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setOrderToDelete(ord);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                              title="Xóa đơn hàng (Admin)"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="block sm:hidden divide-y divide-slate-100">
              {paginatedOrders.map((ord, idx) => {
                const stt = (currentPage - 1) * pageSize + idx + 1;
                const isSelected = selectedOrderIds.has(ord.id);

                return (
                  <div
                    key={ord.id}
                    onClick={() => setSelectedOrder(ord)}
                    className={`p-4 space-y-2.5 active:bg-slate-50 transition cursor-pointer ${
                      isSelected ? 'bg-orange-50/70' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {isAdmin && (
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onClick={(e) => e.stopPropagation()}
                            onChange={() => toggleSelectOrder(ord.id)}
                            className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 border-slate-300 cursor-pointer"
                          />
                        )}
                        <span className="text-[11px] font-bold font-mono text-slate-400">#{stt}</span>
                        <span className="font-mono font-black text-slate-900 text-sm">
                          #{ord.code}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          ord.orderStatus === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : ord.orderStatus === 'cancelled'
                            ? 'bg-rose-100 text-rose-800'
                            : ord.orderStatus === 'shipping'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {STATUS_TABS.find((t) => t.key === ord.orderStatus)?.label || ord.orderStatus}
                      </span>
                    </div>

                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-800">{ord.customerName}</span>
                      <span className="text-slate-400 font-mono ml-1">({ord.customerPhone})</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        ord.channel === 'pos'
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {ord.channel === 'pos' ? 'Tại quầy' : 'Online'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          ord.paymentStatus === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {ord.paymentStatus === 'paid' ? 'Đã thu tiền' : 'Chưa thu'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {ord.paymentMethod === 'banking' ? 'VietQR' : 'COD'}
                      </span>
                    </div>
                    <span className="font-black text-sm text-orange-600">
                      {formatPrice(ord.finalAmount)}
                    </span>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-50">
                    <span>{new Date(ord.createdAt).toLocaleDateString('vi-VN')} {new Date(ord.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOrderToPrint(ord);
                        }}
                        className="text-slate-500 hover:text-slate-800 p-1"
                        title="In hóa đơn"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOrderToDelete(ord);
                          }}
                          className="text-rose-500 hover:text-rose-700 font-semibold p-1"
                          title="Xóa đơn hàng"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <span className="text-orange-600 font-bold flex items-center gap-1">
                        Xem chi tiết →
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
            </div>

            {/* Pagination */}
            <Pagination
              currentPage={currentPage}
              totalItems={filteredOrders.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[20, 50, 100]}
            />
          </div>
        )}
      </div>

      {/* Detail & Action Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white px-4 py-3.5 sm:p-5 flex items-center justify-between shrink-0">
              <div className="min-w-0 pr-2">
                <h3 className="font-black text-sm sm:text-base flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <span>Chi Tiết Đơn Hàng</span>
                  <span className="text-orange-400 font-mono">#{selectedOrder.code}</span>
                </h3>
                <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                  Kênh: {selectedOrder.channel === 'pos' ? 'Bán tại quầy' : 'Khách đặt online'} • {new Date(selectedOrder.createdAt).toLocaleString('vi-VN')}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white shrink-0"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 sm:space-y-5 text-xs flex-1">
              {/* Customer info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                <div className="space-y-1 min-w-0">
                  <span className="text-slate-400 block font-semibold">Khách hàng:</span>
                  <p className="font-bold text-slate-900 break-words">{selectedOrder.customerName}</p>
                  <p className="font-mono text-slate-600">{selectedOrder.customerPhone}</p>
                </div>
                <div className="space-y-1 min-w-0">
                  <span className="text-slate-400 block font-semibold">Địa chỉ giao:</span>
                  <p className="text-slate-800 break-words">{selectedOrder.customerAddress || 'Tại quầy'}</p>
                  {selectedOrder.notes && (
                    <p className="text-amber-700 italic break-words">Ghi chú: {selectedOrder.notes}</p>
                  )}
                </div>
              </div>

              {/* Status Update Quick Buttons */}
              <div className="space-y-2">
                <span className="font-bold text-slate-700 block">
                  Cập nhật trạng thái đơn hàng:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(['pending', 'confirmed', 'preparing', 'shipping', 'completed', 'cancelled'] as OrderStatus[]).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={updating || selectedOrder.orderStatus === st}
                        onClick={() => handleUpdateStatus(st)}
                        className={`px-3 py-1.5 rounded-xl font-bold transition text-xs ${
                          selectedOrder.orderStatus === st
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {STATUS_TABS.find((t) => t.key === st)?.label || st}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Payment toggle */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-orange-50 rounded-xl border border-orange-200">
                <div>
                  <span className="font-bold text-slate-800 block">Trạng thái thanh toán:</span>
                  <span className="text-slate-500">
                    Hình thức: {selectedOrder.paymentMethod === 'banking' ? 'VietQR' : 'Tiền mặt / COD'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={updating}
                  onClick={() =>
                    handleUpdatePaymentStatus(
                      selectedOrder.paymentStatus === 'paid' ? 'unpaid' : 'paid'
                    )
                  }
                  className={`px-3 py-2 sm:py-1.5 rounded-xl font-black text-xs transition text-center shrink-0 ${
                    selectedOrder.paymentStatus === 'paid'
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-amber-500 text-white hover:bg-amber-600'
                  }`}
                >
                  {selectedOrder.paymentStatus === 'paid' ? '✓ ĐÃ THANH TOÁN (Bấm để đổi)' : 'CHƯA THU TIỀN (Bấm đã thu)'}
                </button>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                <span className="font-bold text-slate-700 block">Sản phẩm trong đơn:</span>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                  {selectedOrder.items.map((it, idx) => (
                    <div key={idx} className="p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                          <Image src={it.productImage} alt={it.productName} fill sizes="40px" className="object-cover" />
                        </div>
                        <div>
                          <h5 className="font-bold text-slate-900 line-clamp-1">{it.productName}</h5>
                          <span className="text-[11px] text-slate-400">
                            {formatPrice(it.price)} × {it.quantity}
                          </span>
                        </div>
                      </div>
                      <span className="font-black text-slate-900">{formatPrice(it.subtotal)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Calculation */}
              <div className="p-3 bg-slate-50 rounded-xl space-y-1 font-semibold text-slate-600">
                <div className="flex justify-between">
                  <span>Tiền hàng:</span>
                  <span>{formatPrice(selectedOrder.totalAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Phí ship:</span>
                  <span>{formatPrice(selectedOrder.shippingFee)}</span>
                </div>
                {selectedOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Giảm giá:</span>
                    <span>-{formatPrice(selectedOrder.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-black text-orange-600 pt-1 border-t border-slate-200">
                  <span>Tổng cộng:</span>
                  <span>{formatPrice(selectedOrder.finalAmount)}</span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setOrderToDelete(selectedOrder);
                    }}
                    className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs rounded-xl flex items-center gap-1.5 transition active:scale-95"
                  >
                    <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-600" />
                    <span>Xóa Đơn</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setOrderToPrint(selectedOrder)}
                  className="px-3.5 sm:px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition"
                >
                  <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>In Hóa Đơn</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-3.5 sm:px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal for Admin */}
      {orderToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl border border-rose-200">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-black text-slate-900 text-base">Xác Nhận Xóa Đơn Hàng?</h3>
              <p className="text-xs text-slate-500">
                Bạn có chắc chắn muốn xóa vĩnh viễn đơn hàng{' '}
                <strong className="text-slate-900 font-mono">#{orderToDelete.code}</strong> của khách{' '}
                <strong className="text-slate-900">{orderToDelete.customerName}</strong> ({formatPrice(orderToDelete.finalAmount)})?
              </p>
              <p className="text-[11px] text-rose-600 font-medium pt-1">
                ⚠️ Thao tác này dành riêng cho Admin và không thể hoàn tác!
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setOrderToDelete(null)}
                className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteOrder}
                className="flex-1 py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs shadow-md transition flex items-center justify-center gap-1.5"
              >
                {deleting ? 'Đang xóa...' : 'Xác Nhận Xóa'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Bulk Action Bar for Orders */}
      {isAdmin && selectedOrderIds.size > 0 && (
        <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] sm:w-auto max-w-lg bg-slate-900 text-white px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-2xl shadow-2xl flex items-center justify-between sm:justify-start gap-2.5 sm:gap-4 border border-slate-700 animate-in slide-in-from-bottom-5 duration-200 text-xs">
          <span className="font-bold flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-orange-500 text-white flex items-center justify-center text-[10px]">
              {selectedOrderIds.size}
            </span>
            <span>Đã chọn {selectedOrderIds.size} đơn hàng</span>
          </span>

          <div className="h-4 w-px bg-slate-700 hidden sm:block" />

          {selectedOrderIds.size < filteredOrders.length && (
            <button
              type="button"
              onClick={selectAllFilteredOrders}
              className="text-orange-400 hover:text-orange-300 font-semibold underline underline-offset-2 hidden sm:inline"
            >
              Chọn tất cả ({filteredOrders.length})
            </button>
          )}

          <button
            type="button"
            onClick={clearOrderSelection}
            className="text-slate-400 hover:text-white"
          >
            Bỏ chọn
          </button>

          <button
            type="button"
            onClick={() => setBulkOrderDeleteModalOpen(true)}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl flex items-center gap-1.5 shadow-sm active:scale-95 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa ({selectedOrderIds.size})</span>
          </button>
        </div>
      )}

      {/* Bulk Delete Orders Modal */}
      {bulkOrderDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-black text-slate-900">
                Xác Nhận Xóa {selectedOrderIds.size} Đơn Hàng?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Bạn có chắc chắn muốn xóa vĩnh viễn <strong>{selectedOrderIds.size}</strong> đơn hàng đã chọn không?
              </p>
              <p className="text-[11px] text-rose-600 font-medium pt-1">
                ⚠️ Thao tác này dành riêng cho Admin và không thể hoàn tác!
              </p>
            </div>

            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBulkOrderDeleteModalOpen(false)}
                disabled={bulkOrderDeleting}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
              >
                Hủy Bỏ
              </button>
              <button
                type="button"
                onClick={handleBulkDeleteOrders}
                disabled={bulkOrderDeleting}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow transition flex items-center justify-center gap-1.5"
              >
                {bulkOrderDeleting ? 'Đang xóa...' : `Xóa ${selectedOrderIds.size} Đơn`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Invoice Modal with Store Config & Tracking QR Code */}
      {orderToPrint && (
        <OrderInvoiceModal
          order={orderToPrint}
          onClose={() => setOrderToPrint(null)}
        />
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-slate-500">Đang tải trang đơn hàng...</div>}>
      <OrdersContent />
    </Suspense>
  );
}
