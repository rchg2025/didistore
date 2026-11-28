import fs from 'fs';
import path from 'path';
import { Category, DashboardStats, Order, Product, StoreSetting, User } from './types';
import {
  INITIAL_CATEGORIES,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  INITIAL_USERS,
} from './seed-data';

interface DatabaseSchema {
  users: User[];
  categories: Category[];
  products: Product[];
  orders: Order[];
  settings: StoreSetting;
}

const DATA_DIR = process.env.VERCEL ? path.join('/tmp', 'didistore') : path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

// Ensure database file exists and is populated
function initDb(): DatabaseSchema {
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
        };
      }
    } else {
      initialData = {
        users: INITIAL_USERS,
        categories: INITIAL_CATEGORIES,
        products: INITIAL_PRODUCTS,
        orders: INITIAL_ORDERS,
        settings: INITIAL_SETTINGS,
      };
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
    return initialData;
  }

  try {
    const content = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(content) as DatabaseSchema;
  } catch (error) {
    console.error('Error reading db, reinitializing:', error);
    const initialData: DatabaseSchema = {
      users: INITIAL_USERS,
      categories: INITIAL_CATEGORIES,
      products: INITIAL_PRODUCTS,
      orders: INITIAL_ORDERS,
      settings: INITIAL_SETTINGS,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
    return initialData;
  }
}

function saveDb(data: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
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

    // Deduct stock for ordered products
    for (const item of newOrder.items) {
      const prod = d.products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.quantity);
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
};
