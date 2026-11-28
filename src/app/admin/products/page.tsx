'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Image from 'next/image';
import {
  Store,
  Plus,
  Search,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
  Filter,
  ArrowUpDown,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Category, Product, User } from '@/lib/types';
import { hasPermission } from '@/lib/permissions';
import DriveImageUploader from '@/components/DriveImageUploader';
import Pagination from '@/components/Pagination';

export default function AdminProductsPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Smart filters & Pagination states
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'unavailable' | 'featured'>('all');
  const [priceFilter, setPriceFilter] = useState<'all' | 'under_30k' | '30k_70k' | '70k_150k' | 'above_150k'>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'stock_asc' | 'stock_desc' | 'price_asc' | 'price_desc' | 'name_asc'>('newest');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);

  // Edit / Add Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formName, setFormName] = useState('');
  const [formCatId, setFormCatId] = useState('');
  const [formPrice, setFormPrice] = useState<number>(0);
  const [formCostPrice, setFormCostPrice] = useState<number>(0);
  const [formOriginalPrice, setFormOriginalPrice] = useState<number>(0);
  const [formStock, setFormStock] = useState<number>(10);
  const [formUnit, setFormUnit] = useState('cái');
  const [formImage, setFormImage] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formFeatured, setFormFeatured] = useState(false);
  const [formAvailable, setFormAvailable] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [meRes, catsRes, prodsRes] = await Promise.all([
          fetch('/api/auth/me'),
          fetch('/api/categories'),
          fetch('/api/products'),
        ]);
        if (meRes.ok) {
          const meData = await meRes.json();
          setCurrentUser(meData.user);
        }
        if (catsRes.ok) setCategories(await catsRes.json());
        if (prodsRes.ok) setProducts(await prodsRes.json());
      } catch (e) {
        console.error('Error loading products page:', e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const canManageProducts = currentUser && hasPermission(currentUser.role, 'manage_products');
  const canViewCostPrice = currentUser && hasPermission(currentUser.role, 'view_cost_price');

  const openAddModal = () => {
    setEditingProduct(null);
    setFormName('');
    setFormCatId(categories[0]?.id || 'cat-tuong');
    setFormPrice(50000);
    setFormCostPrice(25000);
    setFormOriginalPrice(65000);
    setFormStock(50);
    setFormUnit('cái');
    setFormImage('https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=600');
    setFormDesc('');
    setFormFeatured(false);
    setFormAvailable(true);
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setFormName(p.name);
    setFormCatId(p.categoryId);
    setFormPrice(p.price);
    setFormCostPrice(p.costPrice || Math.round(p.price * 0.5));
    setFormOriginalPrice(p.originalPrice || 0);
    setFormStock(p.stock);
    setFormUnit(p.unit);
    setFormImage(p.image);
    setFormDesc(p.description);
    setFormFeatured(p.isFeatured);
    setFormAvailable(p.isAvailable);
    setModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formCatId) return;
    setSaving(true);

    try {
      const payload = {
        name: formName.trim(),
        categoryId: formCatId,
        price: Number(formPrice),
        costPrice: Number(formCostPrice),
        originalPrice: formOriginalPrice ? Number(formOriginalPrice) : undefined,
        stock: Number(formStock),
        unit: formUnit.trim() || 'cái',
        image: formImage.trim() || 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=600',
        description: formDesc.trim(),
        isFeatured: Boolean(formFeatured),
        isAvailable: Boolean(formAvailable),
      };

      if (editingProduct) {
        // PUT
        const res = await fetch(`/api/products/${editingProduct.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const updated = await res.json();
          setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
          setModalOpen(false);
        } else {
          const err = await res.json();
          alert(err.error || 'Lỗi cập nhật');
        }
      } else {
        // POST
        const res = await fetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const created = await res.json();
          setProducts((prev) => [created, ...prev]);
          setModalOpen(false);
        } else {
          const err = await res.json();
          alert(err.error || 'Lỗi thêm sản phẩm');
        }
      }
    } catch (err) {
      alert('Đã có lỗi xảy ra');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa sản phẩm "${name}" không?`)) return;

    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== id));
      } else {
        const err = await res.json();
        alert(err.error || 'Không thể xóa');
      }
    } catch (e) {
      alert('Lỗi kết nối khi xóa');
    }
  };

  // Reset to page 1 whenever any filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedCat, stockFilter, statusFilter, priceFilter, sortOrder]);

  const isFiltered =
    search.trim() !== '' ||
    selectedCat !== 'all' ||
    stockFilter !== 'all' ||
    statusFilter !== 'all' ||
    priceFilter !== 'all' ||
    sortOrder !== 'newest';

  const resetFilters = () => {
    setSearch('');
    setSelectedCat('all');
    setStockFilter('all');
    setStatusFilter('all');
    setPriceFilter('all');
    setSortOrder('newest');
    setCurrentPage(1);
  };

  const filteredProducts = useMemo(() => {
    let result = products.filter((p) => {
      // Category filter
      if (selectedCat !== 'all' && p.categoryId !== selectedCat) return false;

      // Smart Search: name, slug, id, description
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const matchName = p.name.toLowerCase().includes(q);
        const matchSlug = p.slug?.toLowerCase().includes(q);
        const matchId = p.id.toLowerCase().includes(q);
        const matchDesc = p.description?.toLowerCase().includes(q);
        if (!matchName && !matchSlug && !matchId && !matchDesc) return false;
      }

      // Stock status filter
      if (stockFilter === 'out_of_stock' && p.stock > 0) return false;
      if (stockFilter === 'low_stock' && (p.stock === 0 || p.stock > 5)) return false;
      if (stockFilter === 'in_stock' && p.stock <= 5) return false;

      // Business status filter
      if (statusFilter === 'available' && (!p.isAvailable || p.stock <= 0)) return false;
      if (statusFilter === 'unavailable' && (p.isAvailable && p.stock > 0)) return false;
      if (statusFilter === 'featured' && !p.isFeatured) return false;

      // Price range filter
      if (priceFilter === 'under_30k' && p.price >= 30000) return false;
      if (priceFilter === '30k_70k' && (p.price < 30000 || p.price > 70000)) return false;
      if (priceFilter === '70k_150k' && (p.price < 70000 || p.price > 150000)) return false;
      if (priceFilter === 'above_150k' && p.price <= 150000) return false;

      return true;
    });

    // Smart Sorting
    result.sort((a, b) => {
      switch (sortOrder) {
        case 'stock_asc':
          return a.stock - b.stock;
        case 'stock_desc':
          return b.stock - a.stock;
        case 'price_asc':
          return a.price - b.price;
        case 'price_desc':
          return b.price - a.price;
        case 'name_asc':
          return a.name.localeCompare(b.name, 'vi');
        case 'newest':
        default:
          return b.id.localeCompare(a.id);
      }
    });

    return result;
  }, [products, selectedCat, search, stockFilter, statusFilter, priceFilter, sortOrder]);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage, pageSize]);

  return (
    <div className="space-y-5 w-full">
      {/* Title & Add button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">
            Quản Lý Sản Phẩm & Tồn Kho
          </h1>
          <p className="text-xs text-slate-500">
            {canManageProducts
              ? 'Thêm, sửa, xóa sản phẩm, điều chỉnh giá bán và theo dõi lượng tồn kho'
              : 'Xem danh sách sản phẩm và kiểm tra tồn kho (Nhân viên bán hàng)'}
          </p>
        </div>

        {canManageProducts && (
          <button
            onClick={openAddModal}
            className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm Sản Phẩm Mới</span>
          </button>
        )}
      </div>

      {/* Smart Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        {/* Top Search & Reset button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-lg">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm thông minh theo tên sản phẩm, mã SKU, mô tả..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {isFiltered && (
            <button
              onClick={resetFilters}
              className="px-3 py-2 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition flex items-center justify-center gap-1.5 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Xóa bộ lọc ({filteredProducts.length}/{products.length})</span>
            </button>
          )}
        </div>

        {/* Category horizontal tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-semibold no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`px-3 py-1.5 rounded-xl transition whitespace-nowrap ${
              selectedCat === 'all'
                ? 'bg-orange-500 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Tất cả ({products.length})
          </button>
          {categories.map((c) => {
            const countInCat = products.filter((p) => p.categoryId === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCat(c.id)}
                className={`px-3 py-1.5 rounded-xl transition whitespace-nowrap flex items-center gap-1 ${
                  selectedCat === c.id
                    ? 'bg-orange-500 text-white'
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

        {/* Smart Filter Selectors Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-xs">
          {/* Stock filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Tồn kho
            </label>
            <select
              value={stockFilter}
              onChange={(e: any) => setStockFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-orange-500"
            >
              <option value="all">Tất cả tồn kho</option>
              <option value="in_stock">Còn hàng dồi dào (&gt; 5)</option>
              <option value="low_stock">Sắp hết hàng (1 - 5)</option>
              <option value="out_of_stock">Đã hết hàng (0)</option>
            </select>
          </div>

          {/* Business status filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Kinh doanh
            </label>
            <select
              value={statusFilter}
              onChange={(e: any) => setStatusFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-orange-500"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="available">Đang mở bán</option>
              <option value="unavailable">Đang ẩn / Tạm hết</option>
              <option value="featured">Sản phẩm nổi bật ⭐</option>
            </select>
          </div>

          {/* Price range filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Mức giá
            </label>
            <select
              value={priceFilter}
              onChange={(e: any) => setPriceFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-orange-500"
            >
              <option value="all">Tất cả mức giá</option>
              <option value="under_30k">Dưới 30.000 đ</option>
              <option value="30k_70k">30.000 đ - 70.000 đ</option>
              <option value="70k_150k">70.000 đ - 150.000 đ</option>
              <option value="above_150k">Trên 150.000 đ</option>
            </select>
          </div>

          {/* Sort order */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Sắp xếp
            </label>
            <select
              value={sortOrder}
              onChange={(e: any) => setSortOrder(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-orange-500"
            >
              <option value="newest">Mới nhất</option>
              <option value="stock_asc">Tồn kho: Thấp → Cao ⚠️</option>
              <option value="stock_desc">Tồn kho: Cao → Thấp</option>
              <option value="price_asc">Giá bán: Thấp → Cao</option>
              <option value="price_desc">Giá bán: Cao → Thấp</option>
              <option value="name_asc">Tên sản phẩm: A → Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden w-full">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Đang tải sản phẩm...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 space-y-2">
            <p>Không tìm thấy sản phẩm nào khớp với bộ lọc</p>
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
            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                  <tr>
                    <th className="py-3 px-4">Sản phẩm</th>
                    <th className="py-3 px-4">Danh mục</th>
                    <th className="py-3 px-4">Giá bán</th>
                    {canViewCostPrice && <th className="py-3 px-4">Giá vốn</th>}
                    <th className="py-3 px-4">Tồn kho</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedProducts.map((p) => {
                    const cat = categories.find((c) => c.id === p.categoryId);

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                              <Image src={p.image} alt={p.name} fill sizes="44px" className="object-cover" />
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 line-clamp-1">{p.name}</div>
                              <div className="text-[11px] text-slate-400 font-mono">ĐV: {p.unit}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-medium text-slate-700">{cat?.name || p.categoryId}</span>
                        </td>
                        <td className="py-3 px-4 font-black text-orange-600">
                          {formatPrice(p.price)}
                        </td>
                        {canViewCostPrice && (
                          <td className="py-3 px-4 font-mono text-slate-500">
                            {p.costPrice ? formatPrice(p.costPrice) : '-'}
                          </td>
                        )}
                        <td className="py-3 px-4">
                          <span
                            className={`font-black ${
                              p.stock <= 5
                                ? 'text-rose-600 bg-rose-50 px-2 py-0.5 rounded'
                                : 'text-slate-800'
                            }`}
                          >
                            {p.stock} {p.unit}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              p.isAvailable && p.stock > 0
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {p.isAvailable && p.stock > 0 ? 'Đang bán' : 'Tạm hết / Ẩn'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {canManageProducts ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => openEditModal(p)}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                                title="Chỉnh sửa sản phẩm"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(p.id, p.name)}
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition"
                                title="Xóa sản phẩm"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">Chỉ xem</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="block sm:hidden divide-y divide-slate-100">
              {paginatedProducts.map((p) => {
                const cat = categories.find((c) => c.id === p.categoryId);
                return (
                  <div key={p.id} className="p-3.5 flex items-start gap-3">
                    <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                      <Image src={p.image} alt={p.name} fill sizes="56px" className="object-cover" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-slate-900 text-xs line-clamp-1">{p.name}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                            p.stock <= 5
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          Tồn: {p.stock} {p.unit}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[11px] text-slate-400">{cat?.name}</span>
                        <span className="font-black text-orange-600">{formatPrice(p.price)}</span>
                      </div>

                      {canManageProducts && (
                        <div className="pt-1.5 flex items-center justify-end gap-2 border-t border-slate-50">
                          <button
                            onClick={() => openEditModal(p)}
                            className="px-2.5 py-1 text-xs font-semibold text-blue-600 bg-blue-50 rounded-lg flex items-center gap-1"
                          >
                            <Edit2 className="w-3 h-3" /> Sửa
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            className="px-2.5 py-1 text-xs font-semibold text-rose-600 bg-rose-50 rounded-lg flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" /> Xóa
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            <Pagination
              currentPage={currentPage}
              totalItems={filteredProducts.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[20, 50, 100]}
            />
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <h3 className="font-black text-base">
                {editingProduct ? 'Chỉnh Sửa Sản Phẩm' : 'Thêm Sản Phẩm Mới'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 overflow-y-auto space-y-4 text-xs flex-1">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Tên sản phẩm *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="VD: Tượng Gấu Bearbrick Mini..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Danh mục *</label>
                  <select
                    value={formCatId}
                    onChange={(e) => setFormCatId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.icon} {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Đơn vị tính *</label>
                  <input
                    type="text"
                    required
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    placeholder="cái, bộ, ly, chai, hũ..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Giá bán (VND) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="1000"
                    value={formPrice}
                    onChange={(e) => setFormPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-orange-600"
                  />
                </div>
                {canViewCostPrice && (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Giá vốn (VND)</label>
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      value={formCostPrice}
                      onChange={(e) => setFormCostPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-700"
                    />
                  </div>
                )}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Số lượng tồn kho *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formStock}
                    onChange={(e) => setFormStock(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div>
                <DriveImageUploader
                  currentImageUrl={formImage}
                  onImageUploaded={(url) => setFormImage(url)}
                  label="Hình ảnh sản phẩm (Tự động tải lên Google Drive YYYY/MM)"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Mô tả sản phẩm</label>
                <textarea
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Mô tả chi tiết về sản phẩm..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl resize-none"
                />
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={formFeatured}
                    onChange={(e) => setFormFeatured(e.target.checked)}
                    className="rounded text-orange-500 focus:ring-orange-400"
                  />
                  <span>Sản phẩm nổi bật</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={formAvailable}
                    onChange={(e) => setFormAvailable(e.target.checked)}
                    className="rounded text-orange-500 focus:ring-orange-400"
                  />
                  <span>Đang mở bán</span>
                </label>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 -mx-6 -mb-6 mt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-slate-300 text-white font-bold rounded-xl shadow"
                >
                  {saving ? 'Đang lưu...' : 'Lưu Sản Phẩm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
