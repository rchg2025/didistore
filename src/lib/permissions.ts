import { UserRole } from './types';

export type PermissionAction =
  | 'view_dashboard'
  | 'view_reports'
  | 'manage_users'        // Add, edit, change role, deactivate staff
  | 'manage_settings'     // Store settings, bank VietQR
  | 'manage_categories'   // Add, edit, delete categories
  | 'view_cost_price'     // View cost price and profit
  | 'manage_products'     // Add, edit, delete products
  | 'view_products'       // View products list & stock
  | 'manage_inventory'    // Create goods receipt, stock adjustment
  | 'view_inventory'      // View inventory list, history, and stats
  | 'manage_orders'       // Confirm, update status, cancel orders
  | 'create_pos_order'    // Sell at counter (POS)
  | 'print_invoice';      // Print receipts

export const ROLE_PERMISSIONS: Record<UserRole, PermissionAction[]> = {
  admin: [
    'view_dashboard',
    'view_reports',
    'manage_users',
    'manage_settings',
    'manage_categories',
    'view_cost_price',
    'manage_products',
    'view_products',
    'manage_inventory',
    'view_inventory',
    'manage_orders',
    'create_pos_order',
    'print_invoice',
  ],
  manager: [
    'view_dashboard',
    'view_reports',
    'manage_categories',
    'view_cost_price',
    'manage_products',
    'view_products',
    'manage_inventory',
    'view_inventory',
    'manage_orders',
    'create_pos_order',
    'print_invoice',
  ],
  sales: [
    'view_products',
    'view_inventory',
    'manage_orders',
    'create_pos_order',
    'print_invoice',
  ],
};

export function hasPermission(role: UserRole | undefined, action: PermissionAction): boolean {
  if (!role) return false;
  const permissions = ROLE_PERMISSIONS[role];
  return permissions ? permissions.includes(action) : false;
}

export const ROLE_LABELS: Record<UserRole, { label: string; color: string; desc: string }> = {
  admin: {
    label: 'Quản trị viên (Admin)',
    color: 'bg-red-100 text-red-800 border-red-300',
    desc: 'Toàn quyền quản lý: nhân viên, phân quyền, cấu hình hệ thống, tài chính và danh mục',
  },
  manager: {
    label: 'Quản lý (Manager)',
    color: 'bg-blue-100 text-blue-800 border-blue-300',
    desc: 'Quản lý sản phẩm, tồn kho, duyệt đơn hàng, xem báo cáo doanh thu & lợi nhuận',
  },
  sales: {
    label: 'Bán hàng (Sales)',
    color: 'bg-green-100 text-green-800 border-green-300',
    desc: 'Bán hàng tại quầy (POS), tạo đơn, kiểm tra tồn kho, xử lý đơn hàng và in hóa đơn',
  },
};
