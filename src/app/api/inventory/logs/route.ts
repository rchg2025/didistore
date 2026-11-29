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

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUserFromReq(req);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Chỉ Admin mới có quyền xóa lịch sử biến động kho' }, { status: 403 });
    }

    const body = await req.json();
    const { id, ids } = body;
    const targetIds: string[] = Array.isArray(ids) ? ids : (id ? [id] : []);

    if (targetIds.length === 0) {
      return NextResponse.json({ error: 'Không tìm thấy danh sách lịch sử cần xóa' }, { status: 400 });
    }

    const count = await db.deleteInventoryLogs(targetIds);
    return NextResponse.json({ success: true, count, message: `Đã xóa thành công ${count} dòng lịch sử kho` });
  } catch (error: any) {
    console.error('Inventory logs DELETE error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi xóa lịch sử kho' }, { status: 500 });
  }
}
