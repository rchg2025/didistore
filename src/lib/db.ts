import fs from 'fs';
import path from 'path';
import {
  Category,
  DashboardStats,
  Order,
  Product,
  StoreSetting,
  User,
  InventoryReceipt,
  InventoryLog,
  InventoryStats,
} from './types';
import {
  INITIAL_CATEGORIES,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  INITIAL_USERS,
  INITIAL_RECEIPTS,
  INITIAL_INVENTORY_LOGS,
} from './seed-data';
import {
  isPostgresConfigured,
  loadDataFromPostgres,
  saveAllToPostgres,
  testPostgresConnection,
  getMaskedPostgresUrl,
} from './postgres';

interface DatabaseSchema {
  users: User[];
  categories: Category[];
  products: Product[];
  orders: Order[];
  settings: StoreSetting;
  inventoryReceipts?: InventoryReceipt[];
  inventoryLogs?: InventoryLog[];
}

const DATA_DIR = process.env.VERCEL ? path.join('/tmp', 'didistore') : path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

// Accent normalization for Vietnamese smart search
export function removeAccents(str: string): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

// In-memory cache to optimize serverless function execution and eliminate redundant disk I/O
let memoryDbCache: DatabaseSchema | null = null;
let lastCacheTime = 0;
const CACHE_TTL_MS = 5000; // 5 seconds cache in warm serverless instances
let postgresSyncAttempted = false;

// Synchronizes database with PostgreSQL when configured
export async function ensurePostgresSynced(): Promise<void> {
  if (!isPostgresConfigured() || postgresSyncAttempted) return;
  postgresSyncAttempted = true;

  try {
    const pgData = await loadDataFromPostgres();
    if (pgData && pgData.products && pgData.categories) {
      // PostgreSQL has active data: hydrate in-memory cache
      memoryDbCache = {
        users: pgData.users || INITIAL_USERS,
        categories: pgData.categories || INITIAL_CATEGORIES,
        products: pgData.products || INITIAL_PRODUCTS,
        orders: pgData.orders || INITIAL_ORDERS,
        settings: pgData.settings || INITIAL_SETTINGS,
        inventoryReceipts: pgData.inventoryReceipts || INITIAL_RECEIPTS,
        inventoryLogs: pgData.inventoryLogs || INITIAL_INVENTORY_LOGS,
      };
      lastCacheTime = Date.now();
      try {
        fs.writeFileSync(DB_FILE, JSON.stringify(memoryDbCache, null, 2), 'utf-8');
      } catch {}
    } else {
      // PostgreSQL is empty: seed it immediately with current local data
      const current = initDb();
      await saveAllToPostgres(current);
    }
  } catch (err) {
    console.error('Failed to sync PostgreSQL, continuing with file store:', err);
  }
}

