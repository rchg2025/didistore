import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUserFromReq } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUserFromReq(req);
    if (user && !hasPermission(user.role, 'view_inventory')) {
      return NextResponse.json({ error: 'Không có quyền xem lịch sử biến động kho' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const type = searchParams.get('type') || undefined;
    const productId = searchParams.get('productId') || undefined;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : undefined;

    const logs = await db.getInventoryLogs({
      search,
      type,
      productId,
      limit,
    });

    return NextResponse.json({ success: true, logs });
  } catch (error: any) {
    console.error('Inventory logs GET error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi lấy lịch sử kho' }, { status: 500 });
  }
}
