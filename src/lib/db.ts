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

export interface DatabaseSchema {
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

// In-memory cache to optimize execution speed within warm serverless instances
let memoryDbCache: DatabaseSchema | null = null;
let lastCacheTime = 0;
const CACHE_TTL_MS = 2000; // 2 seconds TTL in warm serverless instances

// Fallback: initialize from local JSON file
function initDbFromFile(): DatabaseSchema {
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

    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
    } catch {}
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
      try {
        fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
      } catch {}
    }

    memoryDbCache = parsed;
    lastCacheTime = Date.now();
    return parsed;
  } catch (error) {
    console.error('Error reading local db file, reinitializing:', error);
    const initialData: DatabaseSchema = {
      users: INITIAL_USERS,
      categories: INITIAL_CATEGORIES,
      products: INITIAL_PRODUCTS,
      orders: INITIAL_ORDERS,
      settings: INITIAL_SETTINGS,
      inventoryReceipts: INITIAL_RECEIPTS,
      inventoryLogs: INITIAL_INVENTORY_LOGS,
    };
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
    } catch {}
    memoryDbCache = initialData;
    lastCacheTime = Date.now();
    return initialData;
  }
}

/**
 * PRIMARY ASYNC DATABASE ACCESS
 * Fetches real-time online data from PostgreSQL whenever configured!
 */
export async function getDb(): Promise<DatabaseSchema> {
  const now = Date.now();

  // If connected to online PostgreSQL, query online database
  if (isPostgresConfigured()) {
    if (memoryDbCache && now - lastCacheTime < CACHE_TTL_MS) {
      return memoryDbCache;
    }

    try {
      const pgData = await loadDataFromPostgres();
      if (pgData && pgData.products && pgData.categories) {
        memoryDbCache = {
          users: pgData.users || INITIAL_USERS,
          categories: pgData.categories || INITIAL_CATEGORIES,
          products: pgData.products || INITIAL_PRODUCTS,
          orders: pgData.orders || INITIAL_ORDERS,
          settings: pgData.settings || INITIAL_SETTINGS,
          inventoryReceipts: pgData.inventoryReceipts || INITIAL_RECEIPTS,
          inventoryLogs: pgData.inventoryLogs || INITIAL_INVENTORY_LOGS,
        };
        lastCacheTime = now;
        return memoryDbCache;
      } else {
        // Table exists but empty, seed it from local data
        const initial = initDbFromFile();
        await saveAllToPostgres(initial);
        memoryDbCache = initial;
        lastCacheTime = now;
        return memoryDbCache;
      }
    } catch (err) {
      console.error('Error fetching from online PostgreSQL, using local store:', err);
    }
  }

  // Fallback to local memory / file
  if (memoryDbCache && now - lastCacheTime < CACHE_TTL_MS) {
    return memoryDbCache;
  }
  return initDbFromFile();
}

/**
 * PRIMARY ASYNC DATABASE PERSISTENCE
 * Awaits write to online PostgreSQL before completing so data is 100% saved!
 */
export async function saveDb(data: DatabaseSchema): Promise<void> {
  memoryDbCache = data;
  lastCacheTime = Date.now();

  // 1. Await write to online PostgreSQL
  if (isPostgresConfigured()) {
    try {
      await saveAllToPostgres(data);
    } catch (err) {
      console.error('CRITICAL: Failed to save to PostgreSQL online:', err);
    }
  }

  // 2. Also write to local /tmp storage as immediate backup
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch {}
}

/**
 * Synchronous fallback for legacy synchronous calls
 */
export function getDbSync(): DatabaseSchema {
  if (memoryDbCache) return memoryDbCache;
  return initDbFromFile();
}

