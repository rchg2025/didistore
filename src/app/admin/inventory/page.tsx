'use client';

import React, { useEffect, useState, useMemo } from 'react';
import {
  Boxes,
  Plus,
  Search,
  Filter,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  PackageCheck,
  FileText,
  History,
  Layers,
  ArrowUpDown,
  Calendar,
  User,
  DollarSign,
  AlertCircle,
  Eye,
  Edit3,
  X,
  Truck,
  Building2,
  Trash2,
  Sparkles,
} from 'lucide-react';
import Image from 'next/image';
import Pagination from '@/components/Pagination';
import SmartSelect from '@/components/SmartSelect';

interface ProductInventory {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  price: number;
  costPrice?: number;
  stock: number;
  unit: string;
  image: string;
  stockStatus: 'out_of_stock' | 'low_stock' | 'in_stock';
  totalCostValue?: number;
  totalRetailValue: number;
}

interface InventoryStats {
  totalSkus: number;
  totalStockUnits: number;
  totalInventoryCost: number;
  totalInventoryRetail: number;
  outOfStockCount: number;
  lowStockCount: number;
  wellStockedCount: number;
  totalReceiptsCount: number;
  totalReceiptsAmount: number;
}

interface ReceiptItem {
  productId: string;
  productName: string;
  productImage?: string;
  unit: string;
  quantity: number;
  importPrice: number;
  total: number;
}

interface InventoryReceipt {
  id: string;
  code: string;
  supplier: string;
  supplierPhone?: string;
  items: ReceiptItem[];
  totalQuantity: number;
  totalAmount: number;
  paymentStatus: 'paid' | 'partial' | 'unpaid';
  paidAmount?: number;
  note?: string;
  createdByName: string;
  createdAt: string;
}

interface InventoryLog {
  id: string;
  productId: string;
  productName: string;
  productImage?: string;
  unit?: string;
  type: 'import' | 'sale' | 'adjustment' | 'return';
  changeQty: number;
  beforeStock: number;
  afterStock: number;
  referenceCode: string;
  note?: string;
  createdByName: string;
  createdAt: string;
}

