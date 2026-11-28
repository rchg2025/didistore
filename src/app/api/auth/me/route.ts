import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromReq, SESSION_COOKIE_NAME } from '@/lib/auth';
import { ROLE_PERMISSIONS } from '@/lib/permissions';

export async function GET(req: NextRequest) {
  const user = await getCurrentUserFromReq(req);
  if (!user) {
    return NextResponse.json({ user: null });
  }

  return NextResponse.json({
    user,
    permissions: ROLE_PERMISSIONS[user.role] || [],
  });
}

export async function POST() {
  const response = NextResponse.json({ success: true, message: 'Đăng xuất thành công' });
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}
