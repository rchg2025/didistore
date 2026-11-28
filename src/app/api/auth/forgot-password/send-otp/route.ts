import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateOtp, sendOtpEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (!email || !email.trim()) {
      return NextResponse.json({ error: 'Vui lòng nhập địa chỉ email của bạn' }, { status: 400 });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await db.getUserByEmailOrUsername(cleanEmail);

    if (!user) {
      return NextResponse.json(
        { error: 'Không tìm thấy tài khoản nhân viên nào khớp với email này' },
        { status: 404 }
      );
    }

    if (!user.active) {
      return NextResponse.json(
        { error: 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Quản trị viên' },
        { status: 403 }
      );
    }

    // Generate 6-digit OTP
    const otp = generateOtp(user.email);

    // Send via SMTP email
    const emailResult = await sendOtpEmail(user.email, otp, user.fullName);

    return NextResponse.json({
      success: true,
      message: emailResult.message,
      simulated: emailResult.simulated,
      otpPreview: emailResult.otpPreview,
      email: user.email,
    });
  } catch (error: any) {
    console.error('Send OTP Error:', error);
    return NextResponse.json({ error: error?.message || 'Lỗi khi gửi mã xác thực OTP' }, { status: 500 });
  }
}
