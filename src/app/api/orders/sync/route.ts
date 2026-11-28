import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// Ultra-lightweight endpoint for real-time status polling.
// Minimizes Vercel CPU, execution time, and database queries.
export async function GET(req: NextRequest) {
  try {
    const clientVersion = req.nextUrl.searchParams.get('v');
    const orderCode = req.nextUrl.searchParams.get('code');

    // 1. If tracking specific order by code (lightweight order check)
    if (orderCode) {
      const order = await db.getOrderByIdOrCode(orderCode);
      if (!order) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 });
      }

      const orderVersion = `${order.id}_${order.orderStatus}_${order.paymentStatus}_${order.updatedAt || order.createdAt}`;
      if (clientVersion && clientVersion === orderVersion) {
        return new NextResponse(null, {
          status: 304,
          headers: {
            ETag: `"${orderVersion}"`,
            'Cache-Control': 'public, s-maxage=3, stale-while-revalidate=6',
          },
        });
      }

      return NextResponse.json(
        {
          id: order.id,
          code: order.code,
          orderStatus: order.orderStatus,
          paymentStatus: order.paymentStatus,
          updatedAt: order.updatedAt,
          version: orderVersion,
        },
        {
          headers: {
            ETag: `"${orderVersion}"`,
            'Cache-Control': 'public, s-maxage=3, stale-while-revalidate=6',
          },
        }
      );
    }

    // 2. Admin notification lightweight check
    const orders = await db.getOrders();
    const pendingOrders = orders.filter((o) => o.orderStatus === 'pending');
    const pendingCount = pendingOrders.length;
    const latestPending = pendingOrders[0] || null;

    const currentVersion = orders.length > 0
      ? `${orders.length}_${pendingCount}_${orders[0].id}_${orders[0].updatedAt || orders[0].createdAt}`
      : 'empty';

    // If client version matches, return 304 Not Modified
    if (clientVersion && clientVersion === currentVersion) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: `"${currentVersion}"`,
          'Cache-Control': 'public, s-maxage=3, stale-while-revalidate=10',
        },
      });
    }

    return NextResponse.json(
      {
        version: currentVersion,
        pendingCount,
        latestPending: latestPending
          ? {
              id: latestPending.id,
              code: latestPending.code,
              customerName: latestPending.customerName,
              customerPhone: latestPending.customerPhone,
              finalAmount: latestPending.finalAmount,
              createdAt: latestPending.createdAt,
            }
          : null,
      },
      {
        headers: {
          ETag: `"${currentVersion}"`,
          'Cache-Control': 'public, s-maxage=3, stale-while-revalidate=10',
        },
      }
    );
  } catch (error) {
    console.error('Error in orders sync route:', error);
    return NextResponse.json({ error: 'Sync error' }, { status: 500 });
  }
}
