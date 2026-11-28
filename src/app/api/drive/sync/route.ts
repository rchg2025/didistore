import { NextRequest, NextResponse } from 'next/server';
import { syncDatabaseToGoogleDrive } from '@/lib/drive';
import { getCurrentUserFromReq, verifyPermission } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const user = await getCurrentUserFromReq(req);
  const authCheck = verifyPermission(user, 'manage_settings');
  if (!authCheck.allowed) {
    return NextResponse.json({ error: authCheck.error }, { status: 403 });
  }

  try {
    const result = await syncDatabaseToGoogleDrive();
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Drive sync error:', error);
    return NextResponse.json(
      { error: error?.message || 'Lỗi khi đồng bộ dữ liệu lên Google Drive' },
      { status: 500 }
    );
  }
}
