'use client';

import React, { useState, useRef } from 'react';
import Image from 'next/image';
import { UploadCloud, Check, AlertCircle, HardDrive, Link as LinkIcon, RefreshCw, X } from 'lucide-react';

interface DriveImageUploaderProps {
  currentImageUrl: string;
  onImageUploaded: (url: string, fileInfo?: any) => void;
  label?: string;
}

export default function DriveImageUploader({
  currentImageUrl,
  onImageUploaded,
  label = 'Hình ảnh sản phẩm',
}: DriveImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState('');
  const [driveInfo, setDriveInfo] = useState<{ folderPath?: string; source?: string } | null>(null);
  const [mode, setMode] = useState<'upload' | 'url'>('upload');
  const [customUrl, setCustomUrl] = useState(currentImageUrl);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadFile(file);
  };

  const uploadFile = async (file: File) => {
    setIsUploading(true);
    setErrorMsg('');
    setUploadProgress('Đang đồng bộ lên Google Team Drive (năm/tháng)...');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Lỗi khi tải ảnh lên Google Drive');
      }

      onImageUploaded(data.url, data);
      setCustomUrl(data.url);
      setDriveInfo({
        folderPath: data.folderPath,
        source: data.source,
      });
      setUploadProgress(`Đã lưu vào thư mục ${data.folderPath}`);
      setTimeout(() => setUploadProgress(''), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi khi tải ảnh lên');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      await uploadFile(file);
    }
  };

  return (
    <div className="space-y-2 text-xs min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <label className="font-bold text-slate-700 flex items-start sm:items-center gap-1.5 min-w-0">
          <HardDrive className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5 sm:mt-0" />
          <span className="leading-snug">{label}</span>
        </label>
        <div className="inline-flex items-center gap-1 text-[11px] shrink-0 self-start sm:self-auto bg-slate-100/90 p-0.5 rounded-lg border border-slate-200/80 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`px-2.5 py-1 rounded-md transition whitespace-nowrap ${
              mode === 'upload' ? 'bg-blue-600 text-white font-bold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tải tệp lên Drive
          </button>
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`px-2.5 py-1 rounded-md transition whitespace-nowrap ${
              mode === 'url' ? 'bg-blue-600 text-white font-bold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Dán link ảnh
          </button>
        </div>
      </div>

      {mode === 'upload' ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all ${
            isUploading
              ? 'border-blue-400 bg-blue-50/50'
              : 'border-slate-300 hover:border-blue-500 hover:bg-blue-50/20 bg-slate-50/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-col items-center justify-center space-y-2">
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shadow-xs">
              {isUploading ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <UploadCloud className="w-5 h-5" />
              )}
            </div>

            <div>
              <p className="font-bold text-slate-800">
                {isUploading ? 'Đang upload lên Google Drive...' : 'Bấm để chọn ảnh hoặc kéo thả vào đây'}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Tự động tạo thư mục Năm/Tháng (<code className="text-blue-600 font-bold">YYYY/MM</code>) và lấy link trực tiếp hiển thị lên Web
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-1">
          <div className="flex gap-2">
            <input
              type="url"
              value={customUrl}
              onChange={(e) => {
                setCustomUrl(e.target.value);
                onImageUploaded(e.target.value);
              }}
              placeholder="https://drive.google.com/... hoặc link ảnh bất kỳ"
              className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>
      )}

      {/* Progress or Success Message */}
      {uploadProgress && (
        <div className="p-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-[11px] flex items-center gap-1.5 animate-in fade-in">
          <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          <span>{uploadProgress}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center gap-1.5 animate-in fade-in">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Image Preview & Google Drive Badge */}
      {currentImageUrl && (
        <div className="p-2.5 rounded-xl bg-slate-100/80 border border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-white shrink-0 border border-slate-300">
              <img
                src={currentImageUrl}
                alt="Preview"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as any).src = 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=200';
                }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-slate-800 truncate text-[11px]">Ảnh đang chọn</p>
              <p className="font-mono text-[10px] text-slate-400 truncate">{currentImageUrl}</p>
              {currentImageUrl.includes('googleusercontent.com') || currentImageUrl.includes('drive.google.com') ? (
                <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded mt-0.5">
                  <Check className="w-2.5 h-2.5" /> Link Google Drive trực tiếp
                </span>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onImageUploaded('');
              setCustomUrl('');
            }}
            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 transition"
            title="Gỡ ảnh"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
