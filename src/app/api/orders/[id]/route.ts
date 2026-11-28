import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUserFromReq, verifyPermission } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const order = await db.getOrderByIdOrCode(id);
  if (!order) {
    return NextResponse.json({ error: 'Không tìm thấy đơn hàng' }, { status: 404 });
  }

  const settings = await db.getSettings();
  const qrText = encodeURIComponent(
    settings.qrContentTemplate.replace('{ORDER_CODE}', order.code)
  );
  const vietQrUrl = `https://img.vietqr.io/image/${settings.bankCode}-${settings.bankAccount}-compact2.png?amount=${order.finalAmount}&addInfo=${qrText}&accountName=${encodeURIComponent(settings.bankOwner)}`;

  return NextResponse.json({ order, vietQrUrl });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUserFromReq(req);
  const authCheck = verifyPermission(user, 'manage_orders');
  if (!authCheck.allowed) {
    return NextResponse.json({ error: authCheck.error }, { status: 403 });
  }

  const { id } = await params;
  try {
    const body = await req.json();
    const updated = await db.updateOrder(id, body);
    if (!updated) {
      return NextResponse.json({ error: 'Không tìm thấy đơn hàng' }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error updating order:', error);
    return NextResponse.json({ error: 'Lỗi khi cập nhật đơn hàng' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUserFromReq(req);
  if (!user || user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Chỉ tài khoản thuộc nhóm quyền Quản Trị Viên (Admin) mới có quyền xóa đơn hàng' },
      { status: 403 }
    );
  }

  const { id } = await params;
  try {
    const success = await db.deleteOrder(id);
    if (!success) {
      return NextResponse.json({ error: 'Không tìm thấy đơn hàng cần xóa' }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: 'Đã xóa đơn hàng thành công' });
  } catch (error) {
    console.error('Error deleting order:', error);
    return NextResponse.json({ error: 'Lỗi khi xóa đơn hàng' }, { status: 500 });
  }
}
