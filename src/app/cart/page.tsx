'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
const VietQRModal = dynamic(() => import('@/components/VietQRModal'), { ssr: false });
import { useCart } from '@/context/CartContext';
import Image from 'next/image';
import Link from 'next/link';
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  QrCode,
  CheckCircle2,
  AlertCircle,
  Banknote,
  Store,
  Clock,
} from 'lucide-react';
import { PaymentMethod } from '@/lib/types';

export default function CartPage() {
  const { items, updateQuantity, removeFromCart, clearCart, subtotal, totalItems } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('banking');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdOrder, setCreatedOrder] = useState<any>(null);
  const [vietQrUrl, setVietQrUrl] = useState<string>('');
  const [showQrModal, setShowQrModal] = useState(false);

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (items.length === 0) {
      setErrorMsg('Bạn chưa chọn sản phẩm nào!');
      return;
    }

    const finalCustomerName = customerName.trim() || 'Khách lẻ';

    setIsSubmitting(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: finalCustomerName,
          customerPhone: customerPhone.trim() || 'Tại quầy',
          customerAddress: 'Dùng tại chỗ / Nhận tại quầy DiDi Store',
          notes: notes.trim(),
          paymentMethod,
          shippingFee: 0,
          discountAmount: 0,
          items: items.map((i) => ({
            productId: i.productId,
            productName: i.productName,
            productImage: i.productImage,
            price: i.price,
            quantity: i.quantity,
            subtotal: i.subtotal,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Đặt hàng thất bại');
      }

      setCreatedOrder(data.order);
      setVietQrUrl(data.vietQrUrl);
      clearCart();

      // Instant 0ms cross-tab notification to Admin screens (0 network requests)
      if (typeof window !== 'undefined' && data.order) {
        try {
          const bc = new BroadcastChannel('didi_order_channel');
          bc.postMessage({ type: 'new_order_created', order: data.order });
          bc.close();
        } catch {}
        try {
          localStorage.setItem(
            'didi_new_order_event',
            JSON.stringify({ order: data.order, time: Date.now() })
          );
        } catch {}
      }

      if (paymentMethod === 'banking' && data.vietQrUrl) {
        setShowQrModal(true);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Đã có lỗi xảy ra khi gửi đơn');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 w-full max-w-7xl 2xl:max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-6 sm:py-10">
        {/* Title */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Link href="/" className="hover:text-orange-600">Trang chủ</Link>
            <span>/</span>
            <span className="text-slate-800 font-semibold">Đơn đặt hàng</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
            <span>Chi Tiết Đơn Đặt Hàng</span>
            <span className="text-xs font-bold text-orange-700 bg-orange-100 px-2.5 py-0.5 rounded-full">
              Nhận tại quầy / bàn
            </span>
          </h1>
        </div>

        {/* Success State if Order Placed */}
        {createdOrder ? (
          <div className="max-w-md mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-emerald-200 shadow-xl text-center space-y-5 animate-in fade-in">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-1">
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full uppercase">
                Đã đặt hàng thành công
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 pt-1">
                Đơn Của Bạn: <span className="text-orange-600 font-mono">#{createdOrder.code}</span>
              </h2>
              <p className="text-xs text-slate-500">
                Khách: <strong className="text-slate-800">{createdOrder.customerName}</strong>
                {createdOrder.customerPhone && createdOrder.customerPhone !== 'Tại quầy' && (
                  <span> • SĐT/Bàn: {createdOrder.customerPhone}</span>
                )}
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Số lượng sản phẩm:</span>
                <span className="font-bold text-slate-900">
                  {createdOrder.items.reduce((s: number, i: any) => s + i.quantity, 0)} sản phẩm
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tổng tiền cần thanh toán:</span>
                <span className="font-black text-orange-600 text-sm">
                  {formatPrice(createdOrder.finalAmount)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Hình thức:</span>
                <span className="font-bold text-slate-800">
                  {createdOrder.paymentMethod === 'banking' ? 'Chuyển khoản VietQR' : 'Tiền mặt tại quầy'}
                </span>
              </div>
            </div>

            {/* If Banking, trigger QR Modal */}
            {createdOrder.paymentMethod === 'banking' && vietQrUrl && (
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-left space-y-2.5">
                <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                  <QrCode className="w-4 h-4 text-orange-600" />
                  <span>Quét mã VietQR chuyển khoản nhanh:</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  className="w-full py-2.5 px-4 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow transition flex items-center justify-center gap-2"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Mở Mã QR Thanh Toán Ngay</span>
                </button>
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row gap-2">
              <Link
                href={`/order-tracking?code=${createdOrder.code}`}
                className="flex-1 py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow transition flex items-center justify-center gap-1.5"
              >
                <span>Xem Tiến Trình Chuẩn Bị</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/"
                className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition text-center"
              >
                Đặt Thêm Sản Phẩm
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          /* Empty Cart State */
          <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 max-w-md mx-auto space-y-4">
            <div className="w-16 h-16 bg-orange-100 text-orange-500 rounded-full flex items-center justify-center mx-auto text-2xl">
              🛒
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900">Bạn chưa chọn sản phẩm nào</h2>
              <p className="text-xs text-slate-500">
                Hãy quay lại danh sách và chọn những sản phẩm tượng tô màu, đất nặn, nước uống hoặc đồ ăn vặt yêu thích nhé!
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 py-2.5 px-5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow-md transition active:scale-95"
            >
              <span>Xem Danh Sách Sản Phẩm</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          /* In-Store Order Layout */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
            {/* Left: Items list */}
            <div className="lg:col-span-7 xl:col-span-7 space-y-3">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                  <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-orange-500" />
                    <span>Sản phẩm đã chọn ({totalItems})</span>
                  </h2>
                  <button
                    onClick={clearCart}
                    className="text-xs text-slate-400 hover:text-rose-500 transition"
                  >
                    Chọn lại từ đầu
                  </button>
                </div>

                {/* Items */}
                <div className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <div key={item.productId} className="py-3 flex items-center gap-3">
                      <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                        <Image
                          src={item.productImage}
                          alt={item.productName}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-xs text-slate-900 truncate">
                          {item.productName}
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          {formatPrice(item.price)} / {item.unit}
                        </p>
                        <p className="text-xs font-black text-orange-600 mt-0.5">
                          {formatPrice(item.subtotal)}
                        </p>
                      </div>

                      {/* Quantity */}
                      <div className="flex items-center gap-1.5 border border-slate-200 rounded-xl p-1 bg-slate-50 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white hover:bg-slate-200 text-slate-700 flex items-center justify-center font-bold shadow-xs active:scale-90 transition"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs sm:text-sm font-black text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white hover:bg-slate-200 text-slate-700 flex items-center justify-center font-bold shadow-xs active:scale-90 transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Remove */}
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        className="p-2 text-slate-400 hover:text-rose-500 rounded-lg transition shrink-0 active:scale-90"
                        title="Xóa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <Link href="/" className="font-semibold text-orange-600 hover:underline">
                    ← Chọn thêm sản phẩm khác
                  </Link>
                  <span className="font-bold text-slate-700">
                    Tạm tính: <strong className="text-orange-600 font-black text-sm">{formatPrice(subtotal)}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Order Submission Form */}
            <div className="lg:col-span-5 xl:col-span-5 space-y-3 sticky top-24">
              <form
                onSubmit={handleCheckout}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
              >
                <div className="border-b border-slate-100 pb-2.5">
                  <h2 className="font-black text-sm text-slate-900">Thông Tin Đặt Hàng</h2>
                  <p className="text-[11px] text-slate-500">
                    Nhận hàng trực tiếp tại quầy hoặc nhận tại chỗ
                  </p>
                </div>

                {errorMsg && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Form Inputs: Clean & Direct */}
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Tên của bạn / Tên người nhận <span className="text-slate-400 font-normal text-[11px]">(tùy chọn)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="VD: Vy, Bảo, Bàn 03... (để trống mặc định là: Khách lẻ)"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 text-slate-800 font-medium"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Số điện thoại hoặc Số bàn (tùy chọn)
                    </label>
                    <input
                      type="text"
                      placeholder="VD: 0988xxx hoặc Bàn số 05..."
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Ghi chú đơn hàng
                    </label>
                    <textarea
                      rows={2}
                      placeholder="VD: Trà ít đá ít ngọt, lấy thêm cọ tô màu..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 text-slate-800 resize-none text-xs"
                    />
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <label className="block font-bold text-xs text-slate-700">
                    Hình thức thanh toán:
                  </label>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <label
                      className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer transition ${
                        paymentMethod === 'cod'
                          ? 'border-orange-500 bg-orange-50 text-orange-950 ring-1 ring-orange-500'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="cod"
                        checked={paymentMethod === 'cod'}
                        onChange={() => setPaymentMethod('cod')}
                        className="text-orange-500"
                      />
                      <div className="flex flex-col">
                        <span className="font-bold flex items-center gap-1">
                          <Banknote className="w-3.5 h-3.5 text-orange-600" /> Tiền mặt
                        </span>
                        <span className="text-[10px] text-slate-500">Tại quầy</span>
                      </div>
                    </label>

                    <label
                      className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer transition ${
                        paymentMethod === 'banking'
                          ? 'border-orange-500 bg-orange-50 text-orange-950 ring-1 ring-orange-500'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="banking"
                        checked={paymentMethod === 'banking'}
                        onChange={() => setPaymentMethod('banking')}
                        className="text-orange-500"
                      />
                      <div className="flex flex-col">
                        <span className="font-bold flex items-center gap-1">
                          <QrCode className="w-3.5 h-3.5 text-orange-600" /> Quét VietQR
                        </span>
                        <span className="text-[10px] text-slate-500">Chuyển khoản</span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Total */}
                <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>Tổng tiền hàng:</span>
                    <span className="font-semibold text-slate-800">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-black text-slate-900 pt-1 border-t border-dashed">
                    <span>Tổng thanh toán:</span>
                    <span className="text-base text-orange-600">{formatPrice(subtotal)}</span>
                  </div>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 bg-orange-500 hover:bg-orange-600 disabled:bg-slate-300 text-white font-black text-xs sm:text-sm rounded-xl shadow-md transition active:scale-98 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <span>Đang gửi đơn đến quầy...</span>
                  ) : (
                    <>
                      <span>Gửi Đơn Đặt Hàng Ngay</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      <Footer />

      {/* VietQR Modal */}
      {showQrModal && createdOrder && (
        <VietQRModal
          orderCode={createdOrder.code}
          amount={createdOrder.finalAmount}
          qrUrl={vietQrUrl}
          bankName="MB Bank (Ngân hàng Quân Đội)"
          bankAccount="0988123456"
          bankOwner="DIDISTORE VN"
          onClose={() => setShowQrModal(false)}
        />
      )}
    </div>
  );
}
