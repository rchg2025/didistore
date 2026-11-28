import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUserFromReq } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUserFromReq(req);
    // Allow admin, manager, sales to view inventory
    if (user && !hasPermission(user.role, 'view_inventory') && !hasPermission(user.role, 'view_products')) {
      return NextResponse.json({ error: 'Không có quyền xem tồn kho' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const categoryId = searchParams.get('categoryId') || undefined;
    const stockStatus = (searchParams.get('stockStatus') as any) || undefined;

    const products = await db.getInventoryProducts({
      search,
      categoryId,
      stockStatus,
    });

    const stats = await db.getInventoryStats();
    const categories = await db.getCategories();

    // If role is sales, strip costPrice and totalCostValue for confidentiality
    const isCostAllowed = user ? hasPermission(user.role, 'view_cost_price') : true;
    const sanitizedProducts = isCostAllowed
      ? products
      : products.map(({ costPrice, totalCostValue, ...rest }) => rest);

    const sanitizedStats = isCostAllowed
      ? stats
      : {
          ...stats,
          totalInventoryCost: 0,
        };

    return NextResponse.json({
      success: true,
      stats: sanitizedStats,
      products: sanitizedProducts,
      categories,
    });
  } catch (error: any) {
    console.error('Inventory GET error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi lấy dữ liệu kho' }, { status: 500 });
  }
}
