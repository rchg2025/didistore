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
import SmartSelect from '@/components/SmartSelect';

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

  // Bulk Selection & Delete
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteModalOpen, setBulkDeleteModalOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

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

  // Bulk Selection Helpers
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllCurrentPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      const allPageSelected = paginatedProducts.length > 0 && paginatedProducts.every((p) => next.has(p.id));
      if (allPageSelected) {
        paginatedProducts.forEach((p) => next.delete(p.id));
      } else {
        paginatedProducts.forEach((p) => next.add(p.id));
      }
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedIds(new Set(filteredProducts.map((p) => p.id)));
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setBulkDeleting(true);
    try {
      const idsArray = Array.from(selectedIds);
      const res = await fetch('/api/products', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: idsArray }),
      });
      const data = await res.json();
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => !selectedIds.has(p.id)));
        setSelectedIds(new Set());
        setBulkDeleteModalOpen(false);
      } else {
        alert(data.error || 'Lỗi khi xóa nhiều sản phẩm');
      }
    } catch (e) {
      alert('Lỗi kết nối khi xóa sản phẩm');
    } finally {
      setBulkDeleting(false);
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

  const categoryOptions = useMemo(
    () => [
      { value: 'all', label: 'Tất cả danh mục', icon: '📁', count: products.length },
      ...categories.map((c) => ({
        value: c.id,
        label: c.name,
        icon: c.icon,
        count: products.filter((p) => p.categoryId === c.id).length,
      })),
    ],
    [categories, products]
  );

  const stockOptions = [
    { value: 'all', label: 'Tất cả tồn kho', icon: '📦' },
    { value: 'in_stock', label: 'Còn hàng (> 5)', icon: '🟢' },
    { value: 'low_stock', label: 'Sắp hết (1 - 5)', icon: '🟡' },
    { value: 'out_of_stock', label: 'Đã hết hàng (0)', icon: '🔴' },
  ];

  const statusOptions = [
    { value: 'all', label: 'Tất cả trạng thái', icon: '🏷️' },
    { value: 'available', label: 'Đang mở bán', icon: '🟢' },
    { value: 'unavailable', label: 'Đang ẩn / Tạm hết', icon: '⚪' },
    { value: 'featured', label: 'Sản phẩm nổi bật', icon: '⭐' },
  ];

  const priceOptions = [
    { value: 'all', label: 'Tất cả mức giá', icon: '💰' },
    { value: 'under_30k', label: 'Dưới 30.000 đ', icon: '💵' },
    { value: '30k_70k', label: '30k - 70.000 đ', icon: '💵' },
    { value: '70k_150k', label: '70k - 150.000 đ', icon: '💵' },
    { value: 'above_150k', label: 'Trên 150.000 đ', icon: '💎' },
  ];

  const sortOptions = [
    { value: 'newest', label: 'Mới nhất', icon: '⚡' },
    { value: 'stock_asc', label: 'Tồn: Thấp → Cao', icon: '⚠️' },
    { value: 'stock_desc', label: 'Tồn: Cao → Thấp', icon: '📦' },
    { value: 'price_asc', label: 'Giá: Thấp → Cao', icon: '📈' },
    { value: 'price_desc', label: 'Giá: Cao → Thấp', icon: '📉' },
    { value: 'name_asc', label: 'Tên: A → Z', icon: '🔤' },
  ];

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
              placeholder="Tìm thông minh tên, SKU, mô tả..."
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

          {/* Smart Searchable Dropdowns with icons */}
          <SmartSelect
            label="Danh mục"
            value={selectedCat}
            onChange={setSelectedCat}
            options={categoryOptions}
            searchPlaceholder="Tìm danh mục..."
          />

          <SmartSelect
            label="Tồn kho"
            value={stockFilter}
            onChange={(val: any) => setStockFilter(val)}
            options={stockOptions}
            searchPlaceholder="Tìm trạng thái tồn..."
          />

          <SmartSelect
            label="Kinh doanh"
            value={statusFilter}
            onChange={(val: any) => setStatusFilter(val)}
            options={statusOptions}
            searchPlaceholder="Tìm trạng thái bán..."
          />

          <SmartSelect
            label="Mức giá"
            value={priceFilter}
            onChange={(val: any) => setPriceFilter(val)}
            options={priceOptions}
            searchPlaceholder="Tìm khoảng giá..."
          />

          <SmartSelect
            label="Sắp xếp"
            value={sortOrder}
            onChange={(val: any) => setSortOrder(val)}
            options={sortOptions}
            searchPlaceholder="Tìm sắp xếp..."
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
              <span>Xóa lọc ({filteredProducts.length}/{products.length})</span>
            </button>
          )}
        </div>

        {/* Row 2: Category horizontal pill tabs on 1 line */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-semibold no-scrollbar pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`px-3 py-1.5 rounded-xl transition whitespace-nowrap flex items-center gap-1 active:scale-95 ${
              selectedCat === 'all'
                ? 'bg-orange-500 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <span>📁</span>
            <span>Tất cả</span>
            <span className="opacity-75 text-[10px]">({products.length})</span>
          </button>
          {categories.map((c) => {
            const countInCat = products.filter((p) => p.categoryId === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCat(c.id)}
                className={`px-3 py-1.5 rounded-xl transition whitespace-nowrap flex items-center gap-1 active:scale-95 ${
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
                    {canManageProducts && (
                      <th className="py-3 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={paginatedProducts.length > 0 && paginatedProducts.every((p) => selectedIds.has(p.id))}
                          onChange={toggleSelectAllCurrentPage}
                          className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 border-slate-300 cursor-pointer"
                          title="Chọn tất cả trang này"
                        />
                      </th>
                    )}
                    <th className="py-3 px-3 w-14 text-center">STT</th>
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
                  {paginatedProducts.map((p, idx) => {
                    const cat = categories.find((c) => c.id === p.categoryId);
                    const stt = (currentPage - 1) * pageSize + idx + 1;
                    const isSelected = selectedIds.has(p.id);

                    return (
                      <tr
                        key={p.id}
                        className={`transition ${isSelected ? 'bg-orange-50/70' : 'hover:bg-slate-50/80'}`}
                      >
                        {canManageProducts && (
                          <td className="py-3 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelect(p.id)}
                              className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 border-slate-300 cursor-pointer"
                            />
                          </td>
                        )}
                        <td className="py-3 px-3 text-center font-bold text-slate-400 font-mono text-[11px]">
                          {stt}
                        </td>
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
              {paginatedProducts.map((p, idx) => {
                const cat = categories.find((c) => c.id === p.categoryId);
                const stt = (currentPage - 1) * pageSize + idx + 1;
                const isSelected = selectedIds.has(p.id);

                return (
                  <div key={p.id} className={`p-3.5 flex items-start gap-3 transition ${isSelected ? 'bg-orange-50/70' : ''}`}>
                    {canManageProducts && (
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(p.id)}
                        className="w-4 h-4 mt-1 rounded text-orange-600 focus:ring-orange-500 border-slate-300 cursor-pointer shrink-0"
                      />
                    )}
                    <span className="text-[11px] font-bold font-mono text-slate-400 w-5 shrink-0 mt-1">#{stt}</span>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="bg-slate-900 text-white px-4 py-3.5 sm:p-5 flex items-center justify-between shrink-0">
              <h3 className="font-black text-base">
                {editingProduct ? 'Chỉnh Sửa Sản Phẩm' : 'Thêm Sản Phẩm Mới'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="flex flex-col flex-1 min-h-0">
              <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs flex-1">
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label className="block font-bold text-slate-700 mb-1">Danh mục *</label>
                    <SmartSelect
                      value={formCatId}
                      onChange={setFormCatId}
                      options={categories.map((c) => ({
                        value: c.id,
                        label: c.name,
                        icon: c.icon,
                      }))}
                      placeholder="Chọn danh mục"
                      searchPlaceholder="Tìm danh mục..."
                      className="w-full"
                      dropdownClassName="w-full min-w-[260px]"
                    />
                  </div>
                  <div className="min-w-0">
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

                <div className={`grid grid-cols-1 ${canViewCostPrice ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
                  <div className="min-w-0">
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
                    <div className="min-w-0">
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
                  <div className="min-w-0">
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

                <div className="min-w-0">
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

                <div className="flex flex-wrap items-center gap-4 sm:gap-6 pt-1">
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
              </div>

              <div className="px-4 py-3 sm:p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 shrink-0 text-xs">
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

      {/* Floating Bulk Action Bar */}
      {canManageProducts && selectedIds.size > 0 && (
        <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] sm:w-auto max-w-lg bg-slate-900 text-white px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-2xl shadow-2xl flex items-center justify-between sm:justify-start gap-2.5 sm:gap-4 border border-slate-700 animate-in slide-in-from-bottom-5 duration-200 text-xs">
          <span className="font-bold flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-orange-500 text-white flex items-center justify-center text-[10px]">
              {selectedIds.size}
            </span>
            <span>Đã chọn {selectedIds.size} sản phẩm</span>
          </span>

          <div className="h-4 w-px bg-slate-700 hidden sm:block" />

          {selectedIds.size < filteredProducts.length && (
            <button
              type="button"
              onClick={selectAllFiltered}
              className="text-orange-400 hover:text-orange-300 font-semibold underline underline-offset-2 hidden sm:inline"
            >
              Chọn tất cả ({filteredProducts.length})
            </button>
          )}

          <button
            type="button"
            onClick={clearSelection}
            className="text-slate-400 hover:text-white"
          >
            Bỏ chọn
          </button>

          <button
            type="button"
            onClick={() => setBulkDeleteModalOpen(true)}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl flex items-center gap-1.5 shadow-sm active:scale-95 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa ({selectedIds.size})</span>
          </button>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {bulkDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-black text-slate-900">
                Xác Nhận Xóa {selectedIds.size} Sản Phẩm?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Bạn có chắc chắn muốn xóa vĩnh viễn <strong>{selectedIds.size}</strong> sản phẩm đã chọn không? Thao tác này sẽ cập nhật lại kho và không thể hoàn tác.
              </p>
            </div>

            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBulkDeleteModalOpen(false)}
                disabled={bulkDeleting}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
              >
                Hủy Bỏ
              </button>
              <button
                type="button"
                onClick={handleBulkDelete}
                disabled={bulkDeleting}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow transition flex items-center justify-center gap-1.5"
              >
                {bulkDeleting ? 'Đang xóa...' : `Xóa ${selectedIds.size} Mục`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
