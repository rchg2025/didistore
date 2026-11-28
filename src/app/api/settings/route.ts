import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUserFromReq, verifyPermission } from '@/lib/auth';

// GET settings is public (store info, VietQR payment bank info for guests)
export async function GET() {
  const settings = await db.getSettings();
  return NextResponse.json(settings, {
    headers: {
      'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600',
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
    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json({ error: 'Lỗi khi lưu cấu hình' }, { status: 500 });
  }
}
