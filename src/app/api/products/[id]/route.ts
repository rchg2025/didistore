import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUserFromReq, verifyPermission } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const product = await db.getProductById(id);
  if (!product) {
    return NextResponse.json({ error: 'Không tìm thấy sản phẩm' }, { status: 404 });
  }

  const user = await getCurrentUserFromReq(req);
  const canSeeCost = user && verifyPermission(user, 'view_cost_price').allowed;
  if (!canSeeCost) {
    const { costPrice, ...rest } = product;
    return NextResponse.json(rest);
  }

  return NextResponse.json(product);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUserFromReq(req);
  const authCheck = verifyPermission(user, 'manage_products');
  if (!authCheck.allowed) {
    return NextResponse.json({ error: authCheck.error }, { status: 403 });
  }

  const { id } = await params;
  try {
    const body = await req.json();
    const updated = await db.updateProduct(id, body);
    if (!updated) {
      return NextResponse.json({ error: 'Không tìm thấy sản phẩm' }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error updating product:', error);
    return NextResponse.json({ error: 'Lỗi khi cập nhật sản phẩm' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUserFromReq(req);
  const authCheck = verifyPermission(user, 'manage_products');
  if (!authCheck.allowed) {
    return NextResponse.json({ error: authCheck.error }, { status: 403 });
  }

  const { id } = await params;
  const deleted = await db.deleteProduct(id);
  if (!deleted) {
    return NextResponse.json({ error: 'Không tìm thấy sản phẩm' }, { status: 404 });
  }
  return NextResponse.json({ success: true, message: 'Đã xóa sản phẩm thành công' });
}
