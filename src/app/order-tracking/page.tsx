'use client';

import React, { Suspense, useEffect, useState, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import VietQRModal from '@/components/VietQRModal';
import { Order, OrderStatus } from '@/lib/types';
import {
  PackageSearch,
  Search,
  CheckCircle2,
  Clock,
  Truck,
  Box,
  Check,
  XCircle,
  QrCode,
  Phone,
  MapPin,
  Calendar,
  Bell,
  RefreshCw,
} from 'lucide-react';
import Image from 'next/image';
import { useSettings } from '@/context/SettingsContext';

const STATUS_STEPS: { status: OrderStatus; label: string; desc: string; icon: any }[] = [
  { status: 'pending', label: 'Chờ Tiếp Nhận', desc: 'Quầy thu ngân đã nhận đơn', icon: Clock },
  { status: 'confirmed', label: 'Đã Tiếp Nhận', desc: 'Thu ngân đã duyệt đơn', icon: CheckCircle2 },
  { status: 'preparing', label: 'Đang Chuẩn Bị', desc: 'Đang chuẩn bị món tại chỗ', icon: Box },
  { status: 'shipping', label: 'Sẵn Sàng Nhận', desc: 'Mời lại quầy nhận món', icon: Bell },
  { status: 'completed', label: 'Hoàn Thành', desc: 'Đã nhận đồ hoàn tất', icon: Check },
];

function OrderTrackingContent() {
  const { settings } = useSettings();
  const searchParams = useSearchParams();
  const initialCode = searchParams.get('code') || '';

  const [inputQuery, setInputQuery] = useState(initialCode);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searched, setSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Selected order for VietQR modal
  const [qrOrder, setQrOrder] = useState<Order | null>(null);

  // ETag cache reference to support 304 Not Modified and save Vercel serverless resources
  const lastEtagRef = useRef<string>('');
  const activeQueryRef = useRef<string>(initialCode);

  const fetchOrders = useCallback(async (query: string, isSilent = false) => {
    if (!query.trim()) return;
    if (!isSilent) {
      setLoading(true);
      setErrorMsg('');
    } else {
      setIsRefreshing(true);
    }

    try {
      const isPhone = /^[0-9+]+$/.test(query.trim());
      const url = isPhone
        ? `/api/orders?phone=${encodeURIComponent(query.trim())}`
        : `/api/orders?code=${encodeURIComponent(query.trim())}`;

      const headers: Record<string, string> = {};
      if (isSilent && lastEtagRef.current) {
        headers['If-None-Match'] = lastEtagRef.current;
      }

      const res = await fetch(url, { headers });

      // 304 Not Modified: Order status hasn't changed, zero data transfer and zero re-renders!
      if (res.status === 304) {
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Lỗi tra cứu đơn hàng');
      }

      const newEtag = res.headers.get('ETag');
      if (newEtag) {
        lastEtagRef.current = newEtag;
      }

      setOrders(data);
      setSearched(true);
      activeQueryRef.current = query.trim();
    } catch (err: any) {
      if (!isSilent) {
        setErrorMsg(err.message || 'Không tìm thấy đơn hàng');
        setOrders([]);
        setSearched(true);
      }
    } finally {
      if (!isSilent) setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode) {
      activeQueryRef.current = initialCode;
      fetchOrders(initialCode);
    }
  }, [initialCode, fetchOrders]);

  // Optimal real-time synchronization:
  // 1. Instant cross-tab sync via BroadcastChannel (0 requests)
  // 2. Instant cross-tab sync via localStorage storage event (0 requests)
  // 3. Smart adaptive polling with visibility detection & 304 Not Modified (minimized Vercel load)
  useEffect(() => {
    // 1. Instant BroadcastChannel
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('didi_order_channel');
      bc.onmessage = (event) => {
        if (event.data?.type === 'order_status_updated' && event.data?.order) {
          const updated = event.data.order;
          setOrders((prev) =>
            prev.map((o) => (o.id === updated.id || o.code.toLowerCase() === updated.code.toLowerCase() ? updated : o))
          );
        }
      };
    } catch {}

    // 2. Instant localStorage event
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'didi_last_order_update' && e.newValue) {
        try {
          const info = JSON.parse(e.newValue);
          setOrders((prev) =>
            prev.map((o) =>
              o.id === info.id || o.code.toLowerCase() === info.code.toLowerCase()
                ? { ...o, orderStatus: info.orderStatus, paymentStatus: info.paymentStatus }
                : o
            )
          );
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);

    // 3. Smart adaptive polling for separate devices
    let timer: NodeJS.Timeout | null = null;

    const allFinished =
      orders.length > 0 &&
      orders.every((o) => o.orderStatus === 'completed' || o.orderStatus === 'cancelled');

    const schedulePoll = () => {
      if (timer) clearInterval(timer);
      // If order is completed or cancelled, stop polling completely to eliminate 100% idle load!
      if (allFinished) return;

      timer = setInterval(() => {
        // Only query when user is currently viewing the page
        if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
          const q = activeQueryRef.current;
          if (q) {
            fetchOrders(q, true);
          }
        }
      }, 15000); // 15 seconds lightweight ETag check (304 Not Modified when unchanged)
    };

    if (!allFinished && activeQueryRef.current) {
      schedulePoll();
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        const q = activeQueryRef.current;
        if (q) fetchOrders(q, true);
        if (!allFinished) schedulePoll();
      } else {
        if (timer) clearInterval(timer);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (bc) bc.close();
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (timer) clearInterval(timer);
    };
  }, [orders, fetchOrders]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    activeQueryRef.current = inputQuery.trim();
    fetchOrders(inputQuery);
  };

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const getStepIndex = (status: OrderStatus) => {
    if (status === 'cancelled') return -1;
    return STATUS_STEPS.findIndex((s) => s.status === status);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 w-full max-w-7xl 2xl:max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12">
        {/* Header */}
        <div className="text-center max-w-xl mx-auto space-y-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mx-auto shadow-sm">
            <PackageSearch className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            Tra Cứu Trạng Thái Đơn Hàng
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Nhập <strong className="text-slate-800">Số điện thoại</strong> đã đặt hàng hoặc{' '}
            <strong className="text-slate-800">Mã đơn hàng (VD: DIDI-1001)</strong> để kiểm tra tiến trình giao hàng ngay lập tức.
          </p>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="max-w-xl mx-auto mb-10">
          <div className="flex items-center gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-md focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500/20 transition">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Nhập số điện thoại (09xxx) hoặc mã đơn hàng (DIDI-xxxx)..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-transparent focus:outline-none text-slate-800 font-medium"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow transition"
            >
              {loading ? 'Đang tìm...' : 'Tra cứu'}
            </button>
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-600 text-center mt-3 font-medium">{errorMsg}</p>
          )}
        </form>

        {/* Results */}
        {loading ? (
          <div className="space-y-4 max-w-3xl mx-auto">
            <div className="h-40 bg-white rounded-2xl border border-slate-200 animate-pulse"></div>
          </div>
        ) : searched && orders.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 max-w-md mx-auto space-y-3">
            <div className="w-14 h-14 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto text-xl">
              📦
            </div>
            <h3 className="font-bold text-sm text-slate-900">Không tìm thấy đơn hàng nào</h3>
            <p className="text-xs text-slate-500">
              Vui lòng kiểm tra lại số điện thoại hoặc mã đơn hàng đã nhập chính xác chưa nhé.
            </p>
          </div>
        ) : (
          <div className="space-y-8 max-w-4xl mx-auto">
            {orders.map((order) => {
              const currentStep = getStepIndex(order.orderStatus);
              const isCancelled = order.orderStatus === 'cancelled';

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden"
                >
                  {/* Card Header */}
                  <div className="bg-slate-900 text-white p-4 sm:p-6 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-lg sm:text-xl font-mono text-orange-400">
                          #{order.code}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            isCancelled
                              ? 'bg-rose-500 text-white'
                              : order.orderStatus === 'completed'
                              ? 'bg-emerald-500 text-white'
                              : 'bg-amber-400 text-slate-950'
                          }`}
                        >
                          {isCancelled
                            ? 'Đã hủy'
                            : STATUS_STEPS.find((s) => s.status === order.orderStatus)?.label ||
                              order.orderStatus}
                        </span>

                        {!isCancelled && order.orderStatus !== 'completed' && (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-950 text-emerald-300 border border-emerald-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                            <span>Đang cập nhật trực tiếp</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Đặt lúc: {new Date(order.createdAt).toLocaleString('vi-VN')}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => fetchOrders(activeQueryRef.current || order.code, false)}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition active:scale-95 text-xs flex items-center gap-1.5"
                        title="Làm mới trạng thái đơn hàng"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-orange-400' : ''}`} />
                        <span className="hidden sm:inline">Làm mới</span>
                      </button>

                      <div className="text-right">
                        <span className="text-xs text-slate-400 block">Tổng tiền:</span>
                        <span className="text-lg sm:text-xl font-black text-orange-400">
                          {formatPrice(order.finalAmount)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 sm:p-6 space-y-6">
                    {/* Status Timeline */}
                    {isCancelled ? (
                      <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-3">
                        <XCircle className="w-6 h-6 text-rose-600 shrink-0" />
                        <div>
                          <h4 className="font-bold">Đơn hàng này đã bị hủy</h4>
                          <p className="text-rose-600 mt-0.5">
                            Nếu cần hỗ trợ thêm, quý khách vui lòng liên hệ hotline: {settings.hotline || '0988.123.456'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="py-2">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">
                          Tiến Trình Đơn Hàng
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-4 relative">
                          {STATUS_STEPS.map((step, idx) => {
                            const isDone = currentStep >= idx;
                            const isCurrent = currentStep === idx;
                            const Icon = step.icon;

                            return (
                              <div
                                key={step.status}
                                className={`p-3 rounded-2xl border text-center flex flex-col items-center justify-center transition-all ${
                                  isCurrent
                                    ? 'bg-orange-50 border-orange-400 ring-2 ring-orange-400/20 text-orange-950'
                                    : isDone
                                    ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                                    : 'bg-slate-50 border-slate-200 text-slate-400'
                                }`}
                              >
                                <div
                                  className={`w-8 h-8 rounded-full flex items-center justify-center mb-1.5 ${
                                    isCurrent
                                      ? 'bg-orange-500 text-white animate-bounce'
                                      : isDone
                                      ? 'bg-emerald-500 text-white'
                                      : 'bg-slate-200 text-slate-400'
                                  }`}
                                >
                                  <Icon className="w-4 h-4" />
                                </div>
                                <span className="font-bold text-xs">{step.label}</span>
                                <span className="text-[10px] opacity-75 hidden sm:block mt-0.5">
                                  {step.desc}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Customer & Delivery details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
                      <div className="space-y-1.5">
                        <span className="font-bold text-slate-700 block">Thông Tin Người Nhận:</span>
                        <p className="font-semibold text-slate-900">{order.customerName}</p>
                        <p className="text-slate-600 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-orange-500" />
                          <span>{order.customerPhone}</span>
                        </p>
                        <p className="text-slate-600 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                          <span>Dùng tại chỗ / Nhận tại quầy DiDi Store</span>
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <span className="font-bold text-slate-700 block">Thanh Toán:</span>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-600">Hình thức:</span>
                          <span className="font-bold text-slate-900">
                            {order.paymentMethod === 'banking' ? 'Chuyển khoản VietQR' : 'Tiền mặt tại quầy'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-600">Trạng thái:</span>
                          <span
                            className={`font-black px-2 py-0.5 rounded text-[10px] ${
                              order.paymentStatus === 'paid'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {order.paymentStatus === 'paid' ? 'ĐÃ THANH TOÁN' : 'CHƯA THANH TOÁN'}
                          </span>
                        </div>

                        {/* Pay with QR trigger if unpaid banking */}
                        {order.paymentMethod === 'banking' && order.paymentStatus !== 'paid' && (
                          <div className="pt-2">
                            <button
                              type="button"
                              onClick={() => setQrOrder(order)}
                              className="py-1.5 px-3 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              <span>Quét Mã QR Thanh Toán Ngay</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Order Items Table */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Danh Sách Món Trong Đơn
                      </h4>
                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                        {order.items.map((item, i) => (
                          <div key={i} className="p-3 flex items-center gap-3">
                            <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                              <Image
                                src={item.productImage}
                                alt={item.productName}
                                fill
                                sizes="48px"
                                className="object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h5 className="font-bold text-xs text-slate-900 truncate">
                                {item.productName}
                              </h5>
                              <p className="text-[11px] text-slate-500">
                                {formatPrice(item.price)} × {item.quantity}
                              </p>
                            </div>
                            <div className="font-black text-xs text-slate-900">
                              {formatPrice(item.subtotal)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />

      {/* VietQR modal for paying unpaid banking orders */}
      {qrOrder && (
        <VietQRModal
          orderCode={qrOrder.code}
          amount={qrOrder.finalAmount}
          qrUrl={`https://img.vietqr.io/image/MB-0988123456-compact2.png?amount=${qrOrder.finalAmount}&addInfo=DIDI%20${qrOrder.code}&accountName=DIDISTORE%20VN`}
          bankName="MB Bank (Ngân hàng Quân Đội)"
          bankAccount="0988123456"
          bankOwner="DIDISTORE VN"
          onClose={() => setQrOrder(null)}
        />
      )}
    </div>
  );
}

export default function OrderTrackingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 p-12 text-center text-xs">Đang tải trang tra cứu...</div>}>
      <OrderTrackingContent />
    </Suspense>
  );
}
