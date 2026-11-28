import { google } from 'googleapis';
import { db } from './db';
import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';

export interface UploadResult {
  fileId: string;
  name: string;
  url: string;
  directLink: string;
  folderPath: string;
  size?: number;
  mimeType?: string;
  source: 'google_drive' | 'local_fallback';
}

/**
 * Parses and normalizes Google Drive credentials
 */
export async function getDriveCredentials() {
  const settings = await db.getSettings();
  const driveConfig = settings.googleDrive;
  if (!driveConfig) return null;

  let clientEmail = driveConfig.clientEmail?.trim();
  let privateKey = driveConfig.privateKey?.trim();
  const folderId = driveConfig.folderId?.trim();

  // If the user pasted the entire Service Account JSON into privateKey
  if (privateKey?.startsWith('{')) {
    try {
      const parsed = JSON.parse(privateKey);
      if (parsed.client_email) clientEmail = parsed.client_email;
      if (parsed.private_key) privateKey = parsed.private_key;
    } catch (e) {
      // not JSON, keep as is
    }
  }

  if (!clientEmail || !privateKey || !folderId) {
    return null;
  }

  // Normalize private key line breaks
  privateKey = privateKey.replace(/\\n/g, '\n');

  return { clientEmail, privateKey, folderId };
}

/**
 * Returns authenticated Google Drive v3 client
 */
export function getDriveClient(creds?: { clientEmail: string; privateKey: string } | null) {
  const credentials = creds || {
    clientEmail: db.getSettingsSync().googleDrive?.clientEmail || '',
    privateKey: (db.getSettingsSync().googleDrive?.privateKey || '').replace(/\\n/g, '\n'),
  };
  if (!credentials.clientEmail || !credentials.privateKey) {
    throw new Error('Chưa cấu hình tài khoản Google Drive Service Account');
  }

  const auth = new google.auth.JWT({
    email: credentials.clientEmail,
    key: credentials.privateKey,
    scopes: ['https://www.googleapis.com/auth/drive'],
  });

  return google.drive({ version: 'v3', auth });
}

/**
 * Checks or creates a folder within a parent folder (supports Team Drive)
 */
export async function getOrCreateFolder(drive: any, parentId: string, folderName: string): Promise<string> {
  const q = `'${parentId}' in parents and name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;

  const searchRes = await drive.files.list({
    q,
    fields: 'files(id, name)',
    spaces: 'drive',
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });

  const existing = searchRes.data.files;
  if (existing && existing.length > 0) {
    return existing[0].id!;
  }

  // Create folder
  const createRes = await drive.files.create({
    requestBody: {
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    },
    fields: 'id, name',
    supportsAllDrives: true,
  });

  return createRes.data.id!;
}

/**
 * Resolves or creates nested YYYY/MM subfolders inside rootFolderId
 */
export async function getYearMonthFolder(drive: any, rootFolderId: string): Promise<{ folderId: string; folderPath: string }> {
  const now = new Date();
  const year = now.getFullYear().toString();
  const month = (now.getMonth() + 1).toString().padStart(2, '0');

  // 1. Get or create Year folder
  const yearFolderId = await getOrCreateFolder(drive, rootFolderId, year);

  // 2. Get or create Month folder inside Year folder
  const monthFolderId = await getOrCreateFolder(drive, yearFolderId, month);

  return {
    folderId: monthFolderId,
    folderPath: `${year}/${month}`,
  };
}

/**
 * Uploads a buffer directly into Google Team Drive with YYYY/MM structure
 */
export async function uploadFileToGoogleDrive(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<UploadResult> {
  const creds = await getDriveCredentials();
  const now = new Date();
  const year = now.getFullYear().toString();
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const folderPath = `${year}/${month}`;

  // Sanitize filename
  const cleanName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

  // Attempt upload to Google Team Drive
  if (creds) {
    try {
      const drive = getDriveClient(creds);

      // Locate or create YYYY/MM folder
      const { folderId: targetFolderId } = await getYearMonthFolder(drive, creds.folderId);

      // Convert buffer to readable stream
      const stream = new Readable();
      stream.push(buffer);
      stream.push(null);

      // Upload file
      const uploadRes = await drive.files.create({
        requestBody: {
          name: cleanName,
          parents: [targetFolderId],
        },
        media: {
          mimeType,
          body: stream,
        },
        fields: 'id, name, webViewLink, webContentLink, size',
        supportsAllDrives: true,
      });

      const fileId = uploadRes.data.id!;

      // Make file publicly readable for direct web display
      try {
        await drive.permissions.create({
          fileId,
          requestBody: {
            role: 'reader',
            type: 'anyone',
          },
          supportsAllDrives: true,
        });
      } catch (permError) {
        console.warn('Warning: could not set public permission on Drive file:', permError);
      }

      // Direct image display URL via Google Drive CDN
      const directUrl = `https://lh3.googleusercontent.com/d/${fileId}`;

      return {
        fileId,
        name: cleanName,
        url: directUrl,
        directLink: directUrl,
        folderPath,
        size: buffer.length,
        mimeType,
        source: 'google_drive',
      };
    } catch (driveError: any) {
      console.error('Google Drive upload failed, falling back to local file storage:', driveError?.message);
    }
  }

  // Fallback to local uploads if Drive is not configured or in case of network issue
  const localDir = process.env.VERCEL
    ? path.join('/tmp', 'uploads', year, month)
    : path.join(process.cwd(), 'public', 'uploads', year, month);
  if (!fs.existsSync(localDir)) {
    fs.mkdirSync(localDir, { recursive: true });
  }

  const localFilePath = path.join(localDir, cleanName);
  fs.writeFileSync(localFilePath, buffer);
  const localUrl = `/uploads/${year}/${month}/${cleanName}`;

  return {
    fileId: `local-${Date.now()}`,
    name: cleanName,
    url: localUrl,
    directLink: localUrl,
    folderPath,
    size: buffer.length,
    mimeType,
    source: 'local_fallback',
  };
}

