'use client';

import React, { useEffect, useState } from 'react';
import { Order } from '@/lib/types';
import { useSettings } from '@/context/SettingsContext';
import { Printer, X, Sparkles, CheckCircle2, Clock } from 'lucide-react';

interface OrderInvoiceModalProps {
  order: Order;
  onClose: () => void;
}

export default function OrderInvoiceModal({ order, onClose }: OrderInvoiceModalProps) {
  const { settings } = useSettings();
  const [origin, setOrigin] = useState('https://didistore.rongcon.net');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const trackingUrl = `${origin}/order-tracking?code=${encodeURIComponent(order.code)}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
    trackingUrl
  )}&margin=2`;

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      {/* Modal Container */}
      <div className="relative w-full max-w-md bg-slate-100 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh] border border-slate-300">
        {/* Top Control Bar (Screen only, hidden on print) */}
        <div className="print:hidden p-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <Printer className="w-4 h-4 text-orange-400" />
            <span className="font-bold text-xs sm:text-sm">In Hóa Đơn #{order.code}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="py-1.5 px-3 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-1.5 active:scale-95"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In Ngay</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Paper Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex justify-center bg-slate-200">
          <div
            id="order-invoice-receipt"
            className="w-full max-w-[340px] bg-white text-slate-900 p-5 rounded-2xl shadow-md font-mono text-xs space-y-3.5 border border-slate-200 print:border-none print:shadow-none print:max-w-none print:p-0 print:m-0"
          >
            {/* Store Header */}
            <div className="text-center space-y-1 pb-3 border-b-2 border-dashed border-slate-300">
              <div className="flex items-center justify-center gap-2 mb-1">
                <div className="w-7 h-7 rounded-lg bg-orange-500 text-white flex items-center justify-center overflow-hidden shrink-0">
                  {settings.logoUrl ? (
                    <img src={settings.logoUrl} alt={settings.storeName} className="w-full h-full object-contain p-0.5" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                </div>
                <h1 className="text-base font-black tracking-tight uppercase text-slate-900">
                  {settings.storeName || 'DiDi Store'}
                </h1>
              </div>
              <p className="text-[10px] text-slate-600 leading-tight">
                {settings.slogan || 'Tượng, Đất Nặn, Nước Uống, Nước Hoa & Đồ Ăn Vặt'}
              </p>
              {settings.address && (
                <p className="text-[10px] text-slate-500 leading-tight">
                  Đ/c: {settings.address}
                </p>
              )}
              {settings.hotline && (
                <p className="text-[10px] text-slate-700 font-bold">
                  Hotline: {settings.hotline}
                </p>
              )}
            </div>

            {/* Receipt Title & Meta */}
            <div className="text-center space-y-0.5">
              <h2 className="text-sm font-black uppercase tracking-wider text-slate-900">
                HÓA ĐƠN BÁN HÀNG
              </h2>
              <p className="text-xs font-bold font-mono text-orange-600">
                Mã đơn: #{order.code}
              </p>
              <p className="text-[10px] text-slate-500">
                Thời gian: {new Date(order.createdAt).toLocaleString('vi-VN')}
              </p>
              <p className="text-[10px] text-slate-500">
                Kênh: {order.channel === 'pos' ? 'Bán tại quầy POS' : 'Khách đặt trực tiếp'}
              </p>
            </div>

            {/* Customer Details */}
            <div className="p-2.5 bg-slate-50 rounded-xl space-y-1 text-[11px] border border-slate-100">
              <div className="flex justify-between">
                <span className="text-slate-500">Khách hàng:</span>
                <span className="font-bold text-slate-800">{order.customerName}</span>
              </div>
              {order.customerPhone && (
                <div className="flex justify-between">
                  <span className="text-slate-500">SĐT / Bàn:</span>
                  <span className="font-semibold text-slate-800">{order.customerPhone}</span>
                </div>
              )}
              {order.notes && (
                <div className="text-[10px] text-slate-600 pt-1 border-t border-slate-200">
                  <span className="text-slate-500">Ghi chú:</span> {order.notes}
                </div>
              )}
            </div>

            {/* Product Items Table */}
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-[10px] font-bold uppercase text-slate-400 border-b border-slate-200 pb-1">
                <span>Tên món / SP</span>
                <span className="text-right">T.Tiền</span>
              </div>

              <div className="space-y-1.5 divide-y divide-slate-100">
                {order.items.map((it, idx) => (
                  <div key={idx} className="pt-1.5 flex justify-between items-start gap-2 text-xs">
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-900 leading-snug line-clamp-2">
                        {it.productName}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {it.quantity} × {formatPrice(it.price)}
                      </p>
                    </div>
                    <span className="font-black text-slate-900 shrink-0 text-right">
                      {formatPrice(it.subtotal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Summary */}
            <div className="pt-2 border-t-2 border-dashed border-slate-300 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Tổng tiền hàng:</span>
                <span className="font-bold text-slate-800">{formatPrice(order.totalAmount)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Giảm giá:</span>
                  <span className="font-bold">-{formatPrice(order.discountAmount)}</span>
                </div>
              )}
              {order.shippingFee > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Phí ship:</span>
                  <span>{formatPrice(order.shippingFee)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-black text-slate-900 pt-1.5 border-t border-slate-200">
                <span>TỔNG THANH TOÁN:</span>
                <span className="text-base text-orange-600">{formatPrice(order.finalAmount)}</span>
              </div>

              <div className="pt-1.5 flex justify-between text-[11px] text-slate-600">
                <span>Phương thức:</span>
                <span className="font-bold text-slate-800">
                  {order.paymentMethod === 'banking' ? 'Chuyển khoản VietQR' : 'Tiền mặt tại quầy'}
                </span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-600">Trạng thái:</span>
                <span
                  className={`font-black ${
                    order.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {order.paymentStatus === 'paid' ? '✓ ĐÃ THANH TOÁN' : '⏳ CHƯA THU TIỀN'}
                </span>
              </div>
            </div>

            {/* Order Tracking QR Code Section (Requested by user) */}
            <div className="pt-3 border-t-2 border-dashed border-slate-300 text-center space-y-2 flex flex-col items-center">
              <span className="font-black text-[10px] uppercase tracking-wider text-slate-800">
                Quét Mã QR Tra Cứu Tiến Trình Đơn
              </span>

              <div className="w-28 h-28 p-1.5 bg-white border-2 border-slate-300 rounded-xl shadow-xs">
                <img
                  src={qrCodeUrl}
                  alt={`QR tra cứu đơn ${order.code}`}
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="space-y-0.5">
                <p className="text-[9px] text-slate-500 font-mono break-all px-2">
                  {trackingUrl}
                </p>
                <p className="text-[10px] text-slate-400">
                  (Khách hàng có thể quét để xem đơn đã hoàn thành chưa)
                </p>
              </div>
            </div>

            {/* Receipt Footer */}
            <div className="text-center pt-3 border-t border-slate-200 text-[10px] text-slate-500 space-y-0.5">
              <p className="font-bold text-slate-700">Cảm ơn quý khách và hẹn gặp lại!</p>
              <p>Hân hạnh được phục vụ quý khách tại DiDi Store</p>
            </div>
          </div>
        </div>
      </div>

      {/* Embedded Print CSS to guarantee clean thermal receipt print */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #order-invoice-receipt,
          #order-invoice-receipt * {
            visibility: visible !important;
          }
          #order-invoice-receipt {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 80mm !important;
            max-width: 80mm !important;
            padding: 4mm 6mm !important;
            margin: 0 auto !important;
            background: white !important;
            color: black !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
          }
        }
      `}</style>
    </div>
  );
}
