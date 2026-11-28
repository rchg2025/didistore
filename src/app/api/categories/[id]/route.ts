import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUserFromReq, verifyPermission } from '@/lib/auth';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUserFromReq(req);
  const authCheck = verifyPermission(user, 'manage_categories');
  if (!authCheck.allowed) {
    return NextResponse.json({ error: authCheck.error }, { status: 403 });
  }

  const { id } = await params;
  try {
    const body = await req.json();
    const updated = await db.updateCategory(id, body);
    if (!updated) {
      return NextResponse.json({ error: 'Không tìm thấy danh mục' }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: 'Lỗi cập nhật danh mục' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUserFromReq(req);
  const authCheck = verifyPermission(user, 'manage_categories');
  if (!authCheck.allowed) {
    return NextResponse.json({ error: authCheck.error }, { status: 403 });
  }

  const { id } = await params;
  await db.deleteCategory(id);
  return NextResponse.json({ success: true });
}
