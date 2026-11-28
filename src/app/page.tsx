'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ProductCard from '@/components/ProductCard';
const ProductModal = dynamic(() => import('@/components/ProductModal'), { ssr: false });
import { Category, Product } from '@/lib/types';
import { Search, ShoppingBag, ArrowRight, Store, Sparkles, X, Check } from 'lucide-react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';

export default function HomePage() {
  const { totalItems, subtotal } = useCart();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const [catsRes, prodsRes] = await Promise.all([
          fetch('/api/categories'),
          fetch('/api/products?available=true'),
        ]);
        if (catsRes.ok && prodsRes.ok) {
          setCategories(await catsRes.json());
          setProducts(await prodsRes.json());
        }
      } catch (err) {
        console.error('Error fetching menu:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();

    // Handle initial category from URL (?cat=... or #cat-...)
    const handleUrlCategory = () => {
      if (typeof window === 'undefined') return;
      const urlParams = new URLSearchParams(window.location.search);
      const catParam = urlParams.get('cat') || urlParams.get('category');
      const hash = window.location.hash.replace('#cat-', '').replace('#', '');
      const targetSlug = catParam || hash;
      if (targetSlug) {
        setSelectedCategory(targetSlug);
        setTimeout(() => {
          const el = document.getElementById('menu-grid');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    };

    handleUrlCategory();

    const handleCustomCategory = (e: any) => {
      const slug = e.detail;
      if (slug) {
        setSelectedCategory(slug);
        setTimeout(() => {
          const el = document.getElementById('menu-grid');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 50);
      }
    };

    window.addEventListener('didi_select_category', handleCustomCategory);
    window.addEventListener('hashchange', handleUrlCategory);

    return () => {
      window.removeEventListener('didi_select_category', handleCustomCategory);
      window.removeEventListener('hashchange', handleUrlCategory);
    };
  }, []);

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  // Filter products
  const filteredProducts = products.filter((p) => {
    const cleanCat = selectedCategory.replace(/^cat-/, '');
    const matchCategory =
      selectedCategory === 'all' ||
      p.categoryId === selectedCategory ||
      p.categoryId === `cat-${cleanCat}` ||
      categories.find((c) => c.slug === selectedCategory || c.id === selectedCategory || c.slug === cleanCat)?.id === p.categoryId;

    const matchSearch =
      searchQuery.trim() === '' ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase());

    return matchCategory && matchSearch;
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 pb-32 sm:pb-24">
        {/* Menu Header (Clean, In-Store Focus) */}
        <div className="bg-gradient-to-b from-orange-500 via-amber-500 to-orange-600 text-white py-6 sm:py-10 px-4 sm:px-6 lg:px-8 shadow-xs">
          <div className="w-full max-w-7xl 2xl:max-w-[1700px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs text-xs font-bold text-white border border-white/20">
                <Store className="w-3.5 h-3.5" />
                <span>Bán Tại Quầy & Đặt Hàng Trực Tiếp</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Menu Đặt Hàng DiDi Store
              </h1>
              <p className="text-xs text-orange-100 max-w-xl">
                Chọn tượng tô màu, đất nặn sáng tạo, nước uống, nước hoa và đồ ăn vặt. Gửi đơn trực tiếp đến quầy thu ngân để nhận hàng nhanh chóng.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/cart"
                className="px-4 py-2.5 rounded-xl bg-white text-orange-600 hover:bg-orange-50 font-black text-xs shadow-md transition flex items-center gap-2 active:scale-95"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Xem giỏ hàng ({totalItems} sản phẩm)</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Sticky Category Tabs & Search Bar */}
        <div id="menu-grid" className="sticky top-16 sm:top-18 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs py-3 px-4 sm:px-6 lg:px-8">
          <div className="w-full max-w-7xl 2xl:max-w-[1700px] mx-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs font-bold flex-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3.5 py-2 rounded-xl transition whitespace-nowrap ${
                  selectedCategory === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Tất cả ({products.length})
              </button>

              {categories.map((c) => {
                const count = products.filter((p) => p.categoryId === c.id).length;
                const isSelected = selectedCategory === c.slug || selectedCategory === c.id || selectedCategory === `cat-${c.slug}`;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCategory(c.slug)}
                    className={`px-3.5 py-2 rounded-xl transition whitespace-nowrap flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <span>{c.icon}</span>
                    <span>{c.name}</span>
                    <span className="opacity-70 text-[11px]">({count})</span>
                  </button>
                );
              })}
            </div>

            {/* Quick Search */}
            <div className="relative w-full sm:w-64 shrink-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm sản phẩm nhanh..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-100 border border-transparent rounded-xl focus:bg-white focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 text-slate-800"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Menu Grid */}
        <section className="w-full max-w-7xl 2xl:max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 pt-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <span>Danh Sách Sản Phẩm</span>
              <span className="text-xs font-bold text-orange-600 bg-orange-100 px-2.5 py-0.5 rounded-full">
                {filteredProducts.length} sản phẩm
              </span>
            </h2>

            {selectedCategory !== 'all' && (
              <button
                onClick={() => setSelectedCategory('all')}
                className="text-xs font-semibold text-orange-600 hover:underline"
              >
                Xem tất cả
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4 xl:gap-5">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="bg-white rounded-2xl p-3 border border-slate-200 animate-pulse space-y-2">
                  <div className="aspect-square bg-slate-200 rounded-xl"></div>
                  <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                  <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 max-w-md mx-auto space-y-3">
              <span className="text-3xl">🔍</span>
              <h3 className="font-bold text-sm text-slate-900">Không tìm thấy sản phẩm</h3>
              <p className="text-xs text-slate-500">Thử tìm với từ khóa khác hoặc chọn danh mục khác.</p>
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 bg-orange-500 text-white rounded-xl text-xs font-bold"
              >
                Xem tất cả sản phẩm
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4 xl:gap-5">
              {filteredProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={idx < 4}
                  onQuickView={(p) => setQuickViewProduct(p)}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Floating Bottom Order Bar when customer has items */}
      {totalItems > 0 && (
        <div className="fixed bottom-3 sm:bottom-4 left-3 right-3 sm:left-4 sm:right-4 z-40 max-w-lg mx-auto mb-[env(safe-area-inset-bottom)] animate-in slide-in-from-bottom duration-200">
          <Link
            href="/cart"
            className="w-full bg-slate-900 text-white p-3 sm:p-4 rounded-2xl shadow-2xl flex items-center justify-between border border-slate-800 hover:bg-slate-800 transition active:scale-98"
          >
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-orange-500 text-white flex items-center justify-center font-black text-xs sm:text-sm shrink-0 shadow-sm">
                {totalItems}
              </div>
              <div>
                <p className="text-[11px] sm:text-xs font-semibold text-slate-300">Đã chọn {totalItems} sản phẩm</p>
                <p className="text-sm sm:text-base font-black text-orange-400">{formatPrice(subtotal)}</p>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 text-xs font-bold bg-orange-500 hover:bg-orange-600 text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl transition shadow-sm shrink-0">
              <span>Xem giỏ hàng & Đặt</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </Link>
        </div>
      )}

      <Footer />

      {/* Quick View Modal */}
      {quickViewProduct && (
        <ProductModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}
    </div>
  );
}
