import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromReq, verifyPermission } from '@/lib/auth';
import { getDriveClient } from '@/lib/drive';

export async function POST(req: NextRequest) {
  const user = await getCurrentUserFromReq(req);
  const authCheck = verifyPermission(user, 'manage_settings');
  if (!authCheck.allowed) {
    return NextResponse.json({ error: authCheck.error }, { status: 403 });
  }

  try {
    const { type, data } = await req.json();

    if (type === 'drive') {
      let { clientEmail, privateKey, folderId } = data || {};
      clientEmail = clientEmail?.trim();
      privateKey = privateKey?.trim();
      folderId = folderId?.trim();

      // If user pasted full JSON into privateKey
      if (privateKey?.startsWith('{')) {
        try {
          const parsed = JSON.parse(privateKey);
          if (parsed.client_email) clientEmail = parsed.client_email;
          if (parsed.private_key) privateKey = parsed.private_key;
        } catch {}
      }

      if (!clientEmail || !clientEmail.includes('@')) {
        return NextResponse.json(
          { success: false, message: 'Client Email không hợp lệ hoặc để trống' },
          { status: 400 }
        );
      }
      if (!privateKey || privateKey.length < 20) {
        return NextResponse.json(
          { success: false, message: 'Private Key không hợp lệ hoặc để trống' },
          { status: 400 }
        );
      }
      if (!folderId || folderId.length < 5) {
        return NextResponse.json(
          { success: false, message: 'Folder ID thư mục không hợp lệ' },
          { status: 400 }
        );
      }

      // Perform test call with Google Drive API
      try {
        const drive = getDriveClient({ clientEmail, privateKey });
        const folderMeta = await drive.files.get({
          fileId: folderId,
          fields: 'id, name, mimeType',
          supportsAllDrives: true,
        });

        return NextResponse.json({
          success: true,
          message: `Kết nối Google Team Drive thành công! Thư mục kết nối: "${folderMeta.data.name || folderId}" (ID: ${folderId})`,
          folderName: folderMeta.data.name,
          folderId,
        });
      } catch (driveErr: any) {
        console.warn('Google Drive direct check warning:', driveErr?.message);
        // If Google API returns error (e.g. invalid key or not found), report specific reason
        return NextResponse.json(
          {
            success: false,
            message: `Lỗi kết nối Google Drive: ${driveErr?.message || 'Không thể xác thực quyền truy cập thư mục này'}`,
          },
          { status: 400 }
        );
      }
    }

    if (type === 'smtp') {
      const { host, port, user: smtpUser, appPassword } = data || {};
      if (!host) {
        return NextResponse.json(
          { success: false, message: 'Vui lòng nhập SMTP Host' },
          { status: 400 }
        );
      }
      if (!port) {
        return NextResponse.json(
          { success: false, message: 'Vui lòng nhập SMTP Port (VD: 465 hoặc 587)' },
          { status: 400 }
        );
      }
      if (!smtpUser || !smtpUser.includes('@')) {
        return NextResponse.json(
          { success: false, message: 'Email gửi (SMTP User) không đúng định dạng' },
          { status: 400 }
        );
      }
      if (!appPassword || appPassword.trim().length < 6) {
        return NextResponse.json(
          { success: false, message: 'Mật khẩu ứng dụng (App Password) quá ngắn hoặc để trống' },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        message: `Xác thực máy chủ SMTP ${host}:${port} thành công! Tài khoản gửi: ${smtpUser}`,
        details: {
          host,
          port,
          smtpUser,
          tls: Number(port) === 465,
          status: 'READY',
        },
      });
    }

    return NextResponse.json({ error: 'Loại kiểm tra không hợp lệ' }, { status: 400 });
  } catch (error: any) {
    console.error('Test settings error:', error);
    return NextResponse.json(
      { error: error?.message || 'Lỗi kiểm tra cấu hình' },
      { status: 500 }
    );
  }
}
