'use client';

import React from 'react';
import Image from 'next/image';
import { Plus, Minus, Eye, Check } from 'lucide-react';
import { Product } from '@/lib/types';
import { useCart } from '@/context/CartContext';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
  priority?: boolean;
}

export default function ProductCard({ product, onQuickView, priority = false }: ProductCardProps) {
  const { items, addToCart, updateQuantity } = useCart();

  const cartItem = items.find((i) => i.productId === product.id);
  const qty = cartItem?.quantity || 0;

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.stock <= 0) return;
    addToCart(product, 1);
  };

  const handleMinus = (e: React.MouseEvent) => {
    e.stopPropagation();
    updateQuantity(product.id, qty - 1);
  };

  const handlePlus = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (qty >= product.stock) return;
    updateQuantity(product.id, qty + 1);
  };

  return (
    <div
      onClick={() => onQuickView && onQuickView(product)}
      className={`group relative bg-white rounded-2xl border transition-all duration-200 flex flex-col overflow-hidden cursor-pointer ${
        qty > 0
          ? 'border-orange-500 ring-2 ring-orange-500/20 shadow-md'
          : 'border-slate-200/90 hover:border-orange-300 hover:shadow-lg shadow-xs'
      }`}
    >
      {/* Image container */}
      <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
        <Image
          src={product.image}
          alt={product.name}
          fill
          priority={priority}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover object-center group-hover:scale-105 transition-transform duration-300"
        />

        {/* Selected badge */}
        {qty > 0 && (
          <div className="absolute top-2.5 left-2.5 z-10">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-orange-600 text-white shadow-md flex items-center gap-1">
              <Check className="w-3 h-3" /> Đã chọn ({qty})
            </span>
          </div>
        )}

        {/* Stock status overlay if out of stock */}
        {product.stock <= 0 && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center z-10">
            <span className="bg-red-600 text-white text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              Tạm hết hàng
            </span>
          </div>
        )}

        {/* Quick View Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onQuickView && onQuickView(product);
          }}
          className="absolute bottom-2 right-2 p-1.5 sm:p-2 rounded-xl bg-white/90 text-slate-700 hover:text-orange-600 shadow-md backdrop-blur-sm opacity-90 sm:opacity-0 group-hover:opacity-100 transition duration-150 hover:scale-110 z-10"
          title="Xem chi tiết sản phẩm"
        >
          <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>
      </div>

      {/* Product Content */}
      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between space-y-2">
        <div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium mb-1">
            <span>ĐV: {product.unit}</span>
            <span className={product.stock <= 5 ? 'text-amber-600 font-bold' : 'text-slate-500'}>
              {product.stock > 0 ? `Còn ${product.stock}` : 'Hết'}
            </span>
          </div>

          <h3 className="font-bold text-xs sm:text-sm text-slate-900 group-hover:text-orange-600 transition-colors line-clamp-2 leading-snug">
            {product.name}
          </h3>
        </div>

        {/* Price & Quantity Selector */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5 sm:gap-2 mt-auto">
          <div>
            <span className="text-sm sm:text-base font-black text-orange-600 tracking-tight">
              {formatPrice(product.price)}
            </span>
          </div>

          {/* If already in cart, show - [qty] + selector; otherwise show "+ Thêm" */}
          {qty > 0 ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 sm:gap-1.5 bg-orange-50 border border-orange-300 rounded-xl p-0.5 sm:p-1"
            >
              <button
                type="button"
                onClick={handleMinus}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white hover:bg-orange-200 text-orange-800 flex items-center justify-center font-bold transition shadow-xs active:scale-90"
              >
                <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <span className="w-5 sm:w-6 text-center text-xs sm:text-sm font-black text-orange-950">{qty}</span>
              <button
                type="button"
                disabled={qty >= product.stock}
                onClick={handlePlus}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center font-bold transition shadow-xs disabled:opacity-50 active:scale-90"
              >
                <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleAdd}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 min-h-[32px] sm:min-h-[36px] rounded-xl font-bold text-xs flex items-center gap-1 transition active:scale-95 shadow-xs ${
                product.stock <= 0
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-orange-500 hover:bg-orange-600 text-white shadow-orange-500/20'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Chọn</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