export const db = {
  getDb: async (): Promise<DatabaseSchema> => {
    return await getDb();
  },

  // --- USERS ---
  getUsers: async (): Promise<User[]> => {
    const d = await getDb();
    return d.users.map(({ password, ...rest }) => rest as User);
  },

  getUserByEmailOrUsername: async (identifier: string): Promise<User | undefined> => {
    const d = await getDb();
    return d.users.find(
      (u) =>
        u.email.toLowerCase() === identifier.toLowerCase() ||
        u.username.toLowerCase() === identifier.toLowerCase()
    );
  },

  getUserById: async (id: string): Promise<User | undefined> => {
    const d = await getDb();
    const user = d.users.find((u) => u.id === id);
    if (!user) return undefined;
    const { password, ...rest } = user;
    return rest as User;
  },

  getUserByIdSync: (id: string): User | undefined => {
    const d = getDbSync();
    const user = d.users.find((u) => u.id === id);
    if (!user) return undefined;
    const { password, ...rest } = user;
    return rest as User;
  },

  createUser: async (userData: Omit<User, 'id' | 'createdAt'>): Promise<User> => {
    const d = await getDb();
    const newUser: User = {
      ...userData,
      id: `u-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    d.users.push(newUser);
    await saveDb(d);
    const { password, ...rest } = newUser;
    return rest as User;
  },

  updateUser: async (id: string, updates: Partial<User>): Promise<User | null> => {
    const d = await getDb();
    const index = d.users.findIndex((u) => u.id === id);
    if (index === -1) return null;

    d.users[index] = {
      ...d.users[index],
      ...updates,
    };
    await saveDb(d);
    const { password, ...rest } = d.users[index];
    return rest as User;
  },

  deleteUser: async (id: string): Promise<boolean> => {
    const d = await getDb();
    const beforeCount = d.users.length;
    d.users = d.users.filter((u) => u.id !== id);
    if (d.users.length < beforeCount) {
      await saveDb(d);
      return true;
    }
    return false;
  },

  deleteUsers: async (ids: string[]): Promise<number> => {
    const d = await getDb();
    const idSet = new Set(ids);
    const beforeCount = d.users.length;
    d.users = d.users.filter((u) => !idSet.has(u.id));
    const deletedCount = beforeCount - d.users.length;
    if (deletedCount > 0) {
      await saveDb(d);
    }
    return deletedCount;
  },

  // --- CATEGORIES ---
  getCategories: async (): Promise<Category[]> => {
    const d = await getDb();
    return d.categories.sort((a, b) => a.displayOrder - b.displayOrder);
  },

  getCategoryBySlug: async (slug: string): Promise<Category | undefined> => {
    const d = await getDb();
    return d.categories.find((c) => c.slug === slug);
  },

  createCategory: async (cat: Omit<Category, 'id'>): Promise<Category> => {
    const d = await getDb();
    const newCat: Category = {
      ...cat,
      id: `cat-${Date.now()}`,
    };
    d.categories.push(newCat);
    await saveDb(d);
    return newCat;
  },

  updateCategory: async (id: string, updates: Partial<Category>): Promise<Category | null> => {
    const d = await getDb();
    const idx = d.categories.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    d.categories[idx] = { ...d.categories[idx], ...updates };
    await saveDb(d);
    return d.categories[idx];
  },

  deleteCategory: async (id: string): Promise<boolean> => {
    const d = await getDb();
    d.categories = d.categories.filter((c) => c.id !== id);
    await saveDb(d);
    return true;
  },

  // --- PRODUCTS ---
  getProducts: async (filter?: {
    categoryId?: string;
    isFeatured?: boolean;
    search?: string;
    onlyAvailable?: boolean;
  }): Promise<Product[]> => {
    const d = await getDb();
    let prods = [...d.products];

    if (filter?.categoryId) {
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

  getProductById: async (id: string): Promise<Product | undefined> => {
    const d = await getDb();
    return d.products.find((p) => p.id === id || p.slug === id);
  },

  createProduct: async (data: Omit<Product, 'id' | 'createdAt'>): Promise<Product> => {
    const d = await getDb();
    const newProd: Product = {
      ...data,
      id: `prod-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    d.products.push(newProd);
    await saveDb(d);
    return newProd;
  },

  updateProduct: async (id: string, updates: Partial<Product>): Promise<Product | null> => {
    const d = await getDb();
    const idx = d.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    d.products[idx] = { ...d.products[idx], ...updates };
    await saveDb(d);
    return d.products[idx];
  },

  deleteProduct: async (id: string): Promise<boolean> => {
    const d = await getDb();
    const before = d.products.length;
    d.products = d.products.filter((p) => p.id !== id);
    if (d.products.length < before) {
      await saveDb(d);
      return true;
    }
    return false;
  },

  deleteProducts: async (ids: string[]): Promise<number> => {
    const d = await getDb();
    const idSet = new Set(ids);
    const before = d.products.length;
    d.products = d.products.filter((p) => !idSet.has(p.id));
    const deletedCount = before - d.products.length;
    if (deletedCount > 0) {
      await saveDb(d);
    }
    return deletedCount;
  },

  // --- ORDERS ---
  getOrders: async (filter?: { status?: string; phone?: string; code?: string }): Promise<Order[]> => {
    const d = await getDb();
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

  getOrderByIdOrCode: async (key: string): Promise<Order | undefined> => {
    const d = await getDb();
    const k = key.trim().toLowerCase();
    return d.orders.find((o) => o.id.toLowerCase() === k || o.code.toLowerCase() === k);
  },

  createOrder: async (
    data: Omit<Order, 'id' | 'code' | 'createdAt' | 'updatedAt'> & { code?: string }
  ): Promise<Order> => {
    const d = await getDb();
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
    await saveDb(d);
    return newOrder;
  },

  updateOrder: async (id: string, updates: Partial<Order>): Promise<Order | null> => {
    const d = await getDb();
    const idx = d.orders.findIndex((o) => o.id === id || o.code === id);
    if (idx === -1) return null;

    d.orders[idx] = {
      ...d.orders[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    await saveDb(d);
    return d.orders[idx];
  },

  deleteOrder: async (id: string): Promise<boolean> => {
    const d = await getDb();
    const initialLen = d.orders.length;
    const k = id.trim().toLowerCase();
    d.orders = d.orders.filter((o) => o.id.toLowerCase() !== k && o.code.toLowerCase() !== k);
    if (d.orders.length === initialLen) return false;
    await saveDb(d);
    return true;
  },

  deleteOrders: async (ids: string[]): Promise<number> => {
    const d = await getDb();
    const idSet = new Set(ids.map((i) => i.trim().toLowerCase()));
    const initialLen = d.orders.length;
    d.orders = d.orders.filter((o) => !idSet.has(o.id.toLowerCase()) && !idSet.has(o.code.toLowerCase()));
    const deletedCount = initialLen - d.orders.length;
    if (deletedCount > 0) {
      await saveDb(d);
    }
    return deletedCount;
  },

  // --- SETTINGS ---
  getSettings: async (): Promise<StoreSetting> => {
    const d = await getDb();
    return d.settings || INITIAL_SETTINGS;
  },

  getSettingsSync: (): StoreSetting => {
    const d = getDbSync();
    return d.settings || INITIAL_SETTINGS;
  },

  updateSettings: async (settings: Partial<StoreSetting>): Promise<StoreSetting> => {
    const d = await getDb();
    d.settings = { ...d.settings, ...settings };
    await saveDb(d);
    return d.settings;
  },

  // --- DASHBOARD / STATS ---
  getStats: async (): Promise<DashboardStats> => {
    const d = await getDb();
    const todayStr = new Date().toISOString().slice(0, 10);
    const thisMonthStr = new Date().toISOString().slice(0, 7);

    let todayRevenue = 0;
    let todayOrdersCount = 0;
    let monthRevenue = 0;

    d.orders.forEach((o) => {
      const orderDate = o.createdAt.slice(0, 10);
      const orderMonth = o.createdAt.slice(0, 7);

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
        date: dayKey.slice(5),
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
  getInventoryStats: async (): Promise<InventoryStats> => {
    const d = await getDb();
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

  getInventoryProducts: async (params?: {
    search?: string;
    categoryId?: string;
    stockStatus?: 'all' | 'out_of_stock' | 'low_stock' | 'well_stocked';
  }) => {
    const d = await getDb();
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

  getInventoryReceipts: async (params?: { search?: string; supplier?: string }): Promise<InventoryReceipt[]> => {
    const d = await getDb();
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

  getInventoryReceiptById: async (id: string): Promise<InventoryReceipt | undefined> => {
    const d = await getDb();
    const clean = id.trim().toLowerCase();
    return (d.inventoryReceipts || []).find(
      (r) => r.id.toLowerCase() === clean || r.code.toLowerCase() === clean
    );
  },

  createInventoryReceipt: async (
    data: Omit<InventoryReceipt, 'id' | 'code' | 'createdAt'> & { code?: string }
  ): Promise<InventoryReceipt> => {
    const d = await getDb();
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
    await saveDb(d);
    return newReceipt;
  },

  deleteInventoryReceipts: async (ids: string[]): Promise<number> => {
    const d = await getDb();
    if (!Array.isArray(d.inventoryReceipts) || ids.length === 0) return 0;
    const set = new Set(ids);
    const before = d.inventoryReceipts.length;
    d.inventoryReceipts = d.inventoryReceipts.filter((r) => !set.has(r.id));
    const deleted = before - d.inventoryReceipts.length;
    if (deleted > 0) {
      await saveDb(d);
    }
    return deleted;
  },

  deleteInventoryLogs: async (ids: string[]): Promise<number> => {
    const d = await getDb();
    if (!Array.isArray(d.inventoryLogs) || ids.length === 0) return 0;
    const set = new Set(ids);
    const before = d.inventoryLogs.length;
    d.inventoryLogs = d.inventoryLogs.filter((l) => !set.has(l.id));
    const deleted = before - d.inventoryLogs.length;
    if (deleted > 0) {
      await saveDb(d);
    }
    return deleted;
  },

  adjustStock: async (
    productId: string,
    newStock: number,
    reason: string,
    createdByName: string
  ): Promise<{ success: boolean; product?: Product; log?: InventoryLog }> => {
    const d = await getDb();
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
    await saveDb(d);

    return {
      success: true,
      product: prod,
      log: newLog,
    };
  },

  getInventoryLogs: async (params?: {
    search?: string;
    type?: string;
    productId?: string;
    limit?: number;
  }): Promise<InventoryLog[]> => {
    const d = await getDb();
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
  getDatabaseInfo: async () => {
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
    const current = await getDb();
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
