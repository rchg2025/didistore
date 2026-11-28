import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUserFromReq, verifyPermission } from '@/lib/auth';
import { testPostgresConnection, isPostgresConfigured, getMaskedPostgresUrl } from '@/lib/postgres';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  const user = await getCurrentUserFromReq(req);
  const auth = verifyPermission(user, 'manage_settings');
  if (!auth.allowed) {
    return NextResponse.json({ error: auth.error }, { status: 403 });
  }

  const [dbInfo, products, categories, orders, users, receipts, logs] = await Promise.all([
    db.getDatabaseInfo(),
    db.getProducts({}),
    db.getCategories(),
    db.getOrders({}),
    db.getUsers(),
    db.getInventoryReceipts(),
    db.getInventoryLogs(),
  ]);

  let testRes = { success: false, message: 'Chưa kiểm tra' };

  if (isPostgresConfigured()) {
    testRes = await testPostgresConnection();
  }

  return NextResponse.json({
    provider: dbInfo.provider,
    isPostgres: dbInfo.isPostgres,
    maskedUrl: dbInfo.maskedUrl,
    storagePath: dbInfo.storagePath,
    connectionTest: testRes,
    stats: {
      products: products.length,
      categories: categories.length,
      orders: orders.length,
      users: users.length,
      inventoryReceipts: receipts.length,
      inventoryLogs: logs.length,
    },
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUserFromReq(req);
  const auth = verifyPermission(user, 'manage_settings');
  if (!auth.allowed) {
    return NextResponse.json({ error: auth.error }, { status: 403 });
  }

  try {
    const body = await req.json();
    const action = body.action;

    if (action === 'test') {
      const res = await testPostgresConnection();
      return NextResponse.json(res);
    }

    if (action === 'migrate_to_postgres') {
      const res = await db.syncToPostgres();
      return NextResponse.json(res);
    }

    if (action === 'load_from_postgres') {
      const res = await db.syncFromPostgres();
      return NextResponse.json(res);
    }

    return NextResponse.json({ error: 'Action không hợp lệ' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Lỗi xử lý yêu cầu cơ sở dữ liệu' },
      { status: 500 }
    );
  }
}
