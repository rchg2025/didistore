import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUserFromReq } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUserFromReq(req);
    if (user && !hasPermission(user.role, 'view_inventory')) {
      return NextResponse.json({ error: 'Không có quyền xem phiếu nhập kho' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const supplier = searchParams.get('supplier') || undefined;

    const receipts = await db.getInventoryReceipts({ search, supplier });
    return NextResponse.json({ success: true, receipts });
  } catch (error: any) {
    console.error('Inventory receipts GET error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi lấy danh sách phiếu nhập' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUserFromReq(req);
    if (user && !hasPermission(user.role, 'manage_inventory')) {
      return NextResponse.json({ error: 'Chỉ Admin hoặc Quản lý mới có quyền tạo phiếu nhập kho' }, { status: 403 });
    }

    const body = await req.json();
    const { supplier, supplierPhone, items, paymentStatus, paidAmount, note } = body;

    if (!supplier || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Vui lòng nhập tên nhà cung cấp và ít nhất một sản phẩm cần nhập' },
        { status: 400 }
      );
    }

    // Validate and calculate totals
    let totalQuantity = 0;
    let totalAmount = 0;

    const formattedItems = items.map((i: any) => {
      const qty = Math.max(1, parseInt(i.quantity, 10) || 1);
      const price = Math.max(0, parseInt(i.importPrice, 10) || 0);
      const subtotal = qty * price;
      totalQuantity += qty;
      totalAmount += subtotal;

      return {
        productId: i.productId,
        productName: i.productName,
        productImage: i.productImage || '',
        unit: i.unit || 'cái',
        quantity: qty,
        importPrice: price,
        total: subtotal,
      };
    });

    const receipt = await db.createInventoryReceipt({
      supplier: supplier.trim(),
      supplierPhone: supplierPhone?.trim() || '',
      items: formattedItems,
      totalQuantity,
      totalAmount,
      paymentStatus: paymentStatus || 'paid',
      paidAmount: paidAmount !== undefined ? paidAmount : totalAmount,
      note: note?.trim() || '',
      createdByName: user?.fullName || 'Quản lý kho',
      createdByRole: user?.role || 'admin',
    });

    return NextResponse.json({
      success: true,
      message: `Tạo phiếu nhập ${receipt.code} thành công và đã cập nhật tồn kho!`,
      receipt,
    });
  } catch (error: any) {
    console.error('Inventory receipt POST error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi tạo phiếu nhập kho' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUserFromReq(req);
    if (!user || !hasPermission(user.role, 'manage_inventory')) {
      return NextResponse.json({ error: 'Chỉ Admin hoặc Quản lý mới có quyền xóa phiếu nhập kho' }, { status: 403 });
    }

    const body = await req.json();
    const { id, ids } = body;
    const targetIds: string[] = Array.isArray(ids) ? ids : (id ? [id] : []);

    if (targetIds.length === 0) {
      return NextResponse.json({ error: 'Không tìm thấy danh sách phiếu cần xóa' }, { status: 400 });
    }

    const count = await db.deleteInventoryReceipts(targetIds);
    return NextResponse.json({ success: true, count, message: `Đã xóa thành công ${count} phiếu nhập kho` });
  } catch (error: any) {
    console.error('Inventory receipts DELETE error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi xóa phiếu nhập kho' }, { status: 500 });
  }
}
