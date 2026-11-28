import { NextRequest, NextResponse } from 'next/server';
import { uploadFileToGoogleDrive } from '@/lib/drive';
import { getCurrentUserFromReq } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'Không tìm thấy tệp tải lên' }, { status: 400 });
    }

    // Validate mime type (images preferred, or documents/data)
    const mimeType = file.type || 'image/jpeg';
    const fileName = file.name || `image_${Date.now()}.jpg`;

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Upload to Google Team Drive with Year/Month structure
    const result = await uploadFileToGoogleDrive(buffer, fileName, mimeType);

    return NextResponse.json({
      success: true,
      url: result.url,
      directLink: result.directLink,
      fileId: result.fileId,
      name: result.name,
      folderPath: result.folderPath,
      size: result.size,
      source: result.source,
      message:
        result.source === 'google_drive'
          ? `Tải lên Google Drive thành công vào thư mục ${result.folderPath}!`
          : `Đã lưu tệp vào thư mục cục bộ ${result.folderPath} (Drive chưa sẵn sàng)`,
    });
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error?.message || 'Lỗi trong quá trình upload tệp' },
      { status: 500 }
    );
  }
}
