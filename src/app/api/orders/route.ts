import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUserFromReq, verifyPermission } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// GET orders:
// 1. Guests: can track orders if ?phone=... or ?code=... is supplied
// 2. Staff/Manager/Admin: can view all orders, filter by status, search
export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const phone = searchParams.get('phone') || undefined;
  const code = searchParams.get('code') || undefined;
  const status = searchParams.get('status') || undefined;

  const user = await getCurrentUserFromReq(req);

  // If public guest tracking:
  if (!user) {
    if (!phone && !code) {
      return NextResponse.json(
        { error: 'Vui lòng nhập số điện thoại hoặc mã đơn hàng để tra cứu' },
        { status: 400 }
      );
    }
    const orders = await db.getOrders({ phone, code });

    // Optimal 304 Not Modified cache validation to minimize Vercel bandwidth & processing
    const etagSource = orders
      .map((o) => `${o.id}_${o.orderStatus}_${o.paymentStatus}_${o.updatedAt || o.createdAt}`)
      .join('|');
    const etag = `W/"${Buffer.from(etagSource).toString('base64')}"`;
    const clientEtag = req.headers.get('if-none-match');

    if (clientEtag && clientEtag === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: etag,
          'Cache-Control': 'no-cache, must-revalidate',
        },
      });
    }

    return NextResponse.json(orders, {
      headers: {
        ETag: etag,
        'Cache-Control': 'no-cache, must-revalidate',
      },
    });
  }

  // If authenticated staff/manager/admin:
  const orders = await db.getOrders({ status, phone, code });
  return NextResponse.json(orders);
}

// POST orders:
// 1. Guest checkout: NO LOGIN REQUIRED!
// 2. Staff POS counter: created by staff
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const user = await getCurrentUserFromReq(req);

    const customerName = body.customerName?.trim() || 'Khách lẻ';
    const customerPhone = body.customerPhone?.trim() || 'Tại quầy';

    if (!body.items || body.items.length === 0) {
      return NextResponse.json(
        { error: 'Vui lòng cung cấp danh sách sản phẩm cần đặt' },
        { status: 400 }
      );
    }

    // Verify stock availability
    for (const item of body.items) {
      const prod = await db.getProductById(item.productId);
      if (!prod) {
        return NextResponse.json(
          { error: `Sản phẩm ${item.productName || item.productId} không tồn tại` },
          { status: 400 }
        );
      }
      if (prod.stock < item.quantity) {
        return NextResponse.json(
          {
            error: `Sản phẩm "${prod.name}" chỉ còn ${prod.stock} ${prod.unit} trong kho (bạn đặt ${item.quantity}).`,
          },
          { status: 400 }
        );
      }
    }

    const settings = await db.getSettings();
    const totalAmount = body.items.reduce(
      (sum: number, it: any) => sum + it.price * it.quantity,
      0
    );
    const shippingFee = 0; // In-store only: no shipping fee
    const discountAmount = Number(body.discountAmount || 0);
    const finalAmount = Math.max(0, totalAmount - discountAmount);

    const isPos = body.channel === 'pos';

    const newOrder = await db.createOrder({
      customerName,
      customerPhone,
      customerAddress: body.customerAddress?.trim() || 'Dùng tại chỗ / Nhận tại quầy DiDi Store',
      notes: body.notes?.trim() || '',
      items: body.items,
      totalAmount,
      shippingFee,
      discountAmount,
      finalAmount,
      paymentMethod: body.paymentMethod || 'cod',
      paymentStatus: isPos ? (body.paymentStatus || 'paid') : 'unpaid',
      orderStatus: isPos ? 'completed' : 'pending',
      channel: isPos ? 'pos' : 'online',
      createdBy: user
        ? {
            id: user.id,
            name: user.fullName,
            role: user.role,
          }
        : undefined,
    });

    // Generate VietQR direct payment link for convenient bank transfer
    const qrText = encodeURIComponent(
      settings.qrContentTemplate.replace('{ORDER_CODE}', newOrder.code)
    );
    const vietQrUrl = `https://img.vietqr.io/image/${settings.bankCode}-${settings.bankAccount}-compact2.png?amount=${newOrder.finalAmount}&addInfo=${qrText}&accountName=${encodeURIComponent(settings.bankOwner)}`;

    return NextResponse.json(
      {
        order: newOrder,
        vietQrUrl,
        message: 'Đặt hàng thành công!',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json({ error: 'Đã xảy ra lỗi khi tạo đơn hàng' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUserFromReq(req);
  if (!user || user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Chỉ tài khoản thuộc nhóm quyền Quản Trị Viên (Admin) mới có quyền xóa đơn hàng' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const ids: string[] = body.ids;
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'Danh sách ID không hợp lệ' }, { status: 400 });
    }

    const count = await db.deleteOrders(ids);
    return NextResponse.json({ success: true, count, message: `Đã xóa thành công ${count} đơn hàng` });
  } catch (error) {
    console.error('Error bulk deleting orders:', error);
    return NextResponse.json({ error: 'Lỗi khi xóa nhiều đơn hàng' }, { status: 500 });
  }
}
