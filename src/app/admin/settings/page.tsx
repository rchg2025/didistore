'use client';

import React, { useEffect, useState } from 'react';
import {
  Settings,
  Save,
  Check,
  QrCode,
  HardDrive,
  Mail,
  Zap,
  Store,
  AlertCircle,
  CheckCircle2,
  Lock,
  Eye,
  EyeOff,
  Copy,
  Database,
  RefreshCw,
  Server,
  Cloud,
  Sparkles,
} from 'lucide-react';
import { GoogleDriveConfig, SmtpConfig, StoreSetting } from '@/lib/types';

type ActiveTab = 'store' | 'database' | 'drive' | 'smtp';

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('store');
  const [settings, setSettings] = useState<StoreSetting | null>(null);
  const [loading, setLoading] = useState(true);

  // Form states for Store & VietQR
  const [storeName, setStoreName] = useState('');
  const [slogan, setSlogan] = useState('');
  const [hotline, setHotline] = useState('');
  const [address, setAddress] = useState('');
  const [openingHours, setOpeningHours] = useState('08:00 - 22:00');
  const [logoUrl, setLogoUrl] = useState('/logo.svg');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [bankName, setBankName] = useState('');
  const [bankCode, setBankCode] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankOwner, setBankOwner] = useState('');
  const [shippingFeeDefault, setShippingFeeDefault] = useState(20000);

  // Form states for Google Drive
  const [driveClientEmail, setDriveClientEmail] = useState('');
  const [drivePrivateKey, setDrivePrivateKey] = useState('');
  const [driveFolderId, setDriveFolderId] = useState('');

  // Form states for SMTP
  const [smtpHost, setSmtpHost] = useState('smtp.gmail.com');
  const [smtpPort, setSmtpPort] = useState(465);
  const [smtpSenderName, setSmtpSenderName] = useState('DiDi Store');
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpAppPassword, setSmtpAppPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Notification & Testing states
  const [saving, setSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // Database states
  const [dbInfo, setDbInfo] = useState<{
    provider: string;
    isPostgres: boolean;
    maskedUrl: string;
    storagePath: string;
    connectionTest?: { success: boolean; message: string; version?: string; count?: number };
    stats?: { products: number; categories: number; orders: number; users: number; inventoryReceipts: number; inventoryLogs: number };
  } | null>(null);
  const [dbLoading, setDbLoading] = useState(false);
  const [dbActionMsg, setDbActionMsg] = useState<{ success: boolean; message: string } | null>(null);

  const fetchDbStatus = async () => {
    setDbLoading(true);
    setDbActionMsg(null);
    try {
      const res = await fetch('/api/database');
      if (res.ok) {
        const data = await res.json();
        setDbInfo(data);
      }
    } catch (e) {
      console.error('Error fetching database status:', e);
    } finally {
      setDbLoading(false);
    }
  };

  const handleTestPostgres = async () => {
    setTesting(true);
    setDbActionMsg(null);
    try {
      const res = await fetch('/api/database', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test' }),
      });
      const data = await res.json();
      setDbActionMsg({
        success: data.success,
        message: data.message + (data.version ? ` (${data.version})` : ''),
      });
      fetchDbStatus();
    } catch {
      setDbActionMsg({ success: false, message: 'Lỗi khi kiểm tra kết nối PostgreSQL' });
    } finally {
      setTesting(false);
    }
  };

  const handleMigrateToPostgres = async () => {
    if (!confirm('Bạn có chắc muốn đẩy toàn bộ dữ liệu hiện tại lên PostgreSQL?')) return;
    setSaving(true);
    setDbActionMsg(null);
    try {
      const res = await fetch('/api/database', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'migrate_to_postgres' }),
      });
      const data = await res.json();
      setDbActionMsg({
        success: data.success,
        message: data.message,
      });
      fetchDbStatus();
    } catch {
      setDbActionMsg({ success: false, message: 'Lỗi khi đồng bộ dữ liệu lên PostgreSQL' });
    } finally {
      setSaving(false);
    }
  };

  // Sync Data states
  const [syncingDrive, setSyncingDrive] = useState(false);
  const [syncResult, setSyncResult] = useState<{ success: boolean; message: string; url?: string } | null>(null);

  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch(`/api/settings?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const data: StoreSetting = await res.json();
          setSettings(data);

          // Populate Store
          setStoreName(data.storeName || 'DiDi Store');
          setSlogan(data.slogan || '');
          setHotline(data.hotline || '');
          setAddress(data.address || '');
          setOpeningHours(data.openingHours || '08:00 - 22:00');
          setLogoUrl(data.logoUrl || '/logo.svg');
          setBankName(data.bankName || 'MB Bank (Ngân hàng Quân Đội)');
          setBankCode(data.bankCode || 'MB');
          setBankAccount(data.bankAccount || '0988123456');
          setBankOwner(data.bankOwner || 'DIDISTORE VN');
          setShippingFeeDefault(data.shippingFeeDefault ?? 20000);

          // Populate Google Drive
          if (data.googleDrive) {
            setDriveClientEmail(data.googleDrive.clientEmail || '');
            setDrivePrivateKey(data.googleDrive.privateKey || '');
            setDriveFolderId(data.googleDrive.folderId || '');
          }

          // Populate SMTP
          if (data.smtp) {
            setSmtpHost(data.smtp.host || 'smtp.gmail.com');
            setSmtpPort(data.smtp.port || 465);
            setSmtpSenderName(data.smtp.senderName || 'DiDi Store');
            setSmtpUser(data.smtp.user || '');
            setSmtpAppPassword(data.smtp.appPassword || '');
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadSettings();
  }, []);

  // When user pastes text into Private Key, if it's a JSON file, auto-extract client_email!
  const handlePrivateKeyChange = (val: string) => {
    setDrivePrivateKey(val);
    try {
      const parsed = JSON.parse(val);
      if (parsed.client_email && !driveClientEmail) {
        setDriveClientEmail(parsed.client_email);
      }
    } catch {
      // not JSON yet, ignore
    }
  };

  const showSuccessBanner = (msg: string) => {
    setSaveSuccessMsg(msg);
    setTimeout(() => setSaveSuccessMsg(''), 3000);
  };

  // 1. Save Store & VietQR
  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTestResult(null);

    try {
      const payload: Partial<StoreSetting> = {
        storeName,
        slogan,
        hotline,
        address,
        openingHours,
        logoUrl,
        bankName,
        bankCode: bankCode.toUpperCase(),
        bankAccount,
        bankOwner: bankOwner.toUpperCase(),
        shippingFeeDefault: Number(shippingFeeDefault),
      };

      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error('Không thể lưu cài đặt cửa hàng');
      const updated = await res.json();
      setSettings(updated);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('didi_settings_updated'));
      }
      showSuccessBanner('Đã lưu thông tin Cửa hàng, Logo & VietQR thành công!');
    } catch (err: any) {
      alert(err.message || 'Lỗi khi lưu');
    } finally {
      setSaving(false);
    }
  };

  // Upload Logo handler
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.url || data.directLink) {
        const newUrl = data.url || data.directLink;
        setLogoUrl(newUrl);
        showSuccessBanner('Đã tải ảnh logo lên thành công!');
      } else {
        throw new Error(data.error || 'Lỗi khi tải ảnh logo');
      }
    } catch (err: any) {
      alert(err.message || 'Lỗi khi tải logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  // 2. Save Google Team Drive
  const handleSaveDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTestResult(null);

    try {
      const googleDrive: GoogleDriveConfig = {
        clientEmail: driveClientEmail.trim(),
        privateKey: drivePrivateKey.trim(),
        folderId: driveFolderId.trim(),
      };

      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ googleDrive }),
      });

      if (!res.ok) throw new Error('Không thể lưu cấu hình Google Drive');
      showSuccessBanner('Đã lưu cấu hình Google Team Drive thành công!');
    } catch (err: any) {
      alert(err.message || 'Lỗi khi lưu Drive');
    } finally {
      setSaving(false);
    }
  };

  // 3. Save SMTP Gmail
  const handleSaveSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTestResult(null);

    try {
      const smtp: SmtpConfig = {
        host: smtpHost.trim(),
        port: Number(smtpPort),
        senderName: smtpSenderName.trim(),
        user: smtpUser.trim(),
        appPassword: smtpAppPassword.trim(),
      };

      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ smtp }),
      });

      if (!res.ok) throw new Error('Không thể lưu cấu hình SMTP');
      const updated = await res.json();
      setSettings(updated);
      if (updated.smtp) {
        setSmtpHost(updated.smtp.host || 'smtp.gmail.com');
        setSmtpPort(updated.smtp.port || 465);
        setSmtpSenderName(updated.smtp.senderName || 'DiDi Store');
        setSmtpUser(updated.smtp.user || '');
        setSmtpAppPassword(updated.smtp.appPassword || '');
      }
      showSuccessBanner('Đã lưu cấu hình SMTP Gmail thành công!');
    } catch (err: any) {
      alert(err.message || 'Lỗi khi lưu SMTP');
    } finally {
      setSaving(false);
    }
  };

  // Test Drive Connection
  const handleTestDrive = async () => {
    setTesting(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/settings/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'drive',
          data: {
            clientEmail: driveClientEmail.trim(),
            privateKey: drivePrivateKey.trim(),
            folderId: driveFolderId.trim(),
          },
        }),
      });

      const data = await res.json();
      setTestResult({
        success: res.ok && data.success,
        message: data.message || (res.ok ? 'Kiểm tra thành công!' : 'Kiểm tra thất bại'),
      });
    } catch (e) {
      setTestResult({
        success: false,
        message: 'Lỗi khi kết nối đến dịch vụ kiểm tra',
      });
    } finally {
      setTesting(false);
    }
  };

  // Sync entire web database to Google Drive
  const handleSyncData = async () => {
    setSyncingDrive(true);
    setSyncResult(null);

    try {
      const res = await fetch('/api/drive/sync', { method: 'POST' });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Đồng bộ dữ liệu thất bại');
      }

      setSyncResult({
        success: true,
        message: data.message,
        url: data.url,
      });
    } catch (err: any) {
      setSyncResult({
        success: false,
        message: err.message || 'Lỗi khi đồng bộ dữ liệu lên Google Drive',
      });
    } finally {
      setSyncingDrive(false);
    }
  };

  // Test SMTP Connection
  const handleTestSmtp = async () => {
    setTesting(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/settings/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'smtp',
          data: {
            host: smtpHost.trim(),
            port: Number(smtpPort),
            senderName: smtpSenderName.trim(),
            user: smtpUser.trim(),
            appPassword: smtpAppPassword.trim(),
          },
        }),
      });

      const data = await res.json();
      setTestResult({
        success: res.ok && data.success,
        message: data.message || (res.ok ? 'Kiểm tra thành công!' : 'Kiểm tra thất bại'),
      });
    } catch (e) {
      setTestResult({
        success: false,
        message: 'Lỗi khi kết nối đến dịch vụ kiểm tra',
      });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-xs text-slate-400">Đang tải cài đặt hệ thống...</div>;
  }

  return (
    <div className="space-y-6 w-full">
      {/* Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
          <span>Cài Đặt Hệ Thống & Cấu Hình Tích Hợp</span>
          <span className="text-[10px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-full">
            Admin Only
          </span>
        </h1>
        <p className="text-xs text-slate-500">
          Quản lý cấu hình cửa hàng, tài khoản thanh toán VietQR, Google Team Drive lưu trữ và SMTP gửi thư tự động
        </p>
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto no-scrollbar whitespace-nowrap">
        <button
          type="button"
          onClick={() => {
            setActiveTab('store');
            setTestResult(null);
          }}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center gap-2 ${
            activeTab === 'store'
              ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Store className="w-4 h-4" />
          <span>Cửa Hàng & VietQR</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('database');
            setTestResult(null);
            fetchDbStatus();
          }}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center gap-2 ${
            activeTab === 'database'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Cơ Sở Dữ Liệu (PostgreSQL)</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('drive');
            setTestResult(null);
          }}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center gap-2 ${
            activeTab === 'drive'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <HardDrive className="w-4 h-4" />
          <span>Google Team Drive (Upload file)</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('smtp');
            setTestResult(null);
          }}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center gap-2 ${
            activeTab === 'smtp'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Mail className="w-4 h-4" />
          <span>SMTP Gmail (Gửi thư)</span>
        </button>
      </div>

      {/* Notification Toast Banner */}
      {saveSuccessMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5 shadow-sm animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-bold">{saveSuccessMsg}</span>
        </div>
      )}

      {/* Test Connection Result Alert */}
      {testResult && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center justify-between gap-3 shadow-sm animate-in fade-in ${
            testResult.success
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {testResult.success ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <div>
              <p className="font-bold">{testResult.success ? 'Kiểm tra thành công!' : 'Kiểm tra thất bại'}</p>
              <p className="text-[11px] opacity-90 mt-0.5">{testResult.message}</p>
            </div>
          </div>
          <button
            onClick={() => setTestResult(null)}
            className="text-[11px] text-slate-400 hover:text-slate-600 underline font-semibold"
          >
            Đóng
          </button>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 1: CỬA HÀNG & VIETQR */}
      {/* ============================================================== */}
      {activeTab === 'store' && (
        <form onSubmit={handleSaveStore} className="space-y-6 animate-in fade-in duration-150">
          {/* Thông tin Cửa Hàng */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-900 border-b pb-2 flex items-center gap-2">
              <Store className="w-4 h-4 text-orange-500" />
              <span>1. Thông Tin Cửa Hàng & Liên Hệ</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Tên cửa hàng *</label>
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Hotline / Zalo *</label>
                <input
                  type="text"
                  required
                  value={hotline}
                  onChange={(e) => setHotline(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Địa chỉ cửa hàng *</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Slogan ngắn</label>
                <input
                  type="text"
                  value={slogan}
                  onChange={(e) => setSlogan(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Giờ mở cửa / Phục vụ</label>
                <input
                  type="text"
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  placeholder="08:00 - 22:00"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Phí vận chuyển mặc định (VND)</label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={shippingFeeDefault}
                  onChange={(e) => setShippingFeeDefault(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              {/* Logo Cửa Hàng */}
              <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                <label className="block font-bold text-slate-700 mb-2">Logo Cửa Hàng & Menu Trang Quản Trị</label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center p-1.5 border border-orange-200 overflow-hidden shadow-sm shrink-0">
                    {logoUrl ? (
                      <img src={logoUrl} alt="Logo Preview" className="w-full h-full object-contain" />
                    ) : (
                      <Sparkles className="w-8 h-8 text-white" />
                    )}
                  </div>
                  <div className="flex-1 w-full min-w-0 space-y-2">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        value={logoUrl}
                        onChange={(e) => setLogoUrl(e.target.value)}
                        placeholder="/logo.svg hoặc URL hình ảnh"
                        className="flex-1 min-w-0 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                      />
                      <label className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold text-xs cursor-pointer transition shrink-0 flex items-center justify-center gap-1.5">
                        {uploadingLogo ? 'Đang tải...' : 'Tải ảnh lên'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoUpload}
                          disabled={uploadingLogo}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[10px]">
                      <span className="text-slate-500">Gợi ý chọn nhanh:</span>
                      <button
                        type="button"
                        onClick={() => setLogoUrl('/logo.svg')}
                        className={`px-2 py-0.5 rounded-md font-semibold border transition ${
                          logoUrl === '/logo.svg' ? 'bg-orange-100 border-orange-300 text-orange-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        Logo SVG Chuẩn (/logo.svg)
                      </button>
                      <button
                        type="button"
                        onClick={() => setLogoUrl('/logo.png')}
                        className={`px-2 py-0.5 rounded-md font-semibold border transition ${
                          logoUrl === '/logo.png' ? 'bg-orange-100 border-orange-300 text-orange-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        Logo PNG HD (/logo.png)
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Cấu Hình Tài Khoản Ngân Hàng VietQR */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-900 border-b pb-2 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-orange-500" />
              <span>2. Cấu Hình Tài Khoản Ngân Hàng VietQR (Tự Động Tạo Mã QR)</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Tên ngân hàng *</label>
                <input
                  type="text"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="MB Bank, Vietcombank, Techcombank..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Mã ngân hàng VietQR *</label>
                <input
                  type="text"
                  required
                  value={bankCode}
                  onChange={(e) => setBankCode(e.target.value)}
                  placeholder="MB, VCB, ICB, TCB, VPB..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono uppercase"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Số tài khoản ngân hàng *</label>
                <input
                  type="text"
                  required
                  value={bankAccount}
                  onChange={(e) => setBankAccount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Tên chủ tài khoản (In hoa không dấu) *</label>
                <input
                  type="text"
                  required
                  value={bankOwner}
                  onChange={(e) => setBankOwner(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl uppercase font-bold"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Đang lưu...' : 'Lưu Cấu Hình Cửa Hàng'}</span>
            </button>
          </div>
        </form>
      )}

      {/* ============================================================== */}
      {/* TAB 2: CẤU HÌNH GOOGLE TEAM DRIVE (UPLOAD FILE)               */}
      {/* ============================================================== */}
      {activeTab === 'drive' && (
        <form onSubmit={handleSaveDrive} className="space-y-6 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            {/* Header like in Screenshot 1 */}
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span className="text-blue-600">▲</span>
                <span>Cấu hình Google Team Drive (Upload file)</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Nhập thông tin Service Account và Folder ID để hệ thống có thể upload và chia sẻ file tài liệu lên Google Drive.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              {/* Client Email */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Client Email (Email Service Account)
                </label>
                <input
                  type="email"
                  required
                  value={driveClientEmail}
                  onChange={(e) => setDriveClientEmail(e.target.value)}
                  placeholder="cdsupload@chuyendoiso-1698983984903.iam.gserviceaccount.com"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              {/* Private Key */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">
                    Private Key (Có thể copy toàn bộ nội dung file JSON vào đây)
                  </label>
                  <span className="text-[11px] text-slate-400">Hỗ trợ dán trực tiếp file JSON Service Account</span>
                </div>
                <textarea
                  rows={10}
                  required
                  value={drivePrivateKey}
                  onChange={(e) => handlePrivateKeyChange(e.target.value)}
                  placeholder={`{\n  "type": "service_account",\n  "project_id": "...",\n  "private_key": "-----BEGIN PRIVATE KEY-----\\n..."\n}`}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px] leading-relaxed text-slate-800 resize-y focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              {/* Folder ID */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Folder ID (Thư mục lưu trữ chính)
                </label>
                <input
                  type="text"
                  required
                  value={driveFolderId}
                  onChange={(e) => setDriveFolderId(e.target.value)}
                  placeholder="1XLdZmQxcGc5a1XxAybvv6VYJ2TVP_alp"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Buttons like in Screenshot 1 */}
            <div className="pt-2 flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Đang lưu...' : 'Lưu Drive'}</span>
              </button>

              <button
                type="button"
                disabled={testing}
                onClick={handleTestDrive}
                className="px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl border border-slate-300 transition flex items-center gap-2 shadow-xs active:scale-95"
              >
                <Zap className="w-4 h-4 text-blue-600 fill-blue-600" />
                <span>{testing ? 'Đang kiểm tra kết nối...' : 'Kiểm tra Drive'}</span>
              </button>
            </div>
          </div>

          {/* Quy Tắc Cấu Trúc Thư Mục & Đồng Bộ Dữ Liệu Web */}
          <div className="bg-white rounded-2xl border border-blue-200 p-6 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-blue-600" />
                  <span>Cấu Trúc Thư Mục & Đồng Bộ Dữ Liệu Web Lên Google Drive</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Hệ thống tự động tạo thư mục Năm/Tháng (<code className="font-bold text-blue-600">YYYY/MM/</code>) bên trong Folder ID chính trước khi tải ảnh lên, và cho phép đồng bộ toàn bộ cơ sở dữ liệu web (Sản phẩm, Đơn hàng, Danh mục) lên Drive.
                </p>
              </div>

              <button
                type="button"
                disabled={syncingDrive}
                onClick={handleSyncData}
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-2 shrink-0 active:scale-95"
              >
                <HardDrive className="w-4 h-4 text-blue-400" />
                <span>{syncingDrive ? 'Đang đồng bộ lên Drive...' : 'Đồng Bộ Toàn Bộ Dữ Liệu Web'}</span>
              </button>
            </div>

            {/* Folder Rule Explanation Pill */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 text-xs">
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/60 space-y-1">
                <span className="font-bold text-blue-900">📁 Quy tắc upload hình ảnh:</span>
                <p className="text-[11px] text-blue-800">
                  Folder chính &gt; <strong>{new Date().getFullYear()}</strong> &gt; <strong>{(new Date().getMonth() + 1).toString().padStart(2, '0')}</strong> &gt; [tệp hình ảnh]. Tự động phân quyền công khai và lấy link <code className="font-mono">https://lh3.googleusercontent.com/d/&#123;id&#125;</code> để hiển thị trực tiếp lên Web.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="font-bold text-slate-800">💾 Quy tắc đồng bộ cơ sở dữ liệu:</span>
                <p className="text-[11px] text-slate-600">
                  Folder chính &gt; <strong>backup</strong> &gt; <strong>{new Date().getFullYear()}</strong> &gt; <strong>{(new Date().getMonth() + 1).toString().padStart(2, '0')}</strong> &gt; [didistore_backup_*.json]. Lưu trữ an toàn toàn bộ dữ liệu cửa hàng.
                </p>
              </div>
            </div>

            {/* Sync Result Alert */}
            {syncResult && (
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                  syncResult.success
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <div className="flex items-center gap-2">
                  {syncResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{syncResult.message}</span>
                </div>
                {syncResult.url && (
                  <a
                    href={syncResult.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-blue-600 hover:underline shrink-0"
                  >
                    Xem trên Google Drive ↗
                  </a>
                )}
              </div>
            )}
          </div>
        </form>
      )}

      {/* ============================================================== */}
      {/* TAB 3: CẤU HÌNH SMTP GMAIL (GỬI THƯ THÔNG BÁO)                */}
      {/* ============================================================== */}
      {activeTab === 'smtp' && (
        <form onSubmit={handleSaveSmtp} className="space-y-6 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            {/* Header like in Screenshot 2 */}
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Mail className="w-4 h-4 text-blue-600" />
                <span>Cấu hình SMTP Gmail (Gửi thư thông báo)</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Sử dụng tài khoản Gmail và Mật khẩu ứng dụng (App Password) để hệ thống tự động gửi email xác thực OTP hoặc thông báo.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              {/* Row 1: Host and Port */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">SMTP Host</label>
                  <input
                    type="text"
                    required
                    value={smtpHost}
                    onChange={(e) => setSmtpHost(e.target.value)}
                    placeholder="smtp.gmail.com"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">SMTP Port</label>
                  <input
                    type="number"
                    required
                    value={smtpPort}
                    onChange={(e) => setSmtpPort(Number(e.target.value))}
                    placeholder="465"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Row 2: Sender Name and Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tên người gửi (Sender Name)
                  </label>
                  <input
                    type="text"
                    required
                    value={smtpSenderName}
                    onChange={(e) => setSmtpSenderName(e.target.value)}
                    placeholder="Hệ thống Soạn Giáo án điện tử"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Email gửi (SMTP User)
                  </label>
                  <input
                    type="email"
                    required
                    value={smtpUser}
                    onChange={(e) => setSmtpUser(e.target.value)}
                    placeholder="chuyendoiso@nsgpc.edu.vn"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Row 3: App Password */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Mật khẩu ứng dụng (App Password)
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={smtpAppPassword}
                    onChange={(e) => setSmtpAppPassword(e.target.value)}
                    placeholder="••••••••••••••••"
                    className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 tracking-wider"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                    title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Mật khẩu ứng dụng 16 ký tự được tạo trong phần Bảo mật tài khoản Google (2-Step Verification &gt; App passwords).
                </p>
              </div>
            </div>

            {/* Buttons like in Screenshot 2 */}
            <div className="pt-2 flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Đang lưu...' : 'Lưu SMTP'}</span>
              </button>

              <button
                type="button"
                disabled={testing}
                onClick={handleTestSmtp}
                className="px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl border border-slate-300 transition flex items-center gap-2 shadow-xs active:scale-95"
              >
                <Zap className="w-4 h-4 text-blue-600 fill-blue-600" />
                <span>{testing ? 'Đang kiểm tra SMTP...' : 'Kiểm tra SMTP'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 4: DATABASE POSTGRESQL */}
      {activeTab === 'database' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          {/* Header */}
          <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                <Database className="w-5 h-5 text-emerald-600" />
                <span>Trạng Thái Cơ Sở Dữ Liệu PostgreSQL</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Quản lý kết nối cơ sở dữ liệu đám mây PostgreSQL (Vercel Postgres, Neon, Supabase)
              </p>
            </div>

            <button
              type="button"
              onClick={fetchDbStatus}
              disabled={dbLoading}
              className="self-start sm:self-auto px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${dbLoading ? 'animate-spin' : ''}`} />
              <span>Làm mới trạng thái</span>
            </button>
          </div>

          {/* Action alert message */}
          {dbActionMsg && (
            <div
              className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center gap-2.5 animate-in fade-in ${
                dbActionMsg.success
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {dbActionMsg.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{dbActionMsg.message}</span>
            </div>
          )}

          {/* Connection Status Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Status overview */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Trạng thái lưu trữ</span>
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center text-white font-bold shadow-md ${
                    dbInfo?.isPostgres ? 'bg-emerald-600 shadow-emerald-500/20' : 'bg-amber-500 shadow-amber-500/20'
                  }`}
                >
                  {dbInfo?.isPostgres ? <Cloud className="w-5 h-5" /> : <Server className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900">
                    {dbInfo?.isPostgres ? 'PostgreSQL Cloud Database' : 'Local / Ephemeral File Store'}
                  </h3>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      dbInfo?.isPostgres
                        ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {dbInfo?.isPostgres ? '🟢 Đã kết nối PostgreSQL' : '🟡 Chế độ dự phòng (/tmp store)'}
                  </span>
                </div>
              </div>

              {dbInfo?.isPostgres ? (
                <div className="text-xs space-y-1 text-slate-600 pt-2 border-t border-slate-200">
                  <p>
                    <span className="font-bold">Connection URL:</span>{' '}
                    <code className="bg-slate-200 px-1.5 py-0.5 rounded text-[11px] font-mono">
                      {dbInfo.maskedUrl}
                    </code>
                  </p>
                  <p className="text-[11px] text-emerald-600 font-semibold">
                    ✓ Mọi thay đổi về sản phẩm, đơn hàng, kho và cài đặt được lưu trữ vĩnh viễn trên đám mây PostgreSQL.
                  </p>
                </div>
              ) : (
                <div className="text-xs space-y-1 text-slate-600 pt-2 border-t border-slate-200">
                  <p>
                    <span className="font-bold">Đường dẫn tệp:</span>{' '}
                    <code className="bg-slate-200 px-1.5 py-0.5 rounded text-[11px] font-mono">
                      {dbInfo?.storagePath || '/tmp/didistore/store.json'}
                    </code>
                  </p>
                  <p className="text-[11px] text-amber-700">
                    ℹ️ Để dữ liệu tồn tại vĩnh viễn không bị reset khi redeploy, hãy cấu hình <strong>DATABASE_URL</strong> trên Vercel.
                  </p>
                </div>
              )}
            </div>

            {/* Current Data Record Counts */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Thống kê bản ghi hiện có</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-center">
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <p className="text-lg font-black text-orange-600">{dbInfo?.stats?.products ?? '...'}</p>
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Sản phẩm</p>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <p className="text-lg font-black text-blue-600">{dbInfo?.stats?.categories ?? '...'}</p>
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Danh mục</p>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <p className="text-lg font-black text-emerald-600">{dbInfo?.stats?.orders ?? '...'}</p>
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Đơn hàng</p>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <p className="text-lg font-black text-purple-600">{dbInfo?.stats?.inventoryReceipts ?? '...'}</p>
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Phiếu nhập</p>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <p className="text-lg font-black text-indigo-600">{dbInfo?.stats?.inventoryLogs ?? '...'}</p>
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Lịch sử kho</p>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <p className="text-lg font-black text-slate-800">{dbInfo?.stats?.users ?? '...'}</p>
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Tài khoản</p>
                </div>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={testing}
              onClick={handleTestPostgres}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2 active:scale-95"
            >
              <Zap className="w-4 h-4 fill-white" />
              <span>{testing ? 'Đang kiểm tra kết nối...' : 'Kiểm Tra Kết Nối PostgreSQL'}</span>
            </button>

            {dbInfo?.isPostgres && (
              <button
                type="button"
                disabled={saving}
                onClick={handleMigrateToPostgres}
                className="px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs rounded-xl border border-slate-300 shadow-xs transition flex items-center gap-2 active:scale-95"
              >
                <Cloud className="w-4 h-4 text-emerald-600" />
                <span>{saving ? 'Đang đồng bộ...' : 'Đẩy Toàn Bộ Dữ Liệu Lên PostgreSQL'}</span>
              </button>
            )}
          </div>

          {/* Step-by-step setup guide for user */}
          <div className="p-5 rounded-2xl bg-amber-50/60 border border-amber-200 text-xs text-amber-900 space-y-2.5">
            <h4 className="font-black text-sm text-amber-950 flex items-center gap-2">
              <span>💡 Hướng Dẫn Kích Hoạt PostgreSQL Miễn Phí Trên Vercel (3 Bước):</span>
            </h4>
            <ol className="list-decimal list-inside space-y-1.5 leading-relaxed pl-1">
              <li>
                Truy cập <strong>Vercel Dashboard</strong> &gt; Chọn dự án <strong>didistore</strong> &gt; Vào tab <strong>Storage</strong>.
              </li>
              <li>
                Nhấn <strong>Create Database</strong> &gt; Chọn <strong>Postgres</strong> (miễn phí của Neon/Vercel) và đặt tên cho database.
              </li>
              <li>
                Nhấn <strong>Connect to Project</strong>. Vercel sẽ tự động cấp biến <code>POSTGRES_URL</code> vào hệ thống. DiDi Store sẽ tự động khởi tạo bảng và đồng bộ dữ liệu ngay lập tức!
              </li>
            </ol>
            <p className="text-[11px] text-amber-800 pt-1">
              * Ngoài ra, bạn cũng có thể sử dụng bất kỳ database PostgreSQL miễn phí nào khác (như <strong>Supabase</strong>, <strong>Neon.tech</strong>, <strong>Render</strong>) bằng cách thêm biến môi trường <code>DATABASE_URL=postgresql://...</code> trong phần <em>Settings &gt; Environment Variables</em> của Vercel.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
