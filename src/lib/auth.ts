import { NextRequest } from 'next/server';
import { db } from './db';
import { User, UserRole } from './types';
import { hasPermission, PermissionAction } from './permissions';

const SESSION_COOKIE_NAME = 'didi_session';

// Lightweight token generator/parser for demo
export function createSessionToken(user: User): string {
  const payload = {
    userId: user.id,
    role: user.role,
    email: user.email,
    name: user.fullName,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
  };
  return Buffer.from(JSON.stringify(payload)).toString('base64');
}

export function parseSessionToken(token: string): {
  userId: string;
  role: UserRole;
  email: string;
  name: string;
  exp: number;
} | null {
  try {
    const json = Buffer.from(token, 'base64').toString('utf-8');
    const parsed = JSON.parse(json);
    if (parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getCurrentUserFromReq(req: NextRequest): Promise<User | null> {
  // Check cookie or Authorization header
  let token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    const authHeader = req.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }
  }

  if (!token) return null;
  const session = parseSessionToken(token);
  if (!session) return null;

  const user = await db.getUserById(session.userId);
  if (!user || !user.active) return null;
  return user;
}

export function verifyPermission(
  user: User | null,
  action: PermissionAction
): { allowed: boolean; error?: string } {
  if (!user) {
    return { allowed: false, error: 'Chưa đăng nhập. Vui lòng đăng nhập để tiếp tục.' };
  }
  if (!user.active) {
    return { allowed: false, error: 'Tài khoản của bạn đã bị khóa.' };
  }
  if (!hasPermission(user.role, action)) {
    return {
      allowed: false,
      error: `Bạn không có quyền thực hiện thao tác này (${action}). Yêu cầu quyền phù hợp.`,
    };
  }
  return { allowed: true };
}

export { SESSION_COOKIE_NAME };
