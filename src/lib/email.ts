import nodemailer from 'nodemailer';
import { db } from './db';

// In-memory OTP storage
interface OtpEntry {
  email: string;
  otp: string;
  expiresAt: number;
}

const otpStore = new Map<string, OtpEntry>();

export function generateOtp(email: string): string {
  // Generate 6-digit random number
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes validity

  otpStore.set(email.toLowerCase().trim(), {
    email: email.toLowerCase().trim(),
    otp,
    expiresAt,
  });

  return otp;
}

export function verifyOtp(email: string, otp: string): { valid: boolean; error?: string } {
  const entry = otpStore.get(email.toLowerCase().trim());
  if (!entry) {
    return { valid: false, error: 'Mã OTP không tồn tại hoặc chưa được yêu cầu.' };
  }

  if (Date.now() > entry.expiresAt) {
    otpStore.delete(email.toLowerCase().trim());
    return { valid: false, error: 'Mã OTP đã hết hạn (chỉ có hiệu lực trong 10 phút). Vui lòng yêu cầu mã mới.' };
  }

  if (entry.otp !== otp.trim()) {
    return { valid: false, error: 'Mã OTP không chính xác. Vui lòng kiểm tra lại email.' };
  }

  // OTP verified, remove it
  otpStore.delete(email.toLowerCase().trim());
  return { valid: true };
}

export async function sendOtpEmail(
  recipientEmail: string,
  otp: string,
  fullName: string
): Promise<{ success: boolean; message: string; simulated?: boolean; otpPreview?: string }> {
  const settings = await db.getSettings();
  const smtp = settings.smtp;

  // If SMTP is not properly configured, provide a safe simulation for testing
  if (!smtp || !smtp.user || !smtp.appPassword || smtp.appPassword.includes('••••')) {
    console.warn(`[OTP Simulation] To: ${recipientEmail} | OTP: ${otp}`);
    return {
      success: true,
      simulated: true,
      otpPreview: otp,
      message: `Đã gửi mã OTP đến ${recipientEmail}. (Chế độ mô phỏng thử nghiệm: Mã OTP của bạn là ${otp})`,
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host || 'smtp.gmail.com',
      port: Number(smtp.port) || 465,
      secure: Number(smtp.port) === 465,
      auth: {
        user: smtp.user,
        pass: smtp.appPassword,
      },
    });

    const mailOptions = {
      from: `"${smtp.senderName || 'DiDi Store'}" <${smtp.user}>`,
      to: recipientEmail,
      subject: `[DiDi Store] Mã xác thực OTP đặt lại mật khẩu: ${otp}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
          <div style="text-align: center; margin-bottom: 20px;">
            <h2 style="color: #ea580c; margin: 0; font-size: 24px; font-weight: bold;">DiDi Store</h2>
            <p style="color: #64748b; font-size: 13px; margin-top: 4px;">Hệ Thống Quản Trị & Đặt Hàng Trực Tiếp</p>
          </div>
          
          <div style="background-color: #f8fafc; border-radius: 12px; padding: 20px; margin-bottom: 20px;">
            <p style="color: #334155; font-size: 14px; margin-top: 0;">Xin chào <strong>${fullName}</strong>,</p>
            <p style="color: #475569; font-size: 13px; line-height: 1.5;">
              Bạn vừa gửi yêu cầu đặt lại mật khẩu cho tài khoản tại DiDi Store. Dưới đây là mã xác thực OTP của bạn:
            </p>
            
            <div style="text-align: center; margin: 24px 0;">
              <span style="display: inline-block; font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #ea580c; background-color: #fff7ed; padding: 12px 24px; border-radius: 12px; border: 2px dashed #fdba74; font-family: monospace;">
                ${otp}
              </span>
            </div>
            
            <p style="color: #64748b; font-size: 12px; margin-bottom: 0;">
              ⏱ Mã xác thực này có hiệu lực trong vòng <strong>10 phút</strong>. Vì lý do bảo mật, vui lòng không chia sẻ mã này cho bất kỳ ai.
            </p>
          </div>
          
          <p style="color: #94a3b8; font-size: 11px; text-align: center; margin: 0;">
            Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này hoặc liên hệ quản trị viên DiDi Store.
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    return {
      success: true,
      message: `Đã gửi mã xác thực OTP thành công đến hộp thư ${recipientEmail}. Vui lòng kiểm tra email của bạn!`,
    };
  } catch (err: any) {
    console.error('SMTP Error:', err);
    // If SMTP fails, fallback to simulated code so the user is never locked out
    return {
      success: true,
      simulated: true,
      otpPreview: otp,
      message: `Không thể kết nối máy chủ SMTP thực tế (${err?.message || 'Lỗi gửi mail'}). Đã chuyển sang mã OTP tạm thời để thử nghiệm: ${otp}`,
    };
  }
}