export default function AdminInventoryPage() {
  const [activeTab, setActiveTab] = useState<'stock' | 'receipts' | 'logs' | 'alerts'>('stock');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Data states
  const [stats, setStats] = useState<InventoryStats | null>(null);
  const [products, setProducts] = useState<ProductInventory[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string; icon: string }[]>([]);
  const [receipts, setReceipts] = useState<InventoryReceipt[]>([]);
  const [logs, setLogs] = useState<InventoryLog[]>([]);

  // Filter states - Tab 1 (Stock)
  const [stockSearch, setStockSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockStatusFilter, setStockStatusFilter] = useState<'all' | 'out_of_stock' | 'low_stock' | 'well_stocked'>('all');

  // Filter states - Tab 2 (Receipts)
  const [receiptSearch, setReceiptSearch] = useState('');

  // Filter states - Tab 3 (Logs)
  const [logSearch, setLogSearch] = useState('');
  const [logTypeFilter, setLogTypeFilter] = useState('all');

  // Modal states
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<InventoryReceipt | null>(null);
  const [adjustTargetProduct, setAdjustTargetProduct] = useState<ProductInventory | null>(null);
  const [adjustNewStock, setAdjustNewStock] = useState<number>(0);
  const [adjustReason, setAdjustReason] = useState('Kiểm kê định kỳ');
  const [adjustSubmitting, setAdjustSubmitting] = useState(false);

  // Receipt creation state
  const [receiptSupplier, setReceiptSupplier] = useState('');
  const [receiptPhone, setReceiptPhone] = useState('');
  const [receiptNote, setReceiptNote] = useState('');
  const [receiptItems, setReceiptItems] = useState<ReceiptItem[]>([]);
  const [receiptSubmitting, setReceiptSubmitting] = useState(false);
  const [selectedProdForReceipt, setSelectedProdForReceipt] = useState('');

  // Bulk Selection & Delete states
  const [selectedStockIds, setSelectedStockIds] = useState<Set<string>>(new Set());
  const [bulkStockDeleteModalOpen, setBulkStockDeleteModalOpen] = useState(false);
  const [bulkStockDeleting, setBulkStockDeleting] = useState(false);
  const [singleStockItemToDelete, setSingleStockItemToDelete] = useState<ProductInventory | null>(null);

  const [selectedReceiptIds, setSelectedReceiptIds] = useState<Set<string>>(new Set());
  const [bulkReceiptDeleteModalOpen, setBulkReceiptDeleteModalOpen] = useState(false);
  const [bulkReceiptDeleting, setBulkReceiptDeleting] = useState(false);
  const [singleReceiptToDelete, setSingleReceiptToDelete] = useState<InventoryReceipt | null>(null);

  const [selectedLogIds, setSelectedLogIds] = useState<Set<string>>(new Set());
  const [bulkLogDeleteModalOpen, setBulkLogDeleteModalOpen] = useState(false);
  const [bulkLogDeleting, setBulkLogDeleting] = useState(false);

  // Notifications
  const [toastMsg, setToastMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ type, text });
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Fetch all inventory data
  const loadData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);

    try {
      // 1. Fetch products & stats
      const invRes = await fetch(`/api/inventory?search=${encodeURIComponent(stockSearch)}&categoryId=${categoryFilter}&stockStatus=${stockStatusFilter}`);
      const invData = await invRes.json();
      if (invData.success) {
        setProducts(invData.products || []);
        setStats(invData.stats || null);
        setCategories(invData.categories || []);
      }

      // 2. Fetch receipts
      const rcpRes = await fetch('/api/inventory/receipts');
      const rcpData = await rcpRes.json();
      if (rcpData.success) {
        setReceipts(rcpData.receipts || []);
      }

      // 3. Fetch logs
      const logRes = await fetch('/api/inventory/logs');
      const logData = await logRes.json();
      if (logData.success) {
        setLogs(logData.logs || []);
      }
    } catch (err) {
      console.error('Failed to load inventory data:', err);
      showToast('Lỗi khi tải dữ liệu kho', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [categoryFilter, stockStatusFilter]);

  // Debounced or direct search trigger
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData(true);
  };

  // Open adjust modal for a product
  const handleOpenAdjust = (prod: ProductInventory) => {
    setAdjustTargetProduct(prod);
    setAdjustNewStock(prod.stock);
    setAdjustReason('Kiểm kê định kỳ');
    setIsAdjustModalOpen(true);
  };

  // Submit stock adjustment
  const handleSaveAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTargetProduct) return;

    setAdjustSubmitting(true);
    try {
      const res = await fetch('/api/inventory/adjust', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: adjustTargetProduct.id,
          newStock: adjustNewStock,
          reason: adjustReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi cập nhật');

      showToast(data.message || 'Điều chỉnh tồn kho thành công!');
      setIsAdjustModalOpen(false);
      loadData(true);
    } catch (err: any) {
      showToast(err.message || 'Lỗi khi cập nhật kho', 'error');
    } finally {
      setAdjustSubmitting(false);
    }
  };

  // Open create receipt modal (optionally prefilling 1 product)
  const handleOpenReceiptModal = (prefillProd?: ProductInventory) => {
    setReceiptSupplier('');
    setReceiptPhone('');
    setReceiptNote('');
    setSelectedProdForReceipt('');

    if (prefillProd) {
      setReceiptItems([
        {
          productId: prefillProd.id,
          productName: prefillProd.name,
          productImage: prefillProd.image,
          unit: prefillProd.unit,
          quantity: 20,
          importPrice: prefillProd.costPrice || Math.round(prefillProd.price * 0.6),
          total: 20 * (prefillProd.costPrice || Math.round(prefillProd.price * 0.6)),
        },
      ]);
    } else {
      setReceiptItems([]);
    }
    setIsReceiptModalOpen(true);
  };

  // Add product to receipt form
  const handleAddProductToReceipt = () => {
    if (!selectedProdForReceipt) return;
    const prod = products.find((p) => p.id === selectedProdForReceipt);
    if (!prod) return;

    if (receiptItems.some((item) => item.productId === prod.id)) {
      showToast('Sản phẩm này đã có trong danh sách nhập', 'error');
      return;
    }

    const defaultPrice = prod.costPrice || Math.round(prod.price * 0.6);
    const newItem: ReceiptItem = {
      productId: prod.id,
      productName: prod.name,
      productImage: prod.image,
      unit: prod.unit,
      quantity: 10,
      importPrice: defaultPrice,
      total: 10 * defaultPrice,
    };

    setReceiptItems([...receiptItems, newItem]);
    setSelectedProdForReceipt('');
  };

  const handleUpdateReceiptItem = (index: number, field: 'quantity' | 'importPrice', value: number) => {
    const updated = [...receiptItems];
    const item = { ...updated[index] };
    if (field === 'quantity') item.quantity = Math.max(1, value);
    if (field === 'importPrice') item.importPrice = Math.max(0, value);
    item.total = item.quantity * item.importPrice;
    updated[index] = item;
    setReceiptItems(updated);
  };

  const handleRemoveReceiptItem = (index: number) => {
    setReceiptItems(receiptItems.filter((_, i) => i !== index));
  };

  const receiptTotalQty = receiptItems.reduce((acc, i) => acc + i.quantity, 0);
  const receiptTotalAmount = receiptItems.reduce((acc, i) => acc + i.total, 0);

  // Submit create receipt
  const handleSubmitReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiptSupplier.trim()) {
      showToast('Vui lòng nhập tên nhà cung cấp', 'error');
      return;
    }
    if (receiptItems.length === 0) {
      showToast('Vui lòng thêm ít nhất 1 sản phẩm vào phiếu nhập', 'error');
      return;
    }

    setReceiptSubmitting(true);
    try {
      const res = await fetch('/api/inventory/receipts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supplier: receiptSupplier.trim(),
          supplierPhone: receiptPhone.trim(),
          note: receiptNote.trim(),
          items: receiptItems,
          paymentStatus: 'paid',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi tạo phiếu');

      showToast(data.message || 'Tạo phiếu nhập thành công!');
      setIsReceiptModalOpen(false);
      loadData(true);
      setActiveTab('receipts');
    } catch (err: any) {
      showToast(err.message || 'Lỗi khi tạo phiếu nhập', 'error');
    } finally {
      setReceiptSubmitting(false);
    }
  };

  // Filtered receipts
  const filteredReceipts = useMemo(() => {
    if (!receiptSearch.trim()) return receipts;
    const q = receiptSearch.toLowerCase().trim();
    return receipts.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.supplier.toLowerCase().includes(q) ||
        (r.note && r.note.toLowerCase().includes(q)) ||
        r.items.some((i) => i.productName.toLowerCase().includes(q))
    );
  }, [receipts, receiptSearch]);

  // Filtered logs
  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      const matchType = logTypeFilter === 'all' || l.type === logTypeFilter;
      const q = logSearch.toLowerCase().trim();
      const matchSearch =
        !q ||
        l.productName.toLowerCase().includes(q) ||
        l.referenceCode.toLowerCase().includes(q) ||
        (l.note && l.note.toLowerCase().includes(q)) ||
        l.createdByName.toLowerCase().includes(q);
      return matchType && matchSearch;
    });
  }, [logs, logSearch, logTypeFilter]);

  // Alert products (out of stock or low stock)
  const alertProducts = useMemo(() => {
    return products.filter((p) => p.stock <= 5).sort((a, b) => a.stock - b.stock);
  }, [products]);

  // Pagination states for the 3 tabs
  const [stockPage, setStockPage] = useState(1);
  const [stockPageSize, setStockPageSize] = useState(20);
  const [receiptPage, setReceiptPage] = useState(1);
  const [receiptPageSize, setReceiptPageSize] = useState(20);
  const [logPage, setLogPage] = useState(1);
  const [logPageSize, setLogPageSize] = useState(20);

  useEffect(() => {
    setStockPage(1);
  }, [stockSearch, categoryFilter, stockStatusFilter]);

  useEffect(() => {
    setReceiptPage(1);
  }, [receiptSearch]);

  useEffect(() => {
    setLogPage(1);
  }, [logSearch, logTypeFilter]);

  const paginatedProducts = useMemo(() => {
    const start = (stockPage - 1) * stockPageSize;
    return products.slice(start, start + stockPageSize);
  }, [products, stockPage, stockPageSize]);

  const paginatedReceipts = useMemo(() => {
    const start = (receiptPage - 1) * receiptPageSize;
    return filteredReceipts.slice(start, start + receiptPageSize);
  }, [filteredReceipts, receiptPage, receiptPageSize]);

  const paginatedLogs = useMemo(() => {
    const start = (logPage - 1) * logPageSize;
    return filteredLogs.slice(start, start + logPageSize);
  }, [filteredLogs, logPage, logPageSize]);

  // --- STOCK SELECTION HANDLERS ---
  const isAllStockCurrentPageSelected = useMemo(() => {
    if (paginatedProducts.length === 0) return false;
    return paginatedProducts.every((p) => selectedStockIds.has(p.id));
  }, [paginatedProducts, selectedStockIds]);

  const toggleSelectStock = (id: string) => {
    const next = new Set(selectedStockIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedStockIds(next);
  };

  const toggleSelectAllCurrentStockPage = () => {
    const next = new Set(selectedStockIds);
    if (isAllStockCurrentPageSelected) {
      paginatedProducts.forEach((p) => next.delete(p.id));
    } else {
      paginatedProducts.forEach((p) => next.add(p.id));
    }
    setSelectedStockIds(next);
  };

  const selectAllFilteredStock = () => {
    setSelectedStockIds(new Set(products.map((p) => p.id)));
  };

  const clearStockSelection = () => {
    setSelectedStockIds(new Set());
  };

  const handleBulkDeleteStock = async () => {
    const ids = Array.from(selectedStockIds);
    if (ids.length === 0) return;
    setBulkStockDeleting(true);
    try {
      const res = await fetch('/api/products', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi khi xóa sản phẩm');
      showToast(`Đã xóa thành công ${ids.length} sản phẩm khỏi kho hàng!`);
      clearStockSelection();
      setBulkStockDeleteModalOpen(false);
      loadData(true);
    } catch (err: any) {
      showToast(err.message || 'Lỗi xóa sản phẩm', 'error');
    } finally {
      setBulkStockDeleting(false);
    }
  };

  const handleSingleDeleteStock = async (prod: ProductInventory) => {
    try {
      const res = await fetch(`/api/products/${prod.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi khi xóa sản phẩm');
      showToast(`Đã xóa sản phẩm "${prod.name}" thành công!`);
      setSingleStockItemToDelete(null);
      setSelectedStockIds((prev) => {
        const next = new Set(prev);
        next.delete(prod.id);
        return next;
      });
      loadData(true);
    } catch (err: any) {
      showToast(err.message || 'Lỗi xóa sản phẩm', 'error');
    }
  };

  // --- RECEIPTS SELECTION HANDLERS ---
  const isAllReceiptCurrentPageSelected = useMemo(() => {
    if (paginatedReceipts.length === 0) return false;
    return paginatedReceipts.every((r) => selectedReceiptIds.has(r.id));
  }, [paginatedReceipts, selectedReceiptIds]);

  const toggleSelectReceipt = (id: string) => {
    const next = new Set(selectedReceiptIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedReceiptIds(next);
  };

  const toggleSelectAllCurrentReceiptPage = () => {
    const next = new Set(selectedReceiptIds);
    if (isAllReceiptCurrentPageSelected) {
      paginatedReceipts.forEach((r) => next.delete(r.id));
    } else {
      paginatedReceipts.forEach((r) => next.add(r.id));
    }
    setSelectedReceiptIds(next);
  };

  const selectAllFilteredReceipts = () => {
    setSelectedReceiptIds(new Set(filteredReceipts.map((r) => r.id)));
  };

  const clearReceiptSelection = () => {
    setSelectedReceiptIds(new Set());
  };

  const handleBulkDeleteReceipts = async () => {
    const ids = Array.from(selectedReceiptIds);
    if (ids.length === 0) return;
    setBulkReceiptDeleting(true);
    try {
      const res = await fetch('/api/inventory/receipts', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi khi xóa phiếu');
      showToast(`Đã xóa thành công ${ids.length} phiếu nhập kho!`);
      clearReceiptSelection();
      setBulkReceiptDeleteModalOpen(false);
      loadData(true);
    } catch (err: any) {
      showToast(err.message || 'Lỗi xóa phiếu', 'error');
    } finally {
      setBulkReceiptDeleting(false);
    }
  };

  const handleSingleDeleteReceipt = async (rcp: InventoryReceipt) => {
    try {
      const res = await fetch('/api/inventory/receipts', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: rcp.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi khi xóa phiếu');
      showToast(`Đã xóa phiếu nhập "${rcp.code}" thành công!`);
      setSingleReceiptToDelete(null);
      setSelectedReceiptIds((prev) => {
        const next = new Set(prev);
        next.delete(rcp.id);
        return next;
      });
      loadData(true);
    } catch (err: any) {
      showToast(err.message || 'Lỗi xóa phiếu', 'error');
    }
  };

  // --- LOGS SELECTION HANDLERS ---
  const isAllLogCurrentPageSelected = useMemo(() => {
    if (paginatedLogs.length === 0) return false;
    return paginatedLogs.every((l) => selectedLogIds.has(l.id));
  }, [paginatedLogs, selectedLogIds]);

  const toggleSelectLog = (id: string) => {
    const next = new Set(selectedLogIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedLogIds(next);
  };

  const toggleSelectAllCurrentLogPage = () => {
    const next = new Set(selectedLogIds);
    if (isAllLogCurrentPageSelected) {
      paginatedLogs.forEach((l) => next.delete(l.id));
    } else {
      paginatedLogs.forEach((l) => next.add(l.id));
    }
    setSelectedLogIds(next);
  };

  const selectAllFilteredLogs = () => {
    setSelectedLogIds(new Set(filteredLogs.map((l) => l.id)));
  };

  const clearLogSelection = () => {
    setSelectedLogIds(new Set());
  };

  const handleBulkDeleteLogs = async () => {
    const ids = Array.from(selectedLogIds);
    if (ids.length === 0) return;
    setBulkLogDeleting(true);
    try {
      const res = await fetch('/api/inventory/logs', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi khi xóa lịch sử');
      showToast(`Đã xóa thành công ${ids.length} dòng lịch sử kho!`);
      clearLogSelection();
      setBulkLogDeleteModalOpen(false);
      loadData(true);
    } catch (err: any) {
      showToast(err.message || 'Lỗi xóa lịch sử', 'error');
    } finally {
      setBulkLogDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMsg && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all ${
            toastMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-red-50 text-red-800 border-red-200'
          }`}
        >
          {toastMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertCircle className="w-5 h-5 text-red-600" />}
          <span>{toastMsg.text}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-white shadow-md shadow-orange-500/20">
            <Boxes className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
              Quản Lý Kho & Nhập Hàng
              <span className="text-xs bg-orange-100 text-orange-800 font-semibold px-2.5 py-0.5 rounded-full border border-orange-200">
                Thông Minh
              </span>
            </h1>
            <p className="text-sm text-slate-500">
              Kiểm kê tồn kho thực tế, lập phiếu nhập hàng, quản lý dòng tiền và lịch sử xuất nhập kho.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Làm mới</span>
          </button>

          <button
            onClick={() => handleOpenReceiptModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 rounded-xl shadow-sm shadow-orange-500/20 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo Phiếu Nhập</span>
          </button>
        </div>
      </div>

      {/* Top Stats Overview Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Card 1: Tổng mã hàng & tồn */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col justify-between hover:shadow-md transition">
            <div>
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-3">
                <span className="tracking-wide uppercase">TỔNG MÃ HÀNG (SKU)</span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                  <Boxes className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900">{stats.totalSkus}</span>
                <span className="text-xs text-slate-500 font-medium">mã hàng</span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 flex items-center justify-between">
              <span>Tổng số lượng:</span>
              <span className="font-bold text-blue-600">{stats.totalStockUnits.toLocaleString('vi-VN')} món</span>
            </div>
          </div>

          {/* Card 2: Giá trị vốn tồn kho */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col justify-between hover:shadow-md transition">
            <div>
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-3">
                <span className="tracking-wide uppercase">GIÁ TRỊ VỐN TỒN KHO</span>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-600">
                {stats.totalInventoryCost ? stats.totalInventoryCost.toLocaleString('vi-VN') + ' đ' : 'Bảo mật'}
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
              <span>Bán lẻ dự kiến:</span>
              <span className="font-bold text-slate-700">{stats.totalInventoryRetail.toLocaleString('vi-VN')} đ</span>
            </div>
          </div>

          {/* Card 3: Cảnh báo sắp hết / hết hàng */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col justify-between hover:shadow-md transition">
            <div>
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-3">
                <span className="tracking-wide uppercase">CẢNH BÁO TỒN KHO</span>
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-red-600">{stats.outOfStockCount}</span>
                <span className="text-xs text-red-500 font-semibold">hết hàng</span>
                <span className="text-slate-300 mx-1">|</span>
                <span className="text-2xl sm:text-3xl font-black text-amber-500">{stats.lowStockCount}</span>
                <span className="text-xs text-amber-600 font-semibold">sắp hết</span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-emerald-600 flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{stats.wellStockedCount} món tồn dồi dào</span>
            </div>
          </div>

          {/* Card 4: Tổng phiếu nhập */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col justify-between hover:shadow-md transition">
            <div>
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-3">
                <span className="tracking-wide uppercase">LỊCH SỬ NHẬP HÀNG</span>
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 border border-purple-100">
                  <FileText className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-purple-700">{stats.totalReceiptsCount}</span>
                <span className="text-xs text-slate-500 font-medium">phiếu nhập</span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
              <span>Tổng chi phí nhập:</span>
              <span className="font-bold text-slate-700">{stats.totalReceiptsAmount.toLocaleString('vi-VN')} đ</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Tabs Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex items-center border-b border-slate-200 px-4 pt-2 overflow-x-auto gap-2">
          <button
            onClick={() => setActiveTab('stock')}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
              activeTab === 'stock'
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Boxes className="w-4 h-4" />
            <span>Tồn Kho & Kiểm Kê</span>
            <span className="ml-1 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold">
              {products.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('receipts')}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
              activeTab === 'receipts'
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Phiếu Nhập Hàng</span>
            <span className="ml-1 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold">
              {receipts.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('logs')}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
              activeTab === 'logs'
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Lịch Sử Biến Động Kho</span>
            <span className="ml-1 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold">
              {logs.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('alerts')}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
              activeTab === 'alerts'
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span>Cảnh Báo Cần Nhập</span>
            {alertProducts.length > 0 && (
              <span className="ml-1 text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-bold animate-pulse">
                {alertProducts.length}
              </span>
            )}
          </button>
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: TỒN KHO & KIỂM KÊ                                                  */}
        {/* ========================================================================= */}
        {activeTab === 'stock' && (
          <div className="p-5 space-y-4">
            {/* Search and Filters Bar */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {/* Smart Search Form */}
              <form onSubmit={handleSearchSubmit} className="relative min-w-[200px] sm:min-w-[260px] flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Tìm tên sản phẩm, mã SKU, danh mục..."
                  value={stockSearch}
                  onChange={(e) => setStockSearch(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition"
                />
                {stockSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setStockSearch('');
                      loadData(true);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </form>

              {/* Category Dropdown */}
              <SmartSelect
                label="Danh mục"
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={[
                  { value: 'all', label: 'Tất cả danh mục', icon: '📁', count: products.length },
                  ...categories.map((c) => ({
                    value: c.id,
                    label: c.name,
                    icon: c.icon,
                  })),
                ]}
                searchPlaceholder="Tìm danh mục..."
              />

              {/* Stock Status Filter */}
              <SmartSelect
                label="Trạng thái tồn"
                value={stockStatusFilter}
                onChange={(val: any) => setStockStatusFilter(val)}
                options={[
                  { value: 'all', label: 'Tất cả tồn kho', icon: '📦' },
                  { value: 'out_of_stock', label: 'Hết hàng (0)', icon: '🔴', count: stats?.outOfStockCount },
                  { value: 'low_stock', label: 'Sắp hết (≤ 5)', icon: '🟡', count: stats?.lowStockCount },
                  { value: 'well_stocked', label: 'Dồi dào', icon: '🟢', count: stats?.wellStockedCount },
                ]}
                searchPlaceholder="Tìm trạng thái..."
                align="right"
              />
            </div>

            {/* Products Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 font-semibold text-xs uppercase border-b border-slate-200">
                    <tr>
                      <th className="py-3.5 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={isAllStockCurrentPageSelected}
                          onChange={toggleSelectAllCurrentStockPage}
                          className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer accent-orange-600"
                        />
                      </th>
                      <th className="py-3.5 px-2 w-12 text-center">STT</th>
                      <th className="py-3.5 px-4">Sản Phẩm & Mã</th>
                      <th className="py-3.5 px-4">Danh Mục</th>
                      <th className="py-3.5 px-4 text-right">Giá Vốn</th>
                      <th className="py-3.5 px-4 text-right">Giá Bán Lẻ</th>
                      <th className="py-3.5 px-4 text-center">Tồn Kho</th>
                      <th className="py-3.5 px-4 text-right">Giá Trị Tồn</th>
                      <th className="py-3.5 px-4 text-center">Trạng Thái</th>
                      <th className="py-3.5 px-4 text-center">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr>
                        <td colSpan={10} className="py-12 text-center text-slate-400">
                          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-orange-500" />
                          Đang tải dữ liệu tồn kho...
                        </td>
                      </tr>
                    ) : products.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-12 text-center text-slate-400">
                          <Boxes className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                          Không tìm thấy sản phẩm nào khớp với bộ lọc tìm kiếm.
                        </td>
                      </tr>
                    ) : (
                      paginatedProducts.map((p, idx) => {
                        const stt = (stockPage - 1) * stockPageSize + idx + 1;
                        const isOutOfStock = p.stock === 0;
                        const isLowStock = p.stock > 0 && p.stock <= 5;

                        return (
                          <tr key={p.id} className={`hover:bg-slate-50/70 transition ${selectedStockIds.has(p.id) ? 'bg-orange-50/40' : ''}`}>
                            <td className="py-3.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={selectedStockIds.has(p.id)}
                                onChange={() => toggleSelectStock(p.id)}
                                className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer accent-orange-600"
                              />
                            </td>
                            <td className="py-3.5 px-2 text-center font-bold text-slate-400 font-mono text-xs">
                              {stt}
                            </td>
                            {/* Product Info */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-11 h-11 relative rounded-lg overflow-hidden bg-slate-100 border border-slate-200 flex-shrink-0">
                                  {p.image ? (
                                    <Image src={p.image} alt={p.name} fill className="object-cover" />
                                  ) : (
                                    <Boxes className="w-5 h-5 text-slate-400 m-auto" />
                                  )}
                                </div>
                                <div>
                                  <div className="font-semibold text-slate-900 leading-tight max-w-xs line-clamp-1">
                                    {p.name}
                                  </div>
                                  <div className="text-xs text-slate-400 mt-0.5">
                                    Mã: <span className="font-mono text-slate-600">{p.id}</span>
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Category */}
                            <td className="py-3.5 px-4">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-700">
                                <span>{p.categoryIcon}</span>
                                <span>{p.categoryName}</span>
                              </span>
                            </td>

                            {/* Cost Price */}
                            <td className="py-3.5 px-4 text-right font-medium text-slate-500">
                              {p.costPrice !== undefined ? p.costPrice.toLocaleString('vi-VN') + ' đ' : '---'}
                            </td>

                            {/* Retail Price */}
                            <td className="py-3.5 px-4 text-right font-semibold text-slate-900">
                              {p.price.toLocaleString('vi-VN')} đ
                            </td>

                            {/* Stock Quantity */}
                            <td className="py-3.5 px-4 text-center">
                              <span
                                className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                                  isOutOfStock
                                    ? 'bg-red-100 text-red-700 border border-red-200'
                                    : isLowStock
                                    ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                }`}
                              >
                                {p.stock} {p.unit}
                              </span>
                            </td>

                            {/* Total Inventory Cost Value */}
                            <td className="py-3.5 px-4 text-right font-semibold text-slate-700">
                              {p.totalCostValue !== undefined
                                ? p.totalCostValue.toLocaleString('vi-VN') + ' đ'
                                : (p.price * p.stock).toLocaleString('vi-VN') + ' đ'}
                            </td>

                            {/* Stock Status Badge */}
                            <td className="py-3.5 px-4 text-center">
                              {isOutOfStock ? (
                                <span className="inline-flex items-center gap-1 text-xs text-red-600 font-semibold">
                                  <AlertCircle className="w-3.5 h-3.5" /> Hết hàng
                                </span>
                              ) : isLowStock ? (
                                <span className="inline-flex items-center gap-1 text-xs text-amber-600 font-semibold">
                                  <AlertTriangle className="w-3.5 h-3.5" /> Sắp hết (≤5)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Dồi dào
                                </span>
                              )}
                            </td>

                            {/* Actions */}
                            <td className="py-3.5 px-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => handleOpenAdjust(p)}
                                  className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                  title="Kiểm kê / Điều chỉnh tồn"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleOpenReceiptModal(p)}
                                  className="p-1.5 text-slate-600 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition"
                                  title="Nhập thêm hàng cho món này"
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => setSingleStockItemToDelete(p)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                                  title="Xóa sản phẩm này"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={stockPage}
                totalItems={products.length}
                pageSize={stockPageSize}
                onPageChange={setStockPage}
                onPageSizeChange={setStockPageSize}
              />
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: PHIẾU NHẬP HÀNG                                                    */}
        {/* ========================================================================= */}
        {activeTab === 'receipts' && (
          <div className="p-5 space-y-4">
            {/* Receipts Header & Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Tìm theo mã phiếu PNK, nhà cung cấp, tên sản phẩm..."
                  value={receiptSearch}
                  onChange={(e) => setReceiptSearch(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <button
                onClick={() => handleOpenReceiptModal()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-xl shadow-sm transition"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo Phiếu Nhập Hàng</span>
              </button>
            </div>

            {/* Receipts Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 font-semibold text-xs uppercase border-b border-slate-200">
                    <tr>
                      <th className="py-3.5 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={isAllReceiptCurrentPageSelected}
                          onChange={toggleSelectAllCurrentReceiptPage}
                          className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer accent-orange-600"
                        />
                      </th>
                      <th className="py-3.5 px-2 w-12 text-center">STT</th>
                      <th className="py-3.5 px-4">Mã Phiếu</th>
                      <th className="py-3.5 px-4">Ngày Nhập</th>
                      <th className="py-3.5 px-4">Nhà Cung Cấp</th>
                      <th className="py-3.5 px-4 text-center">Số Mặt Hàng</th>
                      <th className="py-3.5 px-4 text-center">Tổng SL</th>
                      <th className="py-3.5 px-4 text-right">Tổng Tiền</th>
                      <th className="py-3.5 px-4">Người Nhập</th>
                      <th className="py-3.5 px-4 text-center">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredReceipts.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-12 text-center text-slate-400">
                          Chưa có phiếu nhập hàng nào.
                        </td>
                      </tr>
                    ) : (
                      paginatedReceipts.map((rcp, idx) => {
                        const stt = (receiptPage - 1) * receiptPageSize + idx + 1;
                        return (
                        <tr key={rcp.id} className={`hover:bg-slate-50/70 transition ${selectedReceiptIds.has(rcp.id) ? 'bg-orange-50/40' : ''}`}>
                          <td className="py-3.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={selectedReceiptIds.has(rcp.id)}
                              onChange={() => toggleSelectReceipt(rcp.id)}
                              className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer accent-orange-600"
                            />
                          </td>
                          <td className="py-3.5 px-2 text-center font-bold text-slate-400 font-mono text-xs">
                            {stt}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-orange-600">
                            {rcp.code}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 text-xs">
                            {new Date(rcp.createdAt).toLocaleDateString('vi-VN')} {new Date(rcp.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-900">{rcp.supplier}</div>
                            {rcp.supplierPhone && (
                              <div className="text-xs text-slate-400">{rcp.supplierPhone}</div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center font-medium text-slate-700">
                            {rcp.items.length} món
                          </td>
                          <td className="py-3.5 px-4 text-center font-bold text-slate-900">
                            {rcp.totalQuantity}
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-emerald-600">
                            {rcp.totalAmount.toLocaleString('vi-VN')} đ
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 text-xs">
                            {rcp.createdByName}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => setSelectedReceipt(rcp)}
                                className="px-2.5 py-1.5 text-xs font-medium text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 rounded-lg transition"
                              >
                                Xem phiếu
                              </button>
                              <button
                                onClick={() => setSingleReceiptToDelete(rcp)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                                title="Xóa phiếu nhập này"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={receiptPage}
                totalItems={filteredReceipts.length}
                pageSize={receiptPageSize}
                onPageChange={setReceiptPage}
                onPageSizeChange={setReceiptPageSize}
              />
            </div>
          </div>
        )}
        {/* ========================================================================= */}
        {activeTab === 'logs' && (
          <div className="p-5 space-y-4">
            {/* Filter Logs */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="relative min-w-[200px] sm:min-w-[260px] flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Tìm theo sản phẩm, mã phiếu/đơn, ghi chú, người làm..."
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <SmartSelect
                label="Loại giao dịch"
                value={logTypeFilter}
                onChange={setLogTypeFilter}
                options={[
                  { value: 'all', label: 'Tất cả loại giao dịch', icon: '📋' },
                  { value: 'import', label: 'Nhập kho (+)', icon: '🟢' },
                  { value: 'sale', label: 'Bán hàng (-)', icon: '🔴' },
                  { value: 'adjustment', label: 'Kiểm kê / Điều chỉnh', icon: '🔵' },
                ]}
                searchPlaceholder="Tìm loại giao dịch..."
                align="right"
              />
            </div>

            {/* Logs Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 font-semibold text-xs uppercase border-b border-slate-200">
                    <tr>
                      <th className="py-3.5 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={isAllLogCurrentPageSelected}
                          onChange={toggleSelectAllCurrentLogPage}
                          className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer accent-orange-600"
                        />
                      </th>
                      <th className="py-3.5 px-2 w-12 text-center">STT</th>
                      <th className="py-3.5 px-4">Thời Gian</th>
                      <th className="py-3.5 px-4">Sản Phẩm</th>
                      <th className="py-3.5 px-4 text-center">Loại Biến Động</th>
                      <th className="py-3.5 px-4 text-center">Số Lượng Thay Đổi</th>
                      <th className="py-3.5 px-4 text-center">Tồn Trước → Sau</th>
                      <th className="py-3.5 px-4">Chứng Từ / Mã Đơn</th>
                      <th className="py-3.5 px-4">Người Thực Hiện & Ghi Chú</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredLogs.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-slate-400">
                          Chưa có lịch sử biến động kho nào.
                        </td>
                      </tr>
                    ) : (
                      paginatedLogs.map((log, idx) => {
                        const stt = (logPage - 1) * logPageSize + idx + 1;
                        const isPlus = log.changeQty > 0;
                        return (
                          <tr key={log.id} className={`hover:bg-slate-50/70 transition ${selectedLogIds.has(log.id) ? 'bg-orange-50/40' : ''}`}>
                            <td className="py-3.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={selectedLogIds.has(log.id)}
                                onChange={() => toggleSelectLog(log.id)}
                                className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer accent-orange-600"
                              />
                            </td>
                            <td className="py-3.5 px-2 text-center font-bold text-slate-400 font-mono text-xs">
                              {stt}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                              {new Date(log.createdAt).toLocaleDateString('vi-VN')} {new Date(log.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td className="py-3.5 px-4 font-medium text-slate-900 max-w-xs line-clamp-1">
                              {log.productName}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              {log.type === 'import' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                                  <TrendingUp className="w-3.5 h-3.5" /> Nhập kho
                                </span>
                              )}
                              {log.type === 'sale' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                                  <TrendingDown className="w-3.5 h-3.5" /> Bán hàng
                                </span>
                              )}
                              {log.type === 'adjustment' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                                  <ArrowUpDown className="w-3.5 h-3.5" /> Kiểm kê
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-center font-bold">
                              <span
                                className={`text-sm ${
                                  isPlus ? 'text-emerald-600' : 'text-red-600'
                                }`}
                              >
                                {isPlus ? `+${log.changeQty}` : log.changeQty} {log.unit || 'món'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-center text-xs font-mono">
                              <span className="text-slate-400">{log.beforeStock}</span>
                              <span className="text-slate-300 mx-1.5">→</span>
                              <span className="font-bold text-slate-900">{log.afterStock}</span>
                            </td>
                            <td className="py-3.5 px-4 text-xs font-mono font-semibold text-slate-700">
                              {log.referenceCode}
                            </td>
                            <td className="py-3.5 px-4 text-xs">
                              <div className="font-medium text-slate-800">{log.createdByName}</div>
                              {log.note && <div className="text-slate-500 mt-0.5">{log.note}</div>}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={logPage}
                totalItems={filteredLogs.length}
                pageSize={logPageSize}
                onPageChange={setLogPage}
                onPageSizeChange={setLogPageSize}
              />
            </div>
          </div>
        )}
        {/* ========================================================================= */}
        {activeTab === 'alerts' && (
          <div className="p-5 space-y-4">
            <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-amber-900">Danh sách các mặt hàng có nguy cơ đứt gãy tồn kho</h3>
                <p className="text-xs text-amber-800 mt-0.5">
                  Dưới đây là các mặt hàng đã hết số lượng tồn (0) hoặc sắp hết (≤ 5 món). Bạn nên liên hệ nhà cung cấp để lập phiếu nhập hàng ngay.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {alertProducts.length === 0 ? (
                <div className="col-span-full py-12 text-center text-emerald-600 bg-emerald-50 rounded-2xl border border-emerald-100">
                  <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-500" />
                  <p className="font-bold">Tuyệt vời! Tất cả sản phẩm đều đang có số lượng tồn kho dồi dào.</p>
                </div>
              ) : (
                alertProducts.map((p) => {
                  const isZero = p.stock === 0;
                  return (
                    <div
                      key={p.id}
                      className={`p-4 sm:p-5 rounded-2xl border transition shadow-sm bg-white ${
                        isZero ? 'border-red-200' : 'border-amber-200'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-14 h-14 relative rounded-xl overflow-hidden bg-slate-100 border flex-shrink-0">
                          {p.image ? (
                            <Image src={p.image} alt={p.name} fill className="object-cover" />
                          ) : (
                            <Boxes className="w-6 h-6 text-slate-400 m-auto" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <span
                            className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-full mb-1 ${
                              isZero ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {isZero ? 'HẾT HÀNG' : 'SẮP HẾT'}
                          </span>
                          <h4 className="font-semibold text-slate-900 text-sm line-clamp-1">{p.name}</h4>
                          <div className="text-xs text-slate-500 mt-0.5">
                            Giá bán: <span className="font-semibold text-slate-700">{p.price.toLocaleString('vi-VN')} đ</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-slate-500">Tồn kho hiện tại:</span>
                        <span className={`font-bold text-sm ${isZero ? 'text-red-600' : 'text-amber-600'}`}>
                          {p.stock} {p.unit}
                        </span>
                      </div>

                      <div className="mt-3">
                        <button
                          onClick={() => handleOpenReceiptModal(p)}
                          className="w-full py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Lập phiếu nhập thêm món này</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL: TẠO PHIẾU NHẬP HÀNG                                                */}
      {/* ========================================================================= */}
      {isReceiptModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between px-4 py-3.5 sm:p-6 sm:pb-4 border-b border-slate-100 shrink-0 gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 text-base sm:text-lg truncate">Tạo Phiếu Nhập Hàng Mới</h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 line-clamp-2">
                    Nhập hàng từ nhà cung cấp, hệ thống tự động cộng dồn tồn kho và cập nhật giá vốn.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsReceiptModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReceipt} className="flex flex-col flex-1 min-h-0">
              <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              {/* Supplier Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Nhà Cung Cấp / Nguồn Nhập <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Xưởng Tượng Sài Gòn, Đại lý Trà Tân Bình..."
                    value={receiptSupplier}
                    onChange={(e) => setReceiptSupplier(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Số Điện Thoại Nhà Cung Cấp
                  </label>
                  <input
                    type="text"
                    placeholder="VD: 0988.xxx.xxx"
                    value={receiptPhone}
                    onChange={(e) => setReceiptPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
              </div>

              {/* Add Product Selector */}
              <div className="bg-slate-50 p-3.5 sm:p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-700 uppercase">
                    Chọn sản phẩm thêm vào phiếu nhập
                  </span>
                  <span className="text-xs text-slate-500">{receiptItems.length} sản phẩm được chọn</span>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <SmartSelect
                    value={selectedProdForReceipt}
                    onChange={setSelectedProdForReceipt}
                    options={[
                      { value: '', label: '-- Chọn sản phẩm từ danh mục --' },
                      ...products.map((p) => ({
                        value: p.id,
                        label: `${p.name} (Tồn: ${p.stock} ${p.unit})`,
                        icon: p.categoryIcon,
                      })),
                    ]}
                    placeholder="Tìm và chọn sản phẩm..."
                    searchPlaceholder="Gõ tên hoặc mã sản phẩm..."
                    className="flex-1 w-full min-w-0"
                    dropdownClassName="w-full min-w-[280px]"
                  />
                  <button
                    type="button"
                    onClick={handleAddProductToReceipt}
                    className="px-4 py-2.5 sm:py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-xl transition shrink-0 active:scale-95"
                  >
                    Thêm Vào Phiếu
                  </button>
                </div>

                {/* Items List in Receipt */}
                {receiptItems.length > 0 && (
                  <div className="mt-3 border border-slate-200 rounded-xl bg-white overflow-x-auto max-h-60 overflow-y-auto">
                    <table className="w-full text-left text-xs min-w-[500px]">
                      <thead className="bg-slate-50 text-slate-600 font-semibold uppercase border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3">Sản Phẩm</th>
                          <th className="py-2.5 px-3 text-center w-28">Số Lượng</th>
                          <th className="py-2.5 px-3 text-right w-36">Giá Nhập (đ)</th>
                          <th className="py-2.5 px-3 text-right w-32">Thành Tiền</th>
                          <th className="py-2.5 px-2 text-center w-12">Xóa</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {receiptItems.map((item, idx) => (
                          <tr key={item.productId} className="hover:bg-slate-50/50">
                            <td className="py-2.5 px-3 font-medium text-slate-900">
                              {item.productName}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <input
                                type="number"
                                min={1}
                                value={item.quantity}
                                onChange={(e) => handleUpdateReceiptItem(idx, 'quantity', parseInt(e.target.value, 10) || 1)}
                                className="w-20 px-2 py-1 text-center font-bold text-slate-900 border border-slate-200 rounded-lg text-xs"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <input
                                type="number"
                                min={0}
                                step={1000}
                                value={item.importPrice}
                                onChange={(e) => handleUpdateReceiptItem(idx, 'importPrice', parseInt(e.target.value, 10) || 0)}
                                className="w-28 px-2 py-1 text-right font-medium text-slate-900 border border-slate-200 rounded-lg text-xs"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-emerald-600">
                              {item.total.toLocaleString('vi-VN')} đ
                            </td>
                            <td className="py-2.5 px-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveReceiptItem(idx)}
                                className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Note */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Ghi Chú Nhập Hàng</label>
                <input
                  type="text"
                  placeholder="Ghi chú về đợt nhập hàng, số hóa đơn chứng từ..."
                  value={receiptNote}
                  onChange={(e) => setReceiptNote(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none"
                />
              </div>
              </div>

              {/* Receipt Summary Footer */}
              <div className="bg-orange-50 border-t border-orange-200 p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                <div>
                  <div className="text-xs text-orange-800">
                    Tổng số lượng nhập: <span className="font-bold">{receiptTotalQty} món</span>
                  </div>
                  <div className="text-base sm:text-lg font-black text-orange-950 mt-0.5">
                    Tổng tiền: {receiptTotalAmount.toLocaleString('vi-VN')} đ
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsReceiptModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={receiptSubmitting || receiptItems.length === 0}
                    className="px-5 py-2 text-sm font-bold text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-50 rounded-xl shadow-md transition"
                  >
                    {receiptSubmitting ? 'Đang lưu...' : 'Xác Nhận Nhập Kho'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ĐIỀU CHỈNH TỒN KHO / KIỂM KÊ                                        */}
      {/* ========================================================================= */}
      {isAdjustModalOpen && adjustTargetProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-base">Kiểm Kê / Điều Chỉnh Tồn Kho</h3>
              </div>
              <button
                onClick={() => setIsAdjustModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAdjust} className="mt-4 space-y-4">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex items-center gap-3">
                <div className="w-12 h-12 relative rounded-lg overflow-hidden bg-white border flex-shrink-0">
                  {adjustTargetProduct.image && (
                    <Image src={adjustTargetProduct.image} alt={adjustTargetProduct.name} fill className="object-cover" />
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm line-clamp-1">{adjustTargetProduct.name}</h4>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Tồn trên hệ thống: <span className="font-bold text-slate-800">{adjustTargetProduct.stock} {adjustTargetProduct.unit}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Số Lượng Kiểm Kê Thực Tế <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={0}
                    required
                    value={adjustNewStock}
                    onChange={(e) => setAdjustNewStock(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3.5 py-2.5 text-base font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                  <span className="text-sm font-semibold text-slate-500">{adjustTargetProduct.unit}</span>
                </div>
                <div className="mt-1 text-xs">
                  Chênh lệch:{' '}
                  <span
                    className={`font-bold ${
                      adjustNewStock - adjustTargetProduct.stock > 0
                        ? 'text-emerald-600'
                        : adjustNewStock - adjustTargetProduct.stock < 0
                        ? 'text-red-600'
                        : 'text-slate-500'
                    }`}
                  >
                    {adjustNewStock - adjustTargetProduct.stock > 0 ? `+${adjustNewStock - adjustTargetProduct.stock}` : adjustNewStock - adjustTargetProduct.stock} {adjustTargetProduct.unit}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Lý Do Điều Chỉnh
                </label>
                <select
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none mb-2"
                >
                  <option value="Kiểm kê định kỳ">Kiểm kê định kỳ</option>
                  <option value="Hàng bị rơi vỡ / hỏng hóc trong kho">Hàng bị rơi vỡ / hỏng hóc trong kho</option>
                  <option value="Thất thoát không rõ nguyên nhân">Thất thoát không rõ nguyên nhân</option>
                  <option value="Được nhà cung cấp tặng bù thêm">Được nhà cung cấp tặng bù thêm</option>
                  <option value="Khác (ghi rõ)">Khác (ghi rõ)</option>
                </select>
                {adjustReason === 'Khác (ghi rõ)' && (
                  <input
                    type="text"
                    placeholder="Nhập lý do chi tiết..."
                    onChange={(e) => setAdjustReason(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  />
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAdjustModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={adjustSubmitting}
                  className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition"
                >
                  {adjustSubmitting ? 'Đang lưu...' : 'Lưu Tồn Kho Mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: XEM CHI TIẾT PHIẾU NHẬP                                            */}
      {/* ========================================================================= */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between px-4 py-3.5 sm:p-6 sm:pb-4 border-b border-slate-100 shrink-0">
              <div>
                <span className="text-xs font-bold text-orange-600 font-mono uppercase">{selectedReceipt.code}</span>
                <h3 className="font-bold text-slate-900 text-base sm:text-lg">Chi Tiết Phiếu Nhập Hàng</h3>
              </div>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-3 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-400">Nhà cung cấp:</span>
                  <div className="font-bold text-slate-900 text-sm break-words">{selectedReceipt.supplier}</div>
                  {selectedReceipt.supplierPhone && (
                    <div className="text-slate-500">{selectedReceipt.supplierPhone}</div>
                  )}
                </div>
                <div>
                  <span className="text-slate-400">Thời gian tạo:</span>
                  <div className="font-bold text-slate-900">
                    {new Date(selectedReceipt.createdAt).toLocaleString('vi-VN')}
                  </div>
                  <div className="text-slate-500">Người lập: {selectedReceipt.createdByName}</div>
                </div>
              </div>

              {/* Items List */}
              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[440px]">
                  <thead className="bg-slate-50 text-slate-600 font-semibold uppercase border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Tên Món</th>
                      <th className="py-2.5 px-3 text-center">Số Lượng</th>
                      <th className="py-2.5 px-3 text-right">Đơn Giá Nhập</th>
                      <th className="py-2.5 px-3 text-right">Thành Tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedReceipt.items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 px-3 font-medium text-slate-900">{it.productName}</td>
                        <td className="py-2.5 px-3 text-center font-bold">{it.quantity} {it.unit}</td>
                        <td className="py-2.5 px-3 text-right font-medium">{it.importPrice.toLocaleString('vi-VN')} đ</td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-600">{it.total.toLocaleString('vi-VN')} đ</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 font-bold border-t border-slate-200">
                    <tr>
                      <td className="py-2.5 px-3 text-slate-900">TỔNG CỘNG</td>
                      <td className="py-2.5 px-3 text-center text-slate-900">{selectedReceipt.totalQuantity} món</td>
                      <td></td>
                      <td className="py-2.5 px-3 text-right text-emerald-700 text-sm">
                        {selectedReceipt.totalAmount.toLocaleString('vi-VN')} đ
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {selectedReceipt.note && (
                <div className="text-xs text-slate-500 italic bg-amber-50/50 p-2.5 rounded-lg border border-amber-100">
                  Ghi chú: {selectedReceipt.note}
                </div>
              )}
            </div>

            <div className="px-4 py-3 sm:px-6 sm:py-4 border-t border-slate-100 bg-slate-50 flex justify-end shrink-0">
              <button
                onClick={() => setSelectedReceipt(null)}
                className="px-5 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Bar - Stock Products */}
      {activeTab === 'stock' && selectedStockIds.size > 0 && (
        <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] sm:w-auto max-w-lg bg-slate-900/95 backdrop-blur-md text-white px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-2xl shadow-2xl border border-slate-700/80 flex items-center justify-between sm:justify-start gap-2.5 sm:gap-4 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse"></span>
            <span className="text-xs sm:text-sm font-semibold">
              Đã chọn <strong className="text-orange-400 font-bold">{selectedStockIds.size}</strong> sản phẩm
            </span>
          </div>

          <div className="h-4 w-px bg-slate-700"></div>

          {selectedStockIds.size < products.length && (
            <button
              onClick={selectAllFilteredStock}
              className="text-xs text-slate-300 hover:text-white underline hidden sm:inline-block cursor-pointer"
            >
              Chọn tất cả ({products.length})
            </button>
          )}

          <button
            onClick={clearStockSelection}
            className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            Bỏ chọn
          </button>

          <button
            onClick={() => setBulkStockDeleteModalOpen(true)}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa ({selectedStockIds.size})</span>
          </button>
        </div>
      )}

      {/* Floating Action Bar - Receipts */}
      {activeTab === 'receipts' && selectedReceiptIds.size > 0 && (
        <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] sm:w-auto max-w-lg bg-slate-900/95 backdrop-blur-md text-white px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-2xl shadow-2xl border border-slate-700/80 flex items-center justify-between sm:justify-start gap-2.5 sm:gap-4 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse"></span>
            <span className="text-xs sm:text-sm font-semibold">
              Đã chọn <strong className="text-orange-400 font-bold">{selectedReceiptIds.size}</strong> phiếu
            </span>
          </div>

          <div className="h-4 w-px bg-slate-700"></div>

          {selectedReceiptIds.size < filteredReceipts.length && (
            <button
              onClick={selectAllFilteredReceipts}
              className="text-xs text-slate-300 hover:text-white underline hidden sm:inline-block cursor-pointer"
            >
              Chọn tất cả ({filteredReceipts.length})
            </button>
          )}

          <button
            onClick={clearReceiptSelection}
            className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            Bỏ chọn
          </button>

          <button
            onClick={() => setBulkReceiptDeleteModalOpen(true)}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa ({selectedReceiptIds.size})</span>
          </button>
        </div>
      )}

      {/* Floating Action Bar - Logs */}
      {activeTab === 'logs' && selectedLogIds.size > 0 && (
        <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] sm:w-auto max-w-lg bg-slate-900/95 backdrop-blur-md text-white px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-2xl shadow-2xl border border-slate-700/80 flex items-center justify-between sm:justify-start gap-2.5 sm:gap-4 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse"></span>
            <span className="text-xs sm:text-sm font-semibold">
              Đã chọn <strong className="text-orange-400 font-bold">{selectedLogIds.size}</strong> lịch sử
            </span>
          </div>

          <div className="h-4 w-px bg-slate-700"></div>

          {selectedLogIds.size < filteredLogs.length && (
            <button
              onClick={selectAllFilteredLogs}
              className="text-xs text-slate-300 hover:text-white underline hidden sm:inline-block cursor-pointer"
            >
              Chọn tất cả ({filteredLogs.length})
            </button>
          )}

          <button
            onClick={clearLogSelection}
            className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            Bỏ chọn
          </button>

          <button
            onClick={() => setBulkLogDeleteModalOpen(true)}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa ({selectedLogIds.size})</span>
          </button>
        </div>
      )}

      {/* Bulk Delete Modal - Stock */}
      {bulkStockDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-black text-slate-900 text-center mb-2">
              Xóa {selectedStockIds.size} sản phẩm đã chọn?
            </h3>
            <p className="text-xs text-slate-500 text-center mb-6 leading-relaxed">
              Hành động này sẽ xóa hoàn toàn các sản phẩm này khỏi hệ thống bao gồm thông tin tồn kho và danh mục. Bạn có chắc chắn muốn xóa không?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setBulkStockDeleteModalOpen(false)}
                disabled={bulkStockDeleting}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleBulkDeleteStock}
                disabled={bulkStockDeleting}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/20 transition flex items-center justify-center gap-2"
              >
                {bulkStockDeleting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <span>Xác nhận xóa</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Single Delete Modal - Stock */}
      {singleStockItemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-black text-slate-900 text-center mb-2">
              Xóa sản phẩm "{singleStockItemToDelete.name}"?
            </h3>
            <p className="text-xs text-slate-500 text-center mb-6 leading-relaxed">
              Bạn có chắc chắn muốn xóa sản phẩm này khỏi kho hàng? Dữ liệu đã xóa sẽ không thể phục hồi.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setSingleStockItemToDelete(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => handleSingleDeleteStock(singleStockItemToDelete)}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/20 transition"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Modal - Receipts */}
      {bulkReceiptDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-black text-slate-900 text-center mb-2">
              Xóa {selectedReceiptIds.size} phiếu nhập hàng?
            </h3>
            <p className="text-xs text-slate-500 text-center mb-6 leading-relaxed">
              Hành động này sẽ xóa thông tin các phiếu nhập hàng đã chọn. Bạn có chắc chắn muốn xóa?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setBulkReceiptDeleteModalOpen(false)}
                disabled={bulkReceiptDeleting}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleBulkDeleteReceipts}
                disabled={bulkReceiptDeleting}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/20 transition flex items-center justify-center gap-2"
              >
                {bulkReceiptDeleting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <span>Xác nhận xóa</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Single Delete Modal - Receipt */}
      {singleReceiptToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-black text-slate-900 text-center mb-2">
              Xóa phiếu nhập "{singleReceiptToDelete.code}"?
            </h3>
            <p className="text-xs text-slate-500 text-center mb-6 leading-relaxed">
              Bạn có chắc chắn muốn xóa phiếu nhập hàng của nhà cung cấp "{singleReceiptToDelete.supplier}" không?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setSingleReceiptToDelete(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => handleSingleDeleteReceipt(singleReceiptToDelete)}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/20 transition"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Modal - Logs */}
      {bulkLogDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-black text-slate-900 text-center mb-2">
              Xóa {selectedLogIds.size} dòng lịch sử biến động kho?
            </h3>
            <p className="text-xs text-slate-500 text-center mb-6 leading-relaxed">
              Bạn có chắc chắn muốn xóa các dòng lịch sử này không?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setBulkLogDeleteModalOpen(false)}
                disabled={bulkLogDeleting}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleBulkDeleteLogs}
                disabled={bulkLogDeleting}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/20 transition flex items-center justify-center gap-2"
              >
                {bulkLogDeleting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <span>Xác nhận xóa</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
