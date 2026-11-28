import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUserFromReq } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUserFromReq(req);
    if (user && !hasPermission(user.role, 'manage_inventory')) {
      return NextResponse.json({ error: 'Chỉ Admin hoặc Quản lý mới có quyền điều chỉnh kiểm kê tồn kho' }, { status: 403 });
    }

    const body = await req.json();
    const { productId, newStock, reason } = body;

    if (!productId || newStock === undefined || newStock === null) {
      return NextResponse.json({ error: 'Thiếu thông tin sản phẩm hoặc số lượng tồn mới' }, { status: 400 });
    }

    const parsedStock = Math.max(0, parseInt(newStock, 10));
    const result = await db.adjustStock(
      productId,
      parsedStock,
      reason?.trim() || 'Kiểm kê kho',
      user?.fullName || 'Quản lý kho'
    );

    if (!result.success) {
      return NextResponse.json({ error: 'Không tìm thấy sản phẩm cần điều chỉnh' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Đã cập nhật tồn kho sản phẩm "${result.product?.name}" thành ${parsedStock}!`,
      product: result.product,
      log: result.log,
    });
  } catch (error: any) {
    console.error('Inventory adjust error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi điều chỉnh tồn kho' }, { status: 500 });
  }
}
