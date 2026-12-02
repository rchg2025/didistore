'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { X, Copy, Check, QrCode, AlertCircle, ArrowRight } from 'lucide-react';
import Link from 'next/link';

interface VietQRModalProps {
  orderCode: string;
  amount: number;
  qrUrl: string;
  bankName: string;
  bankAccount: string;
  bankOwner: string;
  onClose: () => void;
}

export default function VietQRModal({
  orderCode,
  amount,
  qrUrl,
  bankName,
  bankAccount,
  bankOwner,
  onClose,
}: VietQRModalProps) {
  const [copiedAcc, setCopiedAcc] = useState(false);
  const [copiedContent, setCopiedContent] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);

  const transferContent = `DIDI ${orderCode}`;

  const copyToClipboard = (text: string, type: 'acc' | 'content' | 'amount') => {
    navigator.clipboard.writeText(text);
    if (type === 'acc') {
      setCopiedAcc(true);
      setTimeout(() => setCopiedAcc(false), 2000);
    } else if (type === 'content') {
      setCopiedContent(true);
      setTimeout(() => setCopiedContent(false), 2000);
    } else {
      setCopiedAmount(true);
      setTimeout(() => setCopiedAmount(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-orange-100 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-3.5 sm:p-5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-2 bg-white/20 rounded-xl shrink-0">
              <QrCode className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-base sm:text-lg truncate">Quét Mã VietQR Thanh Toán</h3>
              <p className="text-xs text-orange-100 font-medium truncate">Mã đơn: #{orderCode}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 transition text-white shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto flex-1">
          {/* QR image */}
          <div className="flex flex-col items-center justify-center bg-orange-50/50 p-3.5 sm:p-4 rounded-2xl border border-orange-100">
            <div className="relative w-52 h-52 sm:w-64 sm:h-64 bg-white p-2 rounded-2xl shadow-md border border-slate-200">
              <Image
                src={qrUrl}
                alt={`VietQR ${orderCode}`}
                fill
                sizes="256px"
                className="object-contain"
                unoptimized
              />
            </div>
            <p className="text-xs text-slate-500 mt-2 text-center">
              Mở ứng dụng ngân hàng bất kỳ (App Mobile Banking) quét mã QR trên để chuyển khoản tự động chính xác số tiền & nội dung.
            </p>
          </div>

          {/* Details breakdown */}
          <div className="space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 shrink-0">Ngân hàng thụ hưởng:</span>
              <span className="font-bold text-slate-800 text-right">{bankName}</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 shrink-0">Chủ tài khoản:</span>
              <span className="font-bold text-slate-800 uppercase text-right">{bankOwner}</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 shrink-0">Số tài khoản:</span>
              <div className="flex items-center gap-2 ml-auto">
                <span className="font-black text-slate-900 font-mono text-sm break-all">{bankAccount}</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(bankAccount, 'acc')}
                  className="p-1 rounded bg-white hover:bg-orange-50 text-slate-600 hover:text-orange-600 border border-slate-200 transition shrink-0"
                  title="Sao chép số tài khoản"
                >
                  {copiedAcc ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-orange-50 border border-orange-200">
              <span className="text-slate-600 font-medium shrink-0">Số tiền cần chuyển:</span>
              <div className="flex items-center gap-2 ml-auto">
                <span className="font-black text-orange-600 text-sm">
                  {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount)}
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(amount.toString(), 'amount')}
                  className="p-1 rounded bg-white hover:bg-orange-50 text-slate-600 hover:text-orange-600 border border-orange-200 transition shrink-0"
                  title="Sao chép số tiền"
                >
                  {copiedAmount ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200">
              <span className="text-slate-600 font-medium shrink-0">Nội dung chuyển khoản:</span>
              <div className="flex items-center gap-2 ml-auto">
                <span className="font-black text-amber-900 font-mono text-sm break-all">{transferContent}</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(transferContent, 'content')}
                  className="p-1 rounded bg-white hover:bg-amber-100 text-slate-600 hover:text-amber-800 border border-amber-200 transition shrink-0"
                  title="Sao chép nội dung"
                >
                  {copiedContent ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2 p-3 bg-amber-50 text-amber-800 rounded-xl text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              Nhân viên DiDi Store sẽ xác nhận đơn và chuẩn bị hàng ngay khi nhận được thông báo chuyển khoản thành công.
            </p>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Link
              href={`/order-tracking?code=${orderCode}`}
              onClick={onClose}
              className="flex-1 py-3 px-4 bg-orange-500 hover:bg-orange-600 text-white font-bold text-center text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5"
            >
              <span>Xem Trạng Thái Đơn Hàng</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
