'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { X, Plus, Minus, ShoppingBag, Check, ShieldCheck, Truck, RefreshCw } from 'lucide-react';
import { Product } from '@/lib/types';
import { useCart } from '@/context/CartContext';

interface ProductModalProps {
  product: Product;
  onClose: () => void;
}

export default function ProductModal({ product, onClose }: ProductModalProps) {
  const { addToCart } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const handleAdd = () => {
    if (product.stock <= 0) return;
    addToCart(product, qty);
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
      onClose();
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-y-auto md:overflow-hidden flex flex-col md:flex-row max-h-[92vh]">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 p-2 rounded-full bg-white/90 hover:bg-slate-100 text-slate-500 hover:text-slate-800 shadow-md backdrop-blur-sm transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Product Image */}
        <div className="relative md:w-1/2 aspect-[4/3] sm:aspect-square md:aspect-auto shrink-0 bg-slate-100">
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
          {product.isFeatured && (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider bg-amber-400 text-slate-900 shadow">
              Nổi bật
            </span>
          )}
        </div>

        {/* Product Details */}
        <div className="p-4 sm:p-6 md:w-1/2 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span className="capitalize">Đơn vị tính: {product.unit}</span>
              <span className={product.stock <= 5 ? 'text-amber-600 font-bold' : 'text-emerald-600'}>
                {product.stock > 0 ? `Còn sẵn: ${product.stock} ${product.unit}` : 'Hết hàng'}
              </span>
            </div>

            <h2 className="text-lg font-black text-slate-900 leading-snug">
              {product.name}
            </h2>

            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-orange-600">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-sm text-slate-400 line-through">
                  {formatPrice(product.originalPrice)}
                </span>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100">
              <p className="text-xs text-slate-600 leading-relaxed max-h-36 overflow-y-auto">
                {product.description}
              </p>
            </div>

            {/* Quick Guarantees */}
            <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] text-slate-500">
              <div className="flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-orange-500" />
                <span>Giao hàng nhanh</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Đảm bảo chất lượng</span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            {/* Quantity Selector */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Số lượng:</span>
              <div className="flex items-center gap-2 border border-slate-200 rounded-xl p-1 bg-slate-50">
                <button
                  type="button"
                  disabled={qty <= 1}
                  onClick={() => setQty(Math.max(1, qty - 1))}
                  className="p-1 rounded-lg bg-white hover:bg-slate-200 text-slate-700 disabled:opacity-40 transition shadow-sm"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center text-xs font-bold text-slate-900">{qty}</span>
                <button
                  type="button"
                  disabled={qty >= product.stock}
                  onClick={() => setQty(Math.min(product.stock, qty + 1))}
                  className="p-1 rounded-lg bg-white hover:bg-slate-200 text-slate-700 disabled:opacity-40 transition shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Add to cart */}
            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleAdd}
              className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all active:scale-95 ${
                added
                  ? 'bg-emerald-500 text-white'
                  : product.stock <= 0
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-orange-500 hover:bg-orange-600 text-white shadow-orange-500/25'
              }`}
            >
              {added ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Đã thêm vào giỏ hàng!</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>
                    Thêm vào giỏ ({formatPrice(product.price * qty)})
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
