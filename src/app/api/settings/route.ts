import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUserFromReq, verifyPermission } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// GET settings is public (store info, VietQR payment bank info for guests)
export async function GET(req: NextRequest) {
  const settings = await db.getSettings();
  return NextResponse.json(settings, {
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
    },
  });
}

// PUT settings is restricted to ADMIN only
export async function PUT(req: NextRequest) {
  const user = await getCurrentUserFromReq(req);
  const authCheck = verifyPermission(user, 'manage_settings');
  if (!authCheck.allowed) {
    return NextResponse.json({ error: authCheck.error }, { status: 403 });
  }

  try {
    const body = await req.json();
    const updated = await db.updateSettings(body);
    return NextResponse.json(updated, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json({ error: 'Lỗi khi lưu cấu hình' }, { status: 500 });
  }
}
