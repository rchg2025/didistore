import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUserFromReq, verifyPermission } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// Stats for dashboard (Admin & Manager)
export async function GET(req: NextRequest) {
  const user = await getCurrentUserFromReq(req);
  const authCheck = verifyPermission(user, 'view_dashboard');
  if (!authCheck.allowed) {
    return NextResponse.json({ error: authCheck.error }, { status: 403 });
  }

  const stats = await db.getStats();
  return NextResponse.json(stats);
}