/**
 * Backup entire web database and data to Google Team Drive under backup/YYYY/MM/
 */
export async function syncDatabaseToGoogleDrive(): Promise<{
  success: boolean;
  fileId?: string;
  name?: string;
  folderPath: string;
  url?: string;
  message: string;
  totalRecords: {
    products: number;
    categories: number;
    orders: number;
    users: number;
  };
}> {
  const creds = await getDriveCredentials();
  const dbData = await db.getDb();
  const rawJson = JSON.stringify(dbData, null, 2);

  const totalRecords = {
    products: dbData.products?.length || 0,
    categories: dbData.categories?.length || 0,
    orders: dbData.orders?.length || 0,
    users: dbData.users?.length || 0,
  };

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFileName = `didistore_backup_${timestamp}.json`;
  const buffer = Buffer.from(rawJson, 'utf-8');

  const now = new Date();
  const year = now.getFullYear().toString();
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const folderPath = `backup/${year}/${month}`;

  if (!creds) {
    throw new Error('Chưa thiết lập cấu hình Google Team Drive để đồng bộ dữ liệu');
  }

  const drive = getDriveClient(creds);

  // 1. Get or create 'backup' folder
  const backupRootId = await getOrCreateFolder(drive, creds.folderId, 'backup');
  // 2. Get or create year folder
  const yearFolderId = await getOrCreateFolder(drive, backupRootId, year);
  // 3. Get or create month folder
  const monthFolderId = await getOrCreateFolder(drive, yearFolderId, month);

  // Convert buffer to stream
  const stream = new Readable();
  stream.push(buffer);
  stream.push(null);

  const res = await drive.files.create({
    requestBody: {
      name: backupFileName,
      parents: [monthFolderId],
    },
    media: {
      mimeType: 'application/json',
      body: stream,
    },
    fields: 'id, name, webViewLink',
    supportsAllDrives: true,
  });

  const fileId = res.data.id!;
  const webViewLink = res.data.webViewLink || `https://drive.google.com/file/d/${fileId}/view`;

  return {
    success: true,
    fileId,
    name: backupFileName,
    folderPath,
    url: webViewLink,
    message: `Đã đồng bộ toàn bộ dữ liệu web lên Google Drive (${totalRecords.products} sản phẩm, ${totalRecords.orders} đơn hàng, ${totalRecords.categories} danh mục) vào thư mục ${folderPath}`,
    totalRecords,
  };
}
