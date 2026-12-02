'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { Users, Plus, ShieldCheck, Edit2, Lock, CheckCircle2, XCircle, Search, RotateCcw, Trash2 } from 'lucide-react';
import { User, UserRole } from '@/lib/types';
import { ROLE_LABELS } from '@/lib/permissions';
import Pagination from '@/components/Pagination';
import SmartSelect from '@/components/SmartSelect';

export default function AdminStaffPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);

  // Bulk Selection & Delete
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [selectedStaffIds, setSelectedStaffIds] = useState<Set<string>>(new Set());
  const [bulkStaffDeleteModalOpen, setBulkStaffDeleteModalOpen] = useState(false);
  const [bulkStaffDeleting, setBulkStaffDeleting] = useState(false);

  const [formUsername, setFormUsername] = useState('');
  const [formFullName, setFormFullName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState<UserRole>('sales');
  const [formActive, setFormActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      if (res.ok) setUsers(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data?.user) setCurrentUser(data.user);
      })
      .catch(() => {});
  }, []);

  const isAdmin = currentUser?.role === 'admin';

  // Bulk Selection Helpers
  const toggleSelectStaff = (id: string) => {
    if (id === currentUser?.id) return;
    setSelectedStaffIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllStaffPage = () => {
    setSelectedStaffIds((prev) => {
      const next = new Set(prev);
      const selectablePageUsers = paginatedUsers.filter((u) => u.id !== currentUser?.id);
      const allPageSelected =
        selectablePageUsers.length > 0 && selectablePageUsers.every((u) => next.has(u.id));
      if (allPageSelected) {
        selectablePageUsers.forEach((u) => next.delete(u.id));
      } else {
        selectablePageUsers.forEach((u) => next.add(u.id));
      }
      return next;
    });
  };

  const selectAllFilteredStaff = () => {
    setSelectedStaffIds(new Set(filteredUsers.filter((u) => u.id !== currentUser?.id).map((u) => u.id)));
  };

  const clearStaffSelection = () => {
    setSelectedStaffIds(new Set());
  };

  const handleBulkDeleteStaff = async () => {
    if (selectedStaffIds.size === 0) return;
    setBulkStaffDeleting(true);
    try {
      const idsArray = Array.from(selectedStaffIds);
      const res = await fetch('/api/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: idsArray }),
      });
      const data = await res.json();
      if (res.ok) {
        setUsers((prev) => prev.filter((u) => !selectedStaffIds.has(u.id)));
        setSelectedStaffIds(new Set());
        setBulkStaffDeleteModalOpen(false);
      } else {
        alert(data.error || 'Lỗi khi xóa nhiều nhân viên');
      }
    } catch (e) {
      alert('Lỗi kết nối khi xóa nhân viên');
    } finally {
      setBulkStaffDeleting(false);
    }
  };

  const openAdd = () => {
    setEditingUser(null);
    setFormUsername('');
    setFormFullName('');
    setFormEmail('');
    setFormPhone('');
    setFormPassword('123456');
    setFormRole('sales');
    setFormActive(true);
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEdit = (u: User) => {
    setEditingUser(u);
    setFormUsername(u.username);
    setFormFullName(u.fullName);
    setFormEmail(u.email);
    setFormPhone(u.phone);
    setFormPassword('');
    setFormRole(u.role);
    setFormActive(u.active);
    setErrorMsg('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');

    try {
      const payload: any = {
        fullName: formFullName.trim(),
        email: formEmail.trim(),
        role: formRole,
        phone: formPhone.trim(),
        active: formActive,
      };

      if (formPassword) {
        payload.password = formPassword;
      }

      if (editingUser) {
        payload.id = editingUser.id;
        const res = await fetch('/api/users', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);

        // Update local session if editing self
        if (currentUser && currentUser.id === editingUser.id) {
          const updatedSelf = { ...currentUser, ...data };
          setCurrentUser(updatedSelf);
          localStorage.setItem('didi_user', JSON.stringify(updatedSelf));
          window.dispatchEvent(new CustomEvent('didi_auth_change'));
        }
      } else {
        payload.username = formUsername.trim();
        payload.password = formPassword || '123456';

        const res = await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
      }

      fetchUsers();
      setModalOpen(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi khi lưu nhân viên');
    } finally {
      setSaving(false);
    }
  };

  const toggleUserActive = async (u: User) => {
    if (u.role === 'admin' && u.active) {
      const activeAdmins = users.filter((x) => x.role === 'admin' && x.active);
      if (activeAdmins.length <= 1) {
        alert('Hệ thống phải có ít nhất 1 Quản trị viên (Admin) đang hoạt động!');
        return;
      }
    }

    try {
      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: u.id, active: !u.active }),
      });
      if (res.ok) fetchUsers();
    } catch (e) {
      alert('Lỗi thao tác');
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [search, roleFilter, statusFilter]);

  const isFiltered = search.trim() !== '' || roleFilter !== 'all' || statusFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setRoleFilter('all');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  const roleOptions = [
    { value: 'all', label: 'Tất cả vai trò', icon: '👥' },
    { value: 'admin', label: 'Quản trị viên (Admin)', icon: '👑', badge: 'Toàn quyền' },
    { value: 'manager', label: 'Quản lý kho & đơn (Manager)', icon: '🛡️', badge: 'Kho & Đơn' },
    { value: 'sales', label: 'Nhân viên bán hàng (Sales)', icon: '🏷️', badge: 'POS' },
  ];

  const userStatusOptions = [
    { value: 'all', label: 'Tất cả trạng thái', icon: '📋' },
    { value: 'active', label: 'Đang hoạt động', icon: '🟢' },
    { value: 'locked', label: 'Đã bị khóa', icon: '🔴' },
  ];

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter === 'active' && !u.active) return false;
      if (statusFilter === 'locked' && u.active) return false;

      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const matchName = u.fullName.toLowerCase().includes(q);
        const matchUser = u.username.toLowerCase().includes(q);
        const matchEmail = u.email.toLowerCase().includes(q);
        const matchPhone = u.phone?.toLowerCase().includes(q);
        if (!matchName && !matchUser && !matchEmail && !matchPhone) return false;
      }
      return true;
    });
  }, [users, search, roleFilter, statusFilter]);

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  return (
    <div className="space-y-5 w-full">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
            <span>Quản Lý Nhân Viên & Phân Quyền</span>
            <span className="text-[10px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-full">
              Chỉ Dành Cho Admin
            </span>
          </h1>
          <p className="text-xs text-slate-500">
            Quản lý danh sách nhân viên, gán vai trò (Admin, Manager, Bán hàng) và kích hoạt/khóa tài khoản
          </p>
        </div>

        <button
          onClick={openAdd}
          className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm Nhân Viên Mới</span>
        </button>
      </div>

      {/* Smart 1-Line Responsive Control & Filter Bar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="relative min-w-[180px] sm:min-w-[240px] flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo họ tên, username, email, SĐT..."
              className="w-full pl-9 pr-7 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          <SmartSelect
            label="Vai trò"
            value={roleFilter}
            onChange={setRoleFilter}
            options={roleOptions}
            searchPlaceholder="Tìm vai trò..."
          />

          <SmartSelect
            label="Trạng thái"
            value={statusFilter}
            onChange={setStatusFilter}
            options={userStatusOptions}
            searchPlaceholder="Tìm trạng thái..."
          />

          {isFiltered && (
            <button
              onClick={resetFilters}
              title="Đặt lại tất cả bộ lọc"
              className="px-3 py-2 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition flex items-center gap-1 shrink-0 whitespace-nowrap active:scale-95"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Xóa lọc ({filteredUsers.length}/{users.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Staff table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden w-full">
        {/* Desktop Table View */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
              <tr>
                {isAdmin && (
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={
                        paginatedUsers.filter((u) => u.id !== currentUser?.id).length > 0 &&
                        paginatedUsers
                          .filter((u) => u.id !== currentUser?.id)
                          .every((u) => selectedStaffIds.has(u.id))
                      }
                      onChange={toggleSelectAllStaffPage}
                      className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 border-slate-300 cursor-pointer"
                      title="Chọn tất cả trang này"
                    />
                  </th>
                )}
                <th className="py-3 px-3 w-14 text-center">STT</th>
                <th className="py-3 px-4">Nhân viên</th>
                <th className="py-3 px-4">Tên đăng nhập</th>
                <th className="py-3 px-4">Số điện thoại</th>
                <th className="py-3 px-4">Nhóm quyền (Vai trò)</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedUsers.map((u, idx) => {
                const role = ROLE_LABELS[u.role];
                const stt = (currentPage - 1) * pageSize + idx + 1;
                const isSelected = selectedStaffIds.has(u.id);
                const isSelf = u.id === currentUser?.id;

                return (
                  <tr
                    key={u.id}
                    className={`transition ${isSelected ? 'bg-orange-50/70' : 'hover:bg-slate-50/80'}`}
                  >
                    {isAdmin && (
                      <td className="py-3 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={isSelf}
                          onChange={() => toggleSelectStaff(u.id)}
                          className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 border-slate-300 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                          title={isSelf ? 'Không thể chọn tài khoản của chính bạn' : undefined}
                        />
                      </td>
                    )}
                    <td className="py-3 px-3 text-center font-bold text-slate-400 font-mono text-[11px]">
                      {stt}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 font-bold flex items-center justify-center overflow-hidden shrink-0">
                          {u.avatar ? (
                            <img src={u.avatar} alt={u.fullName} className="w-full h-full object-cover" />
                          ) : (
                            u.fullName.charAt(0)
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 flex items-center gap-1.5">
                            <span>{u.fullName}</span>
                            {isSelf && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-orange-100 text-orange-700">
                                Bạn
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-700">{u.username}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">{u.phone || '-'}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${role?.color}`}>
                        {role?.label || u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => toggleUserActive(u)}
                        disabled={isSelf}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold transition disabled:opacity-50 ${
                          u.active
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-rose-100 hover:text-rose-800'
                            : 'bg-slate-200 text-slate-600 hover:bg-emerald-100 hover:text-emerald-800'
                        }`}
                        title={isSelf ? 'Không thể tự khóa tài khoản' : 'Bấm để đổi trạng thái khóa/mở'}
                      >
                        {u.active ? '● Hoạt động' : '○ Đã khóa'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => openEdit(u)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition inline-flex items-center gap-1"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Sửa quyền / Mật khẩu</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards View */}
        <div className="block sm:hidden divide-y divide-slate-100">
          {paginatedUsers.map((u, idx) => {
            const role = ROLE_LABELS[u.role];
            const stt = (currentPage - 1) * pageSize + idx + 1;
            const isSelected = selectedStaffIds.has(u.id);
            const isSelf = u.id === currentUser?.id;

            return (
              <div
                key={u.id}
                className={`p-4 space-y-3 transition ${isSelected ? 'bg-orange-50/70' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isAdmin && (
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={isSelf}
                        onChange={() => toggleSelectStaff(u.id)}
                        className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 border-slate-300 cursor-pointer shrink-0 disabled:opacity-30"
                      />
                    )}
                    <span className="text-[11px] font-bold font-mono text-slate-400 w-5 shrink-0">#{stt}</span>
                    <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-700 font-bold flex items-center justify-center overflow-hidden shrink-0">
                      {u.avatar ? (
                        <img src={u.avatar} alt={u.fullName} className="w-full h-full object-cover" />
                      ) : (
                        u.fullName.charAt(0)
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 text-sm truncate flex items-center gap-1.5">
                        <span>{u.fullName}</span>
                        {isSelf && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-orange-100 text-orange-700">
                            Bạn
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono truncate">{u.email}</p>
                    </div>
                  </div>
                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border shrink-0 ${role?.color}`}>
                    {role?.label || u.role}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl">
                  <div>
                    <span className="text-slate-400">Tài khoản: </span>
                    <span className="font-mono font-bold text-slate-800">{u.username}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">SĐT: </span>
                    <span className="font-mono text-slate-700">{u.phone || '-'}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    onClick={() => toggleUserActive(u)}
                    disabled={isSelf}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition disabled:opacity-50 ${
                      u.active
                        ? 'bg-emerald-100 text-emerald-800 hover:bg-rose-100 hover:text-rose-800'
                        : 'bg-slate-200 text-slate-600 hover:bg-emerald-100 hover:text-emerald-800'
                    }`}
                  >
                    {u.active ? '● Đang hoạt động' : '○ Đã khóa'}
                  </button>

                  <button
                    onClick={() => openEdit(u)}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition inline-flex items-center gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Sửa quyền / Mật khẩu</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pagination */}
        <Pagination
          currentPage={currentPage}
          totalItems={filteredUsers.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[20, 50, 100]}
        />
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="bg-slate-900 text-white px-4 py-3.5 sm:p-5 flex items-center justify-between shrink-0">
              <h3 className="font-bold text-sm truncate pr-2">
                {editingUser ? `Chỉnh Sửa Nhân Viên (${editingUser.username})` : 'Tạo Nhân Viên Mới'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-white shrink-0">✕</button>
            </div>

            <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0">
              <div className="p-4 sm:p-6 space-y-3 text-xs overflow-y-auto flex-1">
              {errorMsg && (
                <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 font-medium">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Họ và tên *</label>
                <input
                  type="text"
                  required
                  value={formFullName}
                  onChange={(e) => setFormFullName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tên đăng nhập {editingUser ? '(cố định)' : '*'}
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!!editingUser}
                    value={formUsername}
                    onChange={(e) => setFormUsername(e.target.value)}
                    placeholder="VD: nv_banhang"
                    className={`w-full px-3 py-2 border border-slate-200 rounded-xl font-mono ${
                      editingUser ? 'bg-slate-100 text-slate-500 cursor-not-allowed select-none' : 'bg-slate-50'
                    }`}
                    title={editingUser ? 'Tên đăng nhập không thể thay đổi sau khi tạo' : undefined}
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="email@didistore.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Số điện thoại</label>
                <input
                  type="tel"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {editingUser ? 'Đổi mật khẩu mới (bỏ trống nếu giữ nguyên)' : 'Mật khẩu *'}
                </label>
                <input
                  type="password"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  placeholder={editingUser ? '••••••' : 'Nhập mật khẩu...'}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nhóm quyền (Vai trò) *</label>
                <SmartSelect
                  value={formRole}
                  onChange={(val: any) => setFormRole(val as UserRole)}
                  options={[
                    { value: 'sales', label: 'Bán Hàng (Sales - POS, đơn hàng, kiểm kho)', icon: '🏷️' },
                    { value: 'manager', label: 'Quản Lý (Manager - Quản lý kho, đơn, báo cáo)', icon: '🛡️' },
                    { value: 'admin', label: 'Quản Trị Viên (Admin - Toàn quyền hệ thống)', icon: '👑' },
                  ]}
                  placeholder="Chọn vai trò"
                  searchPlaceholder="Tìm vai trò..."
                  className="w-full"
                  dropdownClassName="w-full min-w-[280px]"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="activeUserCheck"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="rounded text-orange-500"
                />
                <label htmlFor="activeUserCheck" className="font-bold text-slate-700">
                  Tài khoản đang hoạt động
                </label>
              </div>
              </div>

              <div className="px-4 py-3 sm:p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 shrink-0 text-xs">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-semibold rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-orange-500 text-white font-bold rounded-xl shadow"
                >
                  {saving ? 'Đang lưu...' : 'Lưu Thay Đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Bulk Action Bar for Staff */}
      {isAdmin && selectedStaffIds.size > 0 && (
        <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] sm:w-auto max-w-lg bg-slate-900 text-white px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-2xl shadow-2xl flex items-center justify-between sm:justify-start gap-2.5 sm:gap-4 border border-slate-700 animate-in slide-in-from-bottom-5 duration-200 text-xs">
          <span className="font-bold flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-orange-500 text-white flex items-center justify-center text-[10px]">
              {selectedStaffIds.size}
            </span>
            <span>Đã chọn {selectedStaffIds.size} nhân viên</span>
          </span>

          <div className="h-4 w-px bg-slate-700 hidden sm:block" />

          {selectedStaffIds.size < filteredUsers.filter((u) => u.id !== currentUser?.id).length && (
            <button
              type="button"
              onClick={selectAllFilteredStaff}
              className="text-orange-400 hover:text-orange-300 font-semibold underline underline-offset-2 hidden sm:inline"
            >
              Chọn tất cả ({filteredUsers.filter((u) => u.id !== currentUser?.id).length})
            </button>
          )}

          <button
            type="button"
            onClick={clearStaffSelection}
            className="text-slate-400 hover:text-white"
          >
            Bỏ chọn
          </button>

          <button
            type="button"
            onClick={() => setBulkStaffDeleteModalOpen(true)}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl flex items-center gap-1.5 shadow-sm active:scale-95 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa ({selectedStaffIds.size})</span>
          </button>
        </div>
      )}

      {/* Bulk Delete Staff Modal */}
      {bulkStaffDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-black text-slate-900">
                Xác Nhận Xóa {selectedStaffIds.size} Nhân Viên?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Bạn có chắc chắn muốn xóa vĩnh viễn <strong>{selectedStaffIds.size}</strong> tài khoản nhân viên đã chọn không?
              </p>
              <p className="text-[11px] text-rose-600 font-medium pt-1">
                ⚠️ Thao tác này dành riêng cho Admin và không thể hoàn tác!
              </p>
            </div>

            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBulkStaffDeleteModalOpen(false)}
                disabled={bulkStaffDeleting}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
              >
                Hủy Bỏ
              </button>
              <button
                type="button"
                onClick={handleBulkDeleteStaff}
                disabled={bulkStaffDeleting}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow transition flex items-center justify-center gap-1.5"
              >
                {bulkStaffDeleting ? 'Đang xóa...' : `Xóa ${selectedStaffIds.size} Tài Khoản`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
