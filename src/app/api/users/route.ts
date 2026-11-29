import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUserFromReq, verifyPermission } from '@/lib/auth';
import { UserRole } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// Staff Management - ADMIN ONLY
export async function GET(req: NextRequest) {
  const user = await getCurrentUserFromReq(req);
  const authCheck = verifyPermission(user, 'manage_users');
  if (!authCheck.allowed) {
    return NextResponse.json({ error: authCheck.error }, { status: 403 });
  }

  const users = await db.getUsers();
  return NextResponse.json(users);
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUserFromReq(req);
  const authCheck = verifyPermission(user, 'manage_users');
  if (!authCheck.allowed) {
    return NextResponse.json({ error: authCheck.error }, { status: 403 });
  }

  try {
    const body = await req.json();
    if (!body.username || !body.password || !body.fullName || !body.email || !body.role) {
      return NextResponse.json({ error: 'Thiếu thông tin bắt buộc' }, { status: 400 });
    }

    const existing = (await db.getUserByEmailOrUsername(body.username)) || (await db.getUserByEmailOrUsername(body.email));
    if (existing) {
      return NextResponse.json({ error: 'Tên đăng nhập hoặc email đã tồn tại' }, { status: 400 });
    }

    const validRoles: UserRole[] = ['admin', 'manager', 'sales'];
    if (!validRoles.includes(body.role)) {
      return NextResponse.json({ error: 'Vai trò không hợp lệ (admin, manager, sales)' }, { status: 400 });
    }

    const newUser = await db.createUser({
      username: body.username.trim(),
      email: body.email.trim(),
      fullName: body.fullName.trim(),
      password: body.password,
      role: body.role,
      phone: body.phone?.trim() || '',
      avatar: body.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${body.username}`,
      active: body.active !== false,
    });

    return NextResponse.json(newUser, { status: 201 });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json({ error: 'Lỗi khi tạo nhân viên mới' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUserFromReq(req);
  const authCheck = verifyPermission(user, 'manage_users');
  if (!authCheck.allowed) {
    return NextResponse.json({ error: authCheck.error }, { status: 403 });
  }

  try {
    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ error: 'Thiếu ID nhân viên' }, { status: 400 });
    }

    // Email validation & duplicate check
    if (body.email) {
      const emailTrimmed = body.email.trim().toLowerCase();
      const allUsers = await db.getUsers();
      const duplicate = allUsers.find(
        (u) => u.id !== body.id && u.email.toLowerCase() === emailTrimmed
      );
      if (duplicate) {
        return NextResponse.json(
          { error: `Email "${body.email}" đã được sử dụng bởi nhân viên khác` },
          { status: 400 }
        );
      }
      body.email = emailTrimmed;
    }

    // Safety: prevent deactivating the main admin if only 1 admin left
    if (body.active === false || (body.role && body.role !== 'admin')) {
      const targetUser = await db.getUserById(body.id);
      if (targetUser?.role === 'admin') {
        const allUsers = await db.getUsers();
        const activeAdmins = allUsers.filter((u) => u.role === 'admin' && u.active);
        if (activeAdmins.length <= 1) {
          return NextResponse.json(
            { error: 'Hệ thống cần ít nhất 1 Quản trị viên (Admin) đang hoạt động' },
            { status: 400 }
          );
        }
      }
    }

    const updated = await db.updateUser(body.id, body);
    if (!updated) {
      return NextResponse.json({ error: 'Không tìm thấy nhân viên' }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json({ error: 'Lỗi khi cập nhật nhân viên' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUserFromReq(req);
  if (!user || user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Chỉ tài khoản thuộc nhóm quyền Quản Trị Viên (Admin) mới có quyền xóa nhân viên' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const ids: string[] = body.ids;
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'Danh sách ID không hợp lệ' }, { status: 400 });
    }

    // Do not allow deleting current user's own account
    const safeIds = ids.filter((id) => id !== user.id);
    if (safeIds.length === 0) {
      return NextResponse.json({ error: 'Không thể tự xóa tài khoản đang đăng nhập' }, { status: 400 });
    }

    const count = await db.deleteUsers(safeIds);
    return NextResponse.json({ success: true, count, message: `Đã xóa thành công ${count} nhân viên` });
  } catch (error) {
    console.error('Error bulk deleting users:', error);
    return NextResponse.json({ error: 'Lỗi khi xóa nhiều nhân viên' }, { status: 500 });
  }
}
