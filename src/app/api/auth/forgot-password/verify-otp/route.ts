import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyOtp } from '@/lib/email';

export async function POST(req: NextRequest) {
  try {
    const { email, otp, newPassword } = await req.json();

    if (!email || !otp || !newPassword) {
      return NextResponse.json(
        { error: 'Vui lòng cung cấp đầy đủ email, mã OTP và mật khẩu mới' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'Mật khẩu mới phải có ít nhất 6 ký tự' },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await db.getUserByEmailOrUsername(cleanEmail);

    if (!user) {
      return NextResponse.json({ error: 'Không tìm thấy tài khoản' }, { status: 404 });
    }

    // Verify OTP
    const check = verifyOtp(cleanEmail, otp);
    if (!check.valid) {
      return NextResponse.json({ error: check.error || 'Mã OTP không hợp lệ' }, { status: 400 });
    }

    // Update user password
    const updated = await db.updateUser(user.id, { password: newPassword });
    if (!updated) {
      return NextResponse.json({ error: 'Lỗi cập nhật mật khẩu' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay bằng mật khẩu mới.',
    });
  } catch (error: any) {
    console.error('Verify OTP Error:', error);
    return NextResponse.json({ error: error?.message || 'Lỗi đặt lại mật khẩu' }, { status: 500 });
  }
}
