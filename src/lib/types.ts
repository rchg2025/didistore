export type UserRole = 'admin' | 'manager' | 'sales';

export interface User {
  id: string;
  username: string;
  fullName: string;
  email: string;
  password?: string; // stored for demo
  role: UserRole;
  phone: string;
  avatar?: string;
  active: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  icon: string;
  description: string;
  image: string;
  displayOrder: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  price: number;
  originalPrice?: number;
  costPrice: number; // Giá vốn (chỉ admin / manager xem được)
  stock: number;
  unit: string; // cái, bộ, ly, chai, hũ, gói
  image: string;
  description: string;
  isFeatured: boolean;
  isAvailable: boolean;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  productImage: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export type OrderStatus = 
  | 'pending'     // Chờ xác nhận
  | 'confirmed'   // Đã xác nhận
  | 'preparing'   // Đang chuẩn bị hàng
  | 'shipping'    // Đang giao
  | 'completed'   // Hoàn thành
  | 'cancelled';  // Đã hủy

export type PaymentMethod = 'cod' | 'banking';
export type PaymentStatus = 'unpaid' | 'paid';
export type OrderChannel = 'online' | 'pos';

export interface Order {
  id: string;
  code: string; // VD: DIDI-1001
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  notes?: string;
  items: OrderItem[];
  totalAmount: number;
  shippingFee: number;
  discountAmount: number;
  finalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  channel: OrderChannel;
  createdBy?: {
    id: string;
    name: string;
    role: UserRole;
  };
  createdAt: string;
  updatedAt: string;
}

// --- INVENTORY MANAGEMENT TYPES ---
export interface ReceiptItem {
  productId: string;
  productName: string;
  productImage?: string;
  unit: string;
  quantity: number;
  importPrice: number;
  total: number;
}

export interface InventoryReceipt {
  id: string;
  code: string; // VD: PNK-20261128-001
  supplier: string; // Tên nhà cung cấp / Nguồn nhập
  supplierPhone?: string;
  items: ReceiptItem[];
  totalQuantity: number;
  totalAmount: number;
  paymentStatus: 'paid' | 'partial' | 'unpaid';
  paidAmount?: number;
  note?: string;
  createdByName: string;
  createdByRole?: UserRole;
  createdAt: string;
}

export type InventoryLogType = 'import' | 'sale' | 'adjustment' | 'return';

export interface InventoryLog {
  id: string;
  productId: string;
  productName: string;
  productImage?: string;
  unit?: string;
  type: InventoryLogType;
  changeQty: number; // Dương (+): nhập/trả hàng, Âm (-): bán hàng/giảm do thất thoát
  beforeStock: number;
  afterStock: number;
  referenceCode: string; // Mã phiếu nhập (PNK-...) hoặc mã đơn (DIDI-...) hoặc mã kiểm kê (KK-...)
  note?: string;
  createdByName: string;
  createdAt: string;
}

export interface InventoryStats {
  totalSkus: number;
  totalStockUnits: number;
  totalInventoryCost: number; // Tổng giá trị vốn tồn kho (costPrice * stock)
  totalInventoryRetail: number; // Tổng giá trị bán lẻ dự kiến (price * stock)
  outOfStockCount: number; // Hết hàng (stock === 0)
  lowStockCount: number; // Sắp hết hàng (stock > 0 && stock <= 5)
  wellStockedCount: number; // Dồi dào (stock > 5)
  totalReceiptsCount: number;
  totalReceiptsAmount: number;
}

export interface GoogleDriveConfig {
  clientEmail: string;
  privateKey: string;
  folderId: string;
}

export interface SmtpConfig {
  host: string;
  port: number;
  senderName: string;
  user: string;
  appPassword: string;
}

export interface StoreSetting {
  storeName: string;
  slogan: string;
  hotline: string;
  email: string;
  address: string;
  openingHours?: string;
  logoUrl?: string;
  bankName: string;
  bankCode: string; // VD: MB, VCB, ICB
  bankAccount: string;
  bankOwner: string;
  qrContentTemplate: string;
  shippingFeeDefault: number;
  googleDrive?: GoogleDriveConfig;
  smtp?: SmtpConfig;
}

export interface DashboardStats {
  todayRevenue: number;
  todayOrdersCount: number;
  monthRevenue: number;
  totalProducts: number;
  lowStockCount: number;
  pendingOrdersCount: number;
  recentOrders: Order[];
  topSellingProducts: {
    product: Product;
    soldCount: number;
    revenue: number;
  }[];
  revenueByDays: {
    date: string;
    revenue: number;
    orders: number;
  }[];
}
