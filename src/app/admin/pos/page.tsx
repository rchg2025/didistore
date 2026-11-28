'use client';

import React, { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle2,
  QrCode,
  CreditCard,
  Banknote,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Category, Product, OrderItem, PaymentMethod } from '@/lib/types';
import VietQRModal from '@/components/VietQRModal';
import SmartSelect from '@/components/SmartSelect';
import { useSettings } from '@/context/SettingsContext';

export default function PosPage() {
  const { settings } = useSettings();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [mobilePosTab, setMobilePosTab] = useState<'products' | 'cart'>('products');

  // POS Cart
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [customerName, setCustomerName] = useState('Khách Mua Tại Quầy');
  const [customerPhone, setCustomerPhone] = useState('0900000000');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('banking');
  const [discountAmount, setDiscountAmount] = useState<number>(0);

  // Result state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<any>(null);
  const [vietQrUrl, setVietQrUrl] = useState<string>('');
  const [showQrModal, setShowQrModal] = useState(false);
  const invoiceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [catsRes, prodsRes] = await Promise.all([
          fetch('/api/categories'),
          fetch('/api/products?available=true'),
        ]);
        if (catsRes.ok && prodsRes.ok) {
          setCategories(await catsRes.json());
          setProducts(await prodsRes.json());
        }
      } catch (e) {
        console.error('POS load error:', e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const addToPosCart = (product: Product) => {
    if (product.stock <= 0) return;

    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((i) =>
          i.productId === product.id
            ? { ...i, quantity: i.quantity + 1, subtotal: (i.quantity + 1) * i.price }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          productImage: product.image,
          price: product.price,
          quantity: 1,
          subtotal: product.price,
        },
      ];
    });
  };

  const updatePosQty = (prodId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.productId === prodId) {
            const newQty = i.quantity + delta;
            return newQty > 0
              ? { ...i, quantity: newQty, subtotal: newQty * i.price }
              : null;
          }
          return i;
        })
        .filter(Boolean) as OrderItem[]
    );
  };

  const totalAmount = cart.reduce((sum, i) => sum + i.subtotal, 0);
  const finalAmount = Math.max(0, totalAmount - Number(discountAmount || 0));

  const handleCheckoutPos = async () => {
    if (cart.length === 0) return;
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName || 'Khách Mua Tại Quầy',
          customerPhone: customerPhone || '0900000000',
          channel: 'pos',
          items: cart,
          shippingFee: 0,
          discountAmount: Number(discountAmount || 0),
          paymentMethod,
          paymentStatus: 'paid', // POS counter orders default to paid
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setCreatedOrder(data.order);
      setVietQrUrl(data.vietQrUrl);

      // Refresh product stock
      const prodsRes = await fetch('/api/products?available=true');
      if (prodsRes.ok) setProducts(await prodsRes.json());

      if (paymentMethod === 'banking' && data.vietQrUrl) {
        setShowQrModal(true);
      }
    } catch (e: any) {
      alert(e.message || 'Lỗi khi tạo đơn hàng POS');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetPos = () => {
    setCart([]);
    setCreatedOrder(null);
    setVietQrUrl('');
    setDiscountAmount(0);
    setCustomerName('Khách Mua Tại Quầy');
    setCustomerPhone('0900000000');
  };

  const printInvoice = () => {
    window.print();
  };

  const filteredProducts = products.filter((p) => {
    const matchCat = selectedCat === 'all' || p.categoryId === selectedCat;
    const matchSearch =
      search.trim() === '' ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.slug.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-4 w-full">
      {/* Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
            <span>Bán Hàng Tại Quầy (POS)</span>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
              Dành Cho Nhân Viên & Quản Lý
            </span>
          </h1>
          <p className="text-xs text-slate-500">
            Tạo đơn nhanh cho khách mua trực tiếp, tự động trừ tồn kho và in hóa đơn
          </p>
        </div>

        <button
          onClick={resetPos}
          className="px-3 py-2 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Làm Mới / Tạo Đơn Mới</span>
        </button>
      </div>

      {/* Mobile Pos Tab Switcher */}
      <div className="lg:hidden flex rounded-2xl bg-slate-200/80 p-1 border border-slate-300">
        <button
          type="button"
          onClick={() => setMobilePosTab('products')}
          className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
            mobilePosTab === 'products'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>🍔 Chọn Món ({products.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMobilePosTab('cart')}
          className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
            mobilePosTab === 'cart'
              ? 'bg-orange-500 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>🛒 Hóa Đơn</span>
          {cart.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-white text-orange-600 text-[10px] font-black">
              {cart.reduce((s, i) => s + i.quantity, 0)}
            </span>
          )}
        </button>
      </div>

      {/* POS Screen: Left Product Grid, Right Cart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Products (7 Cols) */}
        <div className={`space-y-3 lg:col-span-7 ${mobilePosTab === 'products' ? 'block' : 'hidden lg:block'}`}>
          {/* Search & Category Pills */}
          <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              <div className="relative min-w-[160px] flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm nhanh món theo tên..."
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
                label="Danh mục"
                value={selectedCat}
                onChange={setSelectedCat}
                options={[
                  { value: 'all', label: 'Tất cả danh mục', icon: '📁', count: products.length },
                  ...categories.map((c) => ({
                    value: c.id,
                    label: c.name,
                    icon: c.icon,
                    count: products.filter((p) => p.categoryId === c.id).length,
                  })),
                ]}
                searchPlaceholder="Tìm danh mục..."
                align="right"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar pt-1 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedCat('all')}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition flex items-center gap-1 active:scale-95 ${
                  selectedCat === 'all'
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>📁</span>
                <span>Tất cả ({products.length})</span>
              </button>
              {categories.map((c) => {
                const countInCat = products.filter((p) => p.categoryId === c.id).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCat(c.id)}
                    className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition flex items-center gap-1 active:scale-95 ${
                      selectedCat === c.id
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <span>{c.icon}</span>
                    <span>{c.name}</span>
                    <span className="opacity-75 text-[10px]">({countInCat})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Product Items Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[580px] overflow-y-auto p-1">
            {filteredProducts.map((p) => {
              const inCart = cart.find((i) => i.productId === p.id);

              return (
                <div
                  key={p.id}
                  onClick={() => addToPosCart(p)}
                  className={`bg-white rounded-2xl border p-2.5 flex flex-col justify-between cursor-pointer transition select-none hover:shadow-md hover:border-orange-400 active:scale-95 ${
                    inCart ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-slate-200'
                  }`}
                >
                  <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-100 mb-2">
                    <Image src={p.image} alt={p.name} fill sizes="160px" className="object-cover" />
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/70 text-white">
                      Kho: {p.stock} {p.unit}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-xs text-slate-900 line-clamp-1">{p.name}</h4>
                    <div className="flex items-center justify-between mt-1">
                      <span className="font-black text-xs text-orange-600">
                        {formatPrice(p.price)}
                      </span>
                      {inCart && (
                        <span className="w-5 h-5 rounded-full bg-orange-500 text-white text-[11px] font-black flex items-center justify-center">
                          {inCart.quantity}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mobile Bottom Quick Switch to Cart */}
          {cart.length > 0 && (
            <div className="lg:hidden sticky bottom-2 pt-2 z-20">
              <button
                type="button"
                onClick={() => setMobilePosTab('cart')}
                className="w-full py-3 px-4 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl shadow-xl flex items-center justify-between font-bold text-xs"
              >
                <span>🛒 Hóa đơn: {cart.reduce((s, i) => s + i.quantity, 0)} món</span>
                <span className="text-sm font-black text-amber-200">
                  {formatPrice(Math.max(0, cart.reduce((s, i) => s + i.subtotal, 0) - discountAmount))} →
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Right: Bill & Cashier (5 Cols) */}
        <div className={`bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4 lg:col-span-5 ${mobilePosTab === 'cart' ? 'block' : 'hidden lg:block'}`}>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <ShoppingCart className="w-4 h-4 text-orange-500" />
              <span>Hóa Đơn Thanh Toán ({cart.reduce((s, i) => s + i.quantity, 0)} món)</span>
            </h3>
            {cart.length > 0 && (
              <button
                onClick={() => setCart([])}
                className="text-[11px] text-rose-500 hover:underline"
              >
                Xóa tất cả
              </button>
            )}
          </div>

          {/* Cart item list */}
          <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto pr-1">
            {cart.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Chưa có món nào. Nhấp vào sản phẩm bên trái để thêm vào hóa đơn.
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.productId} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex-1 min-w-0">
                    <h5 className="font-bold text-slate-800 truncate">{item.productName}</h5>
                    <p className="text-[11px] text-slate-400">
                      {formatPrice(item.price)} × {item.quantity}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => updatePosQty(item.productId, -1)}
                      className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center font-bold text-xs">{item.quantity}</span>
                    <button
                      onClick={() => updatePosQty(item.productId, 1)}
                      className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <span className="font-black text-slate-900 w-18 text-right">
                    {formatPrice(item.subtotal)}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Customer info & payment options */}
          <div className="pt-3 border-t border-slate-100 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-semibold text-slate-600 block mb-0.5">Tên khách hàng</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-0.5">Số điện thoại</label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>
            </div>

            {/* Payment method selector */}
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Phương thức thanh toán:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('banking')}
                  className={`p-2 rounded-xl border flex items-center justify-center gap-1.5 font-bold transition ${
                    paymentMethod === 'banking'
                      ? 'bg-orange-500 text-white border-orange-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                  <span>Quét VietQR</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-2 rounded-xl border flex items-center justify-center gap-1.5 font-bold transition ${
                    paymentMethod === 'cod'
                      ? 'bg-orange-500 text-white border-orange-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <Banknote className="w-4 h-4" />
                  <span>Tiền Mặt (Cash)</span>
                </button>
              </div>
            </div>

            {/* Discount */}
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Giảm giá trực tiếp (VND):</span>
              <input
                type="number"
                min="0"
                step="1000"
                value={discountAmount || ''}
                onChange={(e) => setDiscountAmount(Number(e.target.value))}
                placeholder="0"
                className="w-28 text-right px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
              />
            </div>

            {/* Totals */}
            <div className="p-3 bg-slate-50 rounded-xl space-y-1.5">
              <div className="flex justify-between text-slate-500">
                <span>Tổng tiền hàng:</span>
                <span>{formatPrice(totalAmount)}</span>
              </div>
              <div className="flex justify-between text-sm font-black text-slate-900 pt-1 border-t border-slate-200">
                <span>Khách cần trả:</span>
                <span className="text-base text-orange-600">{formatPrice(finalAmount)}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={cart.length === 0 || isSubmitting}
                onClick={handleCheckoutPos}
                className="w-full py-3 bg-orange-500 hover:bg-orange-600 disabled:bg-slate-200 text-white font-black text-xs rounded-xl shadow transition flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <span>Đang xử lý đơn...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Thanh Toán & Hoàn Tất Đơn</span>
                  </>
                )}
              </button>

              {createdOrder && (
                <button
                  type="button"
                  onClick={printInvoice}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>In Hóa Đơn ({createdOrder.code})</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Printable Invoice (Hidden on screen, shown when printed) */}
      {createdOrder && (
        <div id="printable-invoice" ref={invoiceRef} className="hidden print:block p-8 max-w-sm mx-auto text-xs font-mono space-y-3">
          <div className="text-center space-y-1 border-b pb-3">
            <h2 className="font-bold text-base uppercase">{settings.storeName || 'DiDi STORE'}</h2>
            <p className="text-[10px]">Đ/c: {settings.address || '128 Hoa Sứ, P.7, Q.Phú Nhuận, TP.HCM'}</p>
            <p className="text-[10px]">Hotline: {settings.hotline || '0988.123.456'}</p>
            <p className="font-bold pt-1">PHIẾU THANH TOÁN TẠI QUẦY</p>
            <p className="text-[10px]">Mã đơn: #{createdOrder.code}</p>
            <p className="text-[10px]">Thời gian: {new Date(createdOrder.createdAt).toLocaleString('vi-VN')}</p>
          </div>

          <div className="space-y-1 border-b py-2 text-[11px]">
            <p>Khách hàng: {createdOrder.customerName}</p>
            <p>SĐT: {createdOrder.customerPhone}</p>
            <p>Thu ngân: {createdOrder.createdBy?.name || 'Nhân viên bán hàng'}</p>
          </div>

          <div className="space-y-1 border-b py-2 text-[11px]">
            {createdOrder.items.map((it: any, idx: number) => (
              <div key={idx} className="flex justify-between">
                <span>{it.productName} × {it.quantity}</span>
                <span>{formatPrice(it.subtotal)}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1 pt-2 font-bold text-[11px]">
            <div className="flex justify-between">
              <span>Tổng tiền hàng:</span>
              <span>{formatPrice(createdOrder.totalAmount)}</span>
            </div>
            {createdOrder.discountAmount > 0 && (
              <div className="flex justify-between">
                <span>Giảm giá:</span>
                <span>-{formatPrice(createdOrder.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm pt-1 border-t">
              <span>THANH TOÁN:</span>
              <span>{formatPrice(createdOrder.finalAmount)}</span>
            </div>
            <p className="text-[10px] font-normal pt-1">
              Hình thức: {createdOrder.paymentMethod === 'banking' ? 'Chuyển khoản VietQR' : 'Tiền mặt'} (Đã thanh toán)
            </p>
          </div>

          <div className="text-center pt-4 text-[10px] text-slate-500">
            <p>Cảm ơn quý khách và hẹn gặp lại!</p>
            <p>didistore.vn</p>
          </div>
        </div>
      )}

      {/* VietQR Modal if banking selected */}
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