// Ensure database file exists and is populated
function initDb(): DatabaseSchema {
  const now = Date.now();
  if (memoryDbCache && now - lastCacheTime < CACHE_TTL_MS) {
    return memoryDbCache;
  }

  // Trigger non-blocking Postgres sync if configured and not yet attempted
  if (isPostgresConfigured() && !postgresSyncAttempted) {
    ensurePostgresSynced().catch(() => {});
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(DB_FILE)) {
    let initialData: DatabaseSchema;
    const exampleFile = path.join(process.cwd(), 'data', 'store.example.json');
    const localStoreFile = path.join(process.cwd(), 'data', 'store.json');

    if (fs.existsSync(localStoreFile)) {
      try {
        initialData = JSON.parse(fs.readFileSync(localStoreFile, 'utf-8'));
      } catch {
        initialData = {
          users: INITIAL_USERS,
          categories: INITIAL_CATEGORIES,
          products: INITIAL_PRODUCTS,
          orders: INITIAL_ORDERS,
          settings: INITIAL_SETTINGS,
          inventoryReceipts: INITIAL_RECEIPTS,
          inventoryLogs: INITIAL_INVENTORY_LOGS,
        };
      }
    } else if (fs.existsSync(exampleFile)) {
      try {
        initialData = JSON.parse(fs.readFileSync(exampleFile, 'utf-8'));
      } catch {
        initialData = {
          users: INITIAL_USERS,
          categories: INITIAL_CATEGORIES,
          products: INITIAL_PRODUCTS,
          orders: INITIAL_ORDERS,
          settings: INITIAL_SETTINGS,
          inventoryReceipts: INITIAL_RECEIPTS,
          inventoryLogs: INITIAL_INVENTORY_LOGS,
        };
      }
    } else {
      initialData = {
        users: INITIAL_USERS,
        categories: INITIAL_CATEGORIES,
        products: INITIAL_PRODUCTS,
        orders: INITIAL_ORDERS,
        settings: INITIAL_SETTINGS,
        inventoryReceipts: INITIAL_RECEIPTS,
        inventoryLogs: INITIAL_INVENTORY_LOGS,
      };
    }

    if (!Array.isArray(initialData.inventoryReceipts)) {
      initialData.inventoryReceipts = INITIAL_RECEIPTS;
    }
    if (!Array.isArray(initialData.inventoryLogs)) {
      initialData.inventoryLogs = INITIAL_INVENTORY_LOGS;
    }

    // Apply any environment variable overrides (e.g. on Vercel)
    if (process.env.GOOGLE_DRIVE_PRIVATE_KEY && initialData.settings?.googleDrive) {
      initialData.settings.googleDrive.privateKey = process.env.GOOGLE_DRIVE_PRIVATE_KEY;
    }
    if (process.env.GOOGLE_DRIVE_FOLDER_ID && initialData.settings?.googleDrive) {
      initialData.settings.googleDrive.folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
    }
    if (process.env.GOOGLE_DRIVE_CLIENT_EMAIL && initialData.settings?.googleDrive) {
      initialData.settings.googleDrive.clientEmail = process.env.GOOGLE_DRIVE_CLIENT_EMAIL;
    }
    if (process.env.SMTP_APP_PASSWORD && initialData.settings?.smtp) {
      initialData.settings.smtp.appPassword = process.env.SMTP_APP_PASSWORD;
    }

    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
    memoryDbCache = initialData;
    lastCacheTime = Date.now();
    return initialData;
  }

  try {
    const content = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(content) as DatabaseSchema;
    let needsSave = false;

    if (!Array.isArray(parsed.inventoryReceipts)) {
      parsed.inventoryReceipts = INITIAL_RECEIPTS;
      needsSave = true;
    }
    if (!Array.isArray(parsed.inventoryLogs)) {
      parsed.inventoryLogs = INITIAL_INVENTORY_LOGS;
      needsSave = true;
    }

    if (needsSave) {
      saveDb(parsed);
    }

    memoryDbCache = parsed;
    lastCacheTime = Date.now();
    return parsed;
  } catch (error) {
    console.error('Error reading db, reinitializing:', error);
    const initialData: DatabaseSchema = {
      users: INITIAL_USERS,
      categories: INITIAL_CATEGORIES,
      products: INITIAL_PRODUCTS,
      orders: INITIAL_ORDERS,
      settings: INITIAL_SETTINGS,
      inventoryReceipts: INITIAL_RECEIPTS,
      inventoryLogs: INITIAL_INVENTORY_LOGS,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
    memoryDbCache = initialData;
    lastCacheTime = Date.now();
    return initialData;
  }
}

function saveDb(data: DatabaseSchema): void {
  memoryDbCache = data;
  lastCacheTime = Date.now();
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');

  // Asynchronously persist to PostgreSQL in the background if configured
  if (isPostgresConfigured()) {
    saveAllToPostgres(data).catch((err) => {
      console.error('PostgreSQL background persist error:', err);
    });
  }
}

export const db = {
  // --- USERS ---
  getUsers: (): User[] => {
    const d = initDb();
    return d.users.map(({ password, ...rest }) => rest as User);
  },

  getUserByEmailOrUsername: (identifier: string): User | undefined => {
    const d = initDb();
    return d.users.find(
      (u) =>
        u.email.toLowerCase() === identifier.toLowerCase() ||
        u.username.toLowerCase() === identifier.toLowerCase()
    );
  },

  getUserById: (id: string): User | undefined => {
    const d = initDb();
    const user = d.users.find((u) => u.id === id);
    if (!user) return undefined;
    const { password, ...rest } = user;
    return rest as User;
  },

  createUser: (userData: Omit<User, 'id' | 'createdAt'>): User => {
    const d = initDb();
    const newUser: User = {
      ...userData,
      id: `u-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    d.users.push(newUser);
    saveDb(d);
    const { password, ...rest } = newUser;
    return rest as User;
  },

  updateUser: (id: string, updates: Partial<User>): User | null => {
    const d = initDb();
    const index = d.users.findIndex((u) => u.id === id);
    if (index === -1) return null;

    d.users[index] = {
      ...d.users[index],
      ...updates,
    };
    saveDb(d);
    const { password, ...rest } = d.users[index];
    return rest as User;
  },

  deleteUser: (id: string): boolean => {
    const d = initDb();
    const beforeCount = d.users.length;
    d.users = d.users.filter((u) => u.id !== id);
    if (d.users.length < beforeCount) {
      saveDb(d);
      return true;
    }
    return false;
  },

  // --- CATEGORIES ---
  getCategories: (): Category[] => {
    const d = initDb();
    return d.categories.sort((a, b) => a.displayOrder - b.displayOrder);
  },

  getCategoryBySlug: (slug: string): Category | undefined => {
    const d = initDb();
    return d.categories.find((c) => c.slug === slug);
  },

  createCategory: (cat: Omit<Category, 'id'>): Category => {
    const d = initDb();
    const newCat: Category = {
      ...cat,
      id: `cat-${Date.now()}`,
    };
    d.categories.push(newCat);
    saveDb(d);
    return newCat;
  },

  updateCategory: (id: string, updates: Partial<Category>): Category | null => {
    const d = initDb();
    const idx = d.categories.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    d.categories[idx] = { ...d.categories[idx], ...updates };
    saveDb(d);
    return d.categories[idx];
  },

  deleteCategory: (id: string): boolean => {
    const d = initDb();
    d.categories = d.categories.filter((c) => c.id !== id);
    saveDb(d);
    return true;
  },

  // --- PRODUCTS ---
  getProducts: (filter?: {
    categoryId?: string;
    isFeatured?: boolean;
    search?: string;
    onlyAvailable?: boolean;
  }): Product[] => {
    const d = initDb();
    let prods = [...d.products];

    if (filter?.categoryId) {
      // Find category by slug or id
      const cat = d.categories.find(
        (c) => c.id === filter.categoryId || c.slug === filter.categoryId
      );
      if (cat) {
        prods = prods.filter((p) => p.categoryId === cat.id);
      }
    }

    if (filter?.isFeatured !== undefined) {
      prods = prods.filter((p) => p.isFeatured === filter.isFeatured);
    }

    if (filter?.onlyAvailable) {
      prods = prods.filter((p) => p.isAvailable && p.stock > 0);
    }

    if (filter?.search) {
      const q = filter.search.toLowerCase().trim();
      prods = prods.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    return prods.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  getProductById: (id: string): Product | undefined => {
    const d = initDb();
    return d.products.find((p) => p.id === id || p.slug === id);
  },

  createProduct: (data: Omit<Product, 'id' | 'createdAt'>): Product => {
    const d = initDb();
    const newProd: Product = {
      ...data,
      id: `prod-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    d.products.push(newProd);
    saveDb(d);
    return newProd;
  },

  updateProduct: (id: string, updates: Partial<Product>): Product | null => {
    const d = initDb();
    const idx = d.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    d.products[idx] = { ...d.products[idx], ...updates };
    saveDb(d);
    return d.products[idx];
  },

  deleteProduct: (id: string): boolean => {
    const d = initDb();
    const before = d.products.length;
    d.products = d.products.filter((p) => p.id !== id);
    if (d.products.length < before) {
      saveDb(d);
      return true;
    }
    return false;
  },

  // --- ORDERS ---
  getOrders: (filter?: { status?: string; phone?: string; code?: string }): Order[] => {
    const d = initDb();
    let orders = [...d.orders];

    if (filter?.status) {
      orders = orders.filter((o) => o.orderStatus === filter.status);
    }

    if (filter?.phone) {
      const cleanPhone = filter.phone.replace(/\D/g, '');
      orders = orders.filter((o) => o.customerPhone.replace(/\D/g, '').includes(cleanPhone));
    }

    if (filter?.code) {
      const q = filter.code.toLowerCase().trim();
      orders = orders.filter((o) => o.code.toLowerCase().includes(q));
    }

    return orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  getOrderByIdOrCode: (key: string): Order | undefined => {
    const d = initDb();
    const k = key.trim().toLowerCase();
    return d.orders.find((o) => o.id.toLowerCase() === k || o.code.toLowerCase() === k);
  },

  createOrder: (
    data: Omit<Order, 'id' | 'code' | 'createdAt' | 'updatedAt'> & { code?: string }
  ): Order => {
    const d = initDb();
    const now = new Date().toISOString();
    const orderNumber = 1000 + d.orders.length + 1;
    const code = data.code || `DIDI-${orderNumber}`;

    const newOrder: Order = {
      ...data,
      id: `ord-${Date.now()}`,
      code,
      createdAt: now,
      updatedAt: now,
    };

    // Deduct stock for ordered products & record inventory logs
    if (!Array.isArray(d.inventoryLogs)) d.inventoryLogs = [];

    for (const item of newOrder.items) {
      const prod = d.products.find((p) => p.id === item.productId);
      if (prod) {
        const beforeStock = prod.stock;
        prod.stock = Math.max(0, prod.stock - item.quantity);

        d.inventoryLogs.unshift({
          id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          productId: prod.id,
          productName: prod.name,
          productImage: prod.image,
          unit: prod.unit,
          type: 'sale',
          changeQty: -item.quantity,
          beforeStock,
          afterStock: prod.stock,
          referenceCode: newOrder.code,
          note: `Bán hàng theo đơn ${newOrder.code} (${newOrder.channel === 'pos' ? 'Tại quầy POS' : 'Khách tự đặt trực tiếp'})`,
          createdByName: newOrder.createdBy?.name || 'Khách hàng tự đặt',
          createdAt: now,
        });
      }
    }

    d.orders.unshift(newOrder);
    saveDb(d);
    return newOrder;
  },

  updateOrder: (id: string, updates: Partial<Order>): Order | null => {
    const d = initDb();
    const idx = d.orders.findIndex((o) => o.id === id || o.code === id);
    if (idx === -1) return null;

    d.orders[idx] = {
      ...d.orders[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    saveDb(d);
    return d.orders[idx];
  },

  // --- SETTINGS ---
  getSettings: (): StoreSetting => {
    const d = initDb();
    return d.settings || INITIAL_SETTINGS;
  },

  updateSettings: (settings: Partial<StoreSetting>): StoreSetting => {
    const d = initDb();
    d.settings = { ...d.settings, ...settings };
    saveDb(d);
    return d.settings;
  },

  // --- DASHBOARD / STATS ---
  getStats: (): DashboardStats => {
    const d = initDb();
    const todayStr = new Date().toISOString().slice(0, 10);
    const thisMonthStr = new Date().toISOString().slice(0, 7);

    // Calculate revenue
    let todayRevenue = 0;
    let todayOrdersCount = 0;
    let monthRevenue = 0;

    d.orders.forEach((o) => {
      const orderDate = o.createdAt.slice(0, 10);
      const orderMonth = o.createdAt.slice(0, 7);

      // We consider completed, shipping, confirmed orders as counted revenue
      if (o.orderStatus !== 'cancelled') {
        if (orderDate === todayStr) {
          todayRevenue += o.finalAmount;
          todayOrdersCount += 1;
        }
        if (orderMonth === thisMonthStr) {
          monthRevenue += o.finalAmount;
        }
      }
    });

    const lowStockCount = d.products.filter((p) => p.stock <= 10).length;
    const pendingOrdersCount = d.orders.filter((o) => o.orderStatus === 'pending').length;

    // Top selling calculation
    const salesMap = new Map<string, { count: number; rev: number }>();
    d.orders.forEach((o) => {
      if (o.orderStatus !== 'cancelled') {
        o.items.forEach((item) => {
          const current = salesMap.get(item.productId) || { count: 0, rev: 0 };
          salesMap.set(item.productId, {
            count: current.count + item.quantity,
            rev: current.rev + item.subtotal,
          });
        });
      }
    });

    const topSellingProducts = Array.from(salesMap.entries())
      .map(([prodId, data]) => {
        const product = d.products.find((p) => p.id === prodId);
        return product
          ? { product, soldCount: data.count, revenue: data.rev }
          : null;
      })
      .filter(Boolean)
      .sort((a, b) => b!.soldCount - a!.soldCount)
      .slice(0, 5) as { product: Product; soldCount: number; revenue: number }[];

    // 7-day revenue trend
    const revenueByDays: { date: string; revenue: number; orders: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date();
      day.setDate(day.getDate() - i);
      const dayKey = day.toISOString().slice(0, 10);
      const dayOrders = d.orders.filter(
        (o) => o.createdAt.slice(0, 10) === dayKey && o.orderStatus !== 'cancelled'
      );
      const rev = dayOrders.reduce((acc, cur) => acc + cur.finalAmount, 0);
      revenueByDays.push({
        date: dayKey.slice(5), // MM-DD
        revenue: rev,
        orders: dayOrders.length,
      });
    }

    return {
      todayRevenue,
      todayOrdersCount,
      monthRevenue,
      totalProducts: d.products.length,
      lowStockCount,
      pendingOrdersCount,
      recentOrders: d.orders.slice(0, 6),
      topSellingProducts,
      revenueByDays,
    };
  },

  // --- INVENTORY MANAGEMENT ---
  getInventoryStats: (): InventoryStats => {
    const d = initDb();
    const products = d.products || [];
    const receipts = d.inventoryReceipts || [];

    const totalSkus = products.length;
    const totalStockUnits = products.reduce((acc, p) => acc + (p.stock || 0), 0);
    const totalInventoryCost = products.reduce((acc, p) => acc + (p.costPrice || 0) * (p.stock || 0), 0);
    const totalInventoryRetail = products.reduce((acc, p) => acc + (p.price || 0) * (p.stock || 0), 0);

    const outOfStockCount = products.filter((p) => (p.stock || 0) === 0).length;
    const lowStockCount = products.filter((p) => (p.stock || 0) > 0 && (p.stock || 0) <= 5).length;
    const wellStockedCount = products.filter((p) => (p.stock || 0) > 5).length;

    const totalReceiptsCount = receipts.length;
    const totalReceiptsAmount = receipts.reduce((acc, r) => acc + (r.totalAmount || 0), 0);

    return {
      totalSkus,
      totalStockUnits,
      totalInventoryCost,
      totalInventoryRetail,
      outOfStockCount,
      lowStockCount,
      wellStockedCount,
      totalReceiptsCount,
      totalReceiptsAmount,
    };
  },

  getInventoryProducts: (params?: {
    search?: string;
    categoryId?: string;
    stockStatus?: 'all' | 'out_of_stock' | 'low_stock' | 'well_stocked';
  }) => {
    const d = initDb();
    let prods = [...(d.products || [])];

    if (params?.categoryId && params.categoryId !== 'all') {
      prods = prods.filter((p) => p.categoryId === params.categoryId);
    }

    if (params?.stockStatus && params.stockStatus !== 'all') {
      if (params.stockStatus === 'out_of_stock') {
        prods = prods.filter((p) => (p.stock || 0) === 0);
      } else if (params.stockStatus === 'low_stock') {
        prods = prods.filter((p) => (p.stock || 0) > 0 && (p.stock || 0) <= 5);
      } else if (params.stockStatus === 'well_stocked') {
        prods = prods.filter((p) => (p.stock || 0) > 5);
      }
    }

    if (params?.search) {
      const q = removeAccents(params.search);
      prods = prods.filter((p) => {
        const nameMatch = removeAccents(p.name).includes(q);
        const descMatch = removeAccents(p.description || '').includes(q);
        const idMatch = p.id.toLowerCase().includes(q);
        const cat = d.categories.find((c) => c.id === p.categoryId);
        const catMatch = cat ? removeAccents(cat.name).includes(q) : false;
        return nameMatch || descMatch || idMatch || catMatch;
      });
    }

    return prods.map((p) => {
      let status: 'out_of_stock' | 'low_stock' | 'in_stock' = 'in_stock';
      if ((p.stock || 0) === 0) status = 'out_of_stock';
      else if ((p.stock || 0) <= 5) status = 'low_stock';

      const cat = d.categories.find((c) => c.id === p.categoryId);

      return {
        ...p,
        categoryName: cat?.name || 'Khác',
        categoryIcon: cat?.icon || '📦',
        stockStatus: status,
        totalCostValue: (p.costPrice || 0) * (p.stock || 0),
        totalRetailValue: (p.price || 0) * (p.stock || 0),
      };
    });
  },

  getInventoryReceipts: (params?: { search?: string; supplier?: string }): InventoryReceipt[] => {
    const d = initDb();
    let receipts = [...(d.inventoryReceipts || [])];

    if (params?.supplier && params.supplier !== 'all') {
      const s = removeAccents(params.supplier);
      receipts = receipts.filter((r) => removeAccents(r.supplier).includes(s));
    }

    if (params?.search) {
      const q = removeAccents(params.search);
      receipts = receipts.filter((r) => {
        const codeMatch = removeAccents(r.code).includes(q);
        const supplierMatch = removeAccents(r.supplier).includes(q);
        const noteMatch = removeAccents(r.note || '').includes(q);
        const itemMatch = r.items.some((i) => removeAccents(i.productName).includes(q));
        return codeMatch || supplierMatch || noteMatch || itemMatch;
      });
    }

    return receipts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  getInventoryReceiptById: (id: string): InventoryReceipt | undefined => {
    const d = initDb();
    const clean = id.trim().toLowerCase();
    return (d.inventoryReceipts || []).find(
      (r) => r.id.toLowerCase() === clean || r.code.toLowerCase() === clean
    );
  },

  createInventoryReceipt: (
    data: Omit<InventoryReceipt, 'id' | 'code' | 'createdAt'> & { code?: string }
  ): InventoryReceipt => {
    const d = initDb();
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const countToday = (d.inventoryReceipts || []).length + 1;
    const defaultCode = `PNK-${year}${month}${day}-${String(countToday).padStart(3, '0')}`;
    const code = data.code || defaultCode;
    const nowIso = now.toISOString();

    if (!Array.isArray(d.inventoryReceipts)) d.inventoryReceipts = [];
    if (!Array.isArray(d.inventoryLogs)) d.inventoryLogs = [];

    const newReceipt: InventoryReceipt = {
      ...data,
      id: `rcp-${Date.now()}`,
      code,
      createdAt: nowIso,
    };

    // Update stock and cost price for each product, and record log
    for (const item of newReceipt.items) {
      const prod = d.products.find((p) => p.id === item.productId);
      if (prod) {
        const beforeStock = prod.stock || 0;
        prod.stock = beforeStock + item.quantity;
        if (item.importPrice > 0) {
          prod.costPrice = item.importPrice;
        }

        d.inventoryLogs.unshift({
          id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          productId: prod.id,
          productName: prod.name,
          productImage: prod.image,
          unit: prod.unit,
          type: 'import',
          changeQty: item.quantity,
          beforeStock,
          afterStock: prod.stock,
          referenceCode: code,
          note: `Nhập kho từ ${newReceipt.supplier}${newReceipt.note ? ' - ' + newReceipt.note : ''}`,
          createdByName: newReceipt.createdByName,
          createdAt: nowIso,
        });
      }
    }

    d.inventoryReceipts.unshift(newReceipt);
    saveDb(d);
    return newReceipt;
  },

  adjustStock: (
    productId: string,
    newStock: number,
    reason: string,
    createdByName: string
  ): { success: boolean; product?: Product; log?: InventoryLog } => {
    const d = initDb();
    const prod = d.products.find((p) => p.id === productId);
    if (!prod) return { success: false };

    const beforeStock = prod.stock || 0;
    const targetStock = Math.max(0, newStock);
    const changeQty = targetStock - beforeStock;
    const nowIso = new Date().toISOString();

    prod.stock = targetStock;

    if (!Array.isArray(d.inventoryLogs)) d.inventoryLogs = [];
    const dateStr = nowIso.slice(0, 10).replace(/-/g, '');
    const logId = `log-${Date.now()}`;
    const refCode = `KK-${dateStr}-${Math.random().toString(36).substring(2, 5).toUpperCase()}`;

    const newLog: InventoryLog = {
      id: logId,
      productId: prod.id,
      productName: prod.name,
      productImage: prod.image,
      unit: prod.unit,
      type: 'adjustment',
      changeQty,
      beforeStock,
      afterStock: targetStock,
      referenceCode: refCode,
      note: reason || 'Kiểm kê và điều chỉnh kho định kỳ',
      createdByName,
      createdAt: nowIso,
    };

    d.inventoryLogs.unshift(newLog);
    saveDb(d);

    return {
      success: true,
      product: prod,
      log: newLog,
    };
  },

  getInventoryLogs: (params?: {
    search?: string;
    type?: string;
    productId?: string;
    limit?: number;
  }): InventoryLog[] => {
    const d = initDb();
    let logs = [...(d.inventoryLogs || [])];

    if (params?.type && params.type !== 'all') {
      logs = logs.filter((l) => l.type === params.type);
    }

    if (params?.productId && params.productId !== 'all') {
      logs = logs.filter((l) => l.productId === params.productId);
    }

    if (params?.search) {
      const q = removeAccents(params.search);
      logs = logs.filter((l) => {
        const prodMatch = removeAccents(l.productName).includes(q);
        const refMatch = removeAccents(l.referenceCode).includes(q);
        const noteMatch = removeAccents(l.note || '').includes(q);
        const creatorMatch = removeAccents(l.createdByName).includes(q);
        return prodMatch || refMatch || noteMatch || creatorMatch;
      });
    }

    logs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (params?.limit && params.limit > 0) {
      logs = logs.slice(0, params.limit);
    }

    return logs;
  },

  // --- DATABASE DIAGNOSTICS & POSTGRESQL SYNC ---
  getDatabaseInfo: () => {
    return {
      provider: isPostgresConfigured() ? 'postgresql' : 'file',
      isPostgres: isPostgresConfigured(),
      maskedUrl: getMaskedPostgresUrl(),
      storagePath: DB_FILE,
    };
  },

  syncToPostgres: async () => {
    if (!isPostgresConfigured()) {
      return { success: false, message: 'Chưa cấu hình DATABASE_URL' };
    }
    const current = initDb();
    const ok = await saveAllToPostgres(current);
    return {
      success: ok,
      message: ok ? 'Đồng bộ toàn bộ dữ liệu lên PostgreSQL thành công!' : 'Đồng bộ thất bại',
    };
  },

  syncFromPostgres: async () => {
    if (!isPostgresConfigured()) {
      return { success: false, message: 'Chưa cấu hình DATABASE_URL' };
    }
    const pgData = await loadDataFromPostgres();
    if (!pgData) {
      return { success: false, message: 'Bảng didi_store trên PostgreSQL chưa có dữ liệu' };
    }
    memoryDbCache = {
      users: pgData.users || INITIAL_USERS,
      categories: pgData.categories || INITIAL_CATEGORIES,
      products: pgData.products || INITIAL_PRODUCTS,
      orders: pgData.orders || INITIAL_ORDERS,
      settings: pgData.settings || INITIAL_SETTINGS,
      inventoryReceipts: pgData.inventoryReceipts || INITIAL_RECEIPTS,
      inventoryLogs: pgData.inventoryLogs || INITIAL_INVENTORY_LOGS,
    };
    lastCacheTime = Date.now();
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(memoryDbCache, null, 2), 'utf-8');
    } catch {}
    return { success: true, message: 'Đã tải dữ liệu mới nhất từ PostgreSQL về máy chủ!' };
  },
};
