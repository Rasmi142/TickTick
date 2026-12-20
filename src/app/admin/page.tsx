'use client';
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/services/api';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import {
  Users,
  UserCheck,
  UserX,
  UserPlus,
  Trash2,
  Power,
  Download,
  FileText,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Bell,
  HelpCircle,
  Edit2,
} from 'lucide-react';
import styles from '../tasks/Tasks.module.css';

interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  adminUsers: number;
  recentUsers: number;
  totalNotifications: number;
  openSupportCount: number;
}

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  isActive: boolean;
  avatarUrl?: string;
  createdAt: string;
}

export default function AdminPage() {
  const { user } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  // Pagination & Filtering
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const limit = 10;

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Create User Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', email: '', password: '', role: 'user' as 'user' | 'admin' });
  const [createError, setCreateError] = useState('');

  // Edit User Modal
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'user' as 'user' | 'admin', isActive: true, password: '' });
  const [editError, setEditError] = useState('');

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const fetchAdminData = async () => {
    try {
      const [statsRes, usersRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get(
          `/admin/users?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}&status=${statusFilter}&role=${roleFilter}`
        ),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data.data || []);
      setTotal(usersRes.data.total || 0);
    } catch (error) {
      console.error('Failed to fetch admin data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role !== 'admin') {
      router.push('/');
      return;
    }
    if (user?.role === 'admin') {
      fetchAdminData();
    }
  }, [user, router, page, search, statusFilter, roleFilter]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    try {
      await api.post('/admin/users', createForm);
      setIsCreateOpen(false);
      setCreateForm({ name: '', email: '', password: '', role: 'user' });
      showToast('Account created successfully.');
      fetchAdminData();
    } catch (err: any) {
      setCreateError(err?.response?.data?.message || 'Unable to create account.');
    }
  };

  const openEditModal = (u: AdminUser) => {
    setEditingUser(u);
    setEditError('');
    setEditForm({
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      password: '',
    });
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditError('');
    try {
      const payload: any = {
        name: editForm.name,
        email: editForm.email,
        role: editForm.role,
        isActive: editForm.isActive,
      };
      if (editForm.password.trim()) payload.password = editForm.password.trim();
      await api.put(`/admin/users/${editingUser._id}`, payload);
      setEditingUser(null);
      showToast('User account updated.');
      fetchAdminData();
    } catch (err: any) {
      setEditError(err?.response?.data?.message || 'Unable to update user account.');
    }
  };

  const toggleUserStatus = async (id: string) => {
    try {
      await api.put(`/admin/users/${id}/status`);
      showToast('Account status updated.');
      fetchAdminData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to update status.');
    }
  };

  const deleteUser = async (id: string) => {
    if (window.confirm('Delete this user account permanently?')) {
      try {
        await api.delete(`/admin/users/${id}`);
        showToast('User account deleted.');
        fetchAdminData();
      } catch (err: any) {
        showToast(err?.response?.data?.message || 'Failed to delete user.');
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (window.confirm(`Permanently delete ${selectedIds.length} selected account(s)?`)) {
      await api.post('/admin/users/bulk-delete', { userIds: selectedIds });
      setSelectedIds([]);
      showToast('Selected accounts deleted.');
      fetchAdminData();
    }
  };

  const handleBulkStatus = async (isActive: boolean) => {
    if (selectedIds.length === 0) return;
    await api.post('/admin/users/bulk-status', { userIds: selectedIds, isActive });
    setSelectedIds([]);
    showToast(`Selected accounts ${isActive ? 'activated' : 'suspended'}.`);
    fetchAdminData();
  };

  const handleExportCSV = () => {
    const csvRows = ['Name,Email,Role,Status,Joined'];
    users.forEach((u) => {
      csvRows.push(
        `"${u.name}","${u.email}",${u.role},${u.isActive ? 'Active' : 'Suspended'},${new Date(u.createdAt).toLocaleDateString()}`
      );
    });
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'TICKTICK_Users.csv';
    a.click();
  };

  const handleExportPDF = async () => {
    const html2canvas = (await import('html2canvas')).default;
    const { jsPDF } = await import('jspdf');

    const exportDiv = document.createElement('div');
    exportDiv.style.position = 'absolute';
    exportDiv.style.left = '-9999px';
    exportDiv.style.top = '-9999px';
    exportDiv.style.width = '1100px';
    exportDiv.style.background = '#fff';
    exportDiv.style.color = '#000';
    exportDiv.style.padding = '40px';
    exportDiv.style.fontFamily = 'sans-serif';

    let tableHTML = `
      <h1 style="color: #111; margin-bottom: 10px;">TICKTICK User Directory Report</h1>
      <p style="color: #666; margin-bottom: 24px;">Generated on ${new Date().toLocaleDateString()}</p>
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr style="background: #f1f5f9; color: #334155; text-align: left;">
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1;">Name</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1;">Email</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1;">Role</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1;">Status</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1;">Joined</th>
          </tr>
        </thead>
        <tbody>
    `;

    users.forEach((u, i) => {
      const bg = i % 2 === 0 ? '#ffffff' : '#f8fafc';
      const statusColor = u.isActive ? '#16a34a' : '#dc2626';
      tableHTML += `
        <tr style="background: ${bg};">
          <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">${u.name}</td>
          <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">${u.email}</td>
          <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; text-transform: uppercase;">${u.role}</td>
          <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; color: ${statusColor};">${u.isActive ? 'Active' : 'Suspended'}</td>
          <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">${new Date(u.createdAt).toLocaleDateString()}</td>
        </tr>
      `;
    });

    tableHTML += `</tbody></table>`;
    exportDiv.innerHTML = tableHTML;
    document.body.appendChild(exportDiv);

    const canvas = await html2canvas(exportDiv, { scale: 2 });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save('TICKTICK_Users_Report.pdf');
    document.body.removeChild(exportDiv);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === users.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(users.filter((u) => u._id !== user?.id).map((u) => u._id));
    }
  };

  const toggleSelectUser = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  if (!user || user.role !== 'admin') return null;

  return (
    <div className={styles.container}>
      <header className={styles.header} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="text-gradient">Admin Console</h1>
          <p className={styles.subtitle}>User account administration, access control, support tickets, and system alerts.</p>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '6px 14px', borderRadius: '20px', fontSize: '0.84rem', fontWeight: 600, marginTop: '8px' }}>
            <ShieldCheck size={16} /> User-Only Governance: Personal tasks, categories, and private notes remain hidden
          </div>
        </div>

        <button
          onClick={() => {
            setCreateError('');
            setIsCreateOpen(true);
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'var(--sidebar-yellow)',
            color: '#111',
            border: 'none',
            padding: '11px 18px',
            borderRadius: '12px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <UserPlus size={18} /> Add Account
        </button>
      </header>

      {feedback && (
        <div style={{ marginBottom: '20px', padding: '12px 16px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(16, 185, 129, 0.4)', color: '#10b981', fontWeight: 600 }}>
          {feedback}
        </div>
      )}

      {loading ? (
        <p>Loading admin console...</p>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '18px', marginBottom: '28px' }}>
            <div style={{ background: 'var(--panel-bg)', padding: '20px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 600 }}>Total Accounts</span>
                <Users size={18} color="var(--card-blue)" />
              </div>
              <p style={{ fontSize: '2.1rem', fontWeight: 800, margin: 0 }}>{stats?.totalUsers ?? 0}</p>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '6px' }}>{stats?.adminUsers ?? 0} administrator(s)</p>
            </div>

            <div style={{ background: 'var(--panel-bg)', padding: '20px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 600 }}>Active Users</span>
                <UserCheck size={18} color="#10b981" />
              </div>
              <p style={{ fontSize: '2.1rem', fontWeight: 800, margin: 0, color: '#10b981' }}>{stats?.activeUsers ?? 0}</p>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '6px' }}>+{stats?.recentUsers ?? 0} new in last 7 days</p>
            </div>

            <div style={{ background: 'var(--panel-bg)', padding: '20px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 600 }}>Suspended</span>
                <UserX size={18} color="#f59e0b" />
              </div>
              <p style={{ fontSize: '2.1rem', fontWeight: 800, margin: 0, color: (stats?.suspendedUsers ?? 0) > 0 ? '#f59e0b' : 'var(--foreground)' }}>
                {stats?.suspendedUsers ?? 0}
              </p>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '6px' }}>Blocked from login</p>
            </div>

            <div
              onClick={() => router.push('/admin/support')}
              style={{ background: 'var(--panel-bg)', padding: '20px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 600 }}>Support Inbox</span>
                <HelpCircle size={18} color="var(--card-pink)" />
              </div>
              <p style={{ fontSize: '2.1rem', fontWeight: 800, margin: 0 }}>{stats?.openSupportCount ?? 0}</p>
              <p style={{ fontSize: '0.78rem', color: 'var(--card-pink)', marginTop: '6px', fontWeight: 600 }}>Open tickets &rarr;</p>
            </div>

            <div
              onClick={() => router.push('/admin/notifications')}
              style={{ background: 'var(--panel-bg)', padding: '20px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 600 }}>System Alerts</span>
                <Bell size={18} color="var(--card-purple)" />
              </div>
              <p style={{ fontSize: '2.1rem', fontWeight: 800, margin: 0 }}>{stats?.totalNotifications ?? 0}</p>
              <p style={{ fontSize: '0.78rem', color: 'var(--card-purple)', marginTop: '6px', fontWeight: 600 }}>Broadcast Alerts &rarr;</p>
            </div>
          </div>

          <div style={{ background: 'var(--panel-bg)', padding: '28px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px', flexWrap: 'wrap', gap: '14px' }}>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                <Users size={22} /> User Directory ({total})
              </h2>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search name or email..."
                  style={{ width: '210px' }}
                />

                <select
                  value={roleFilter}
                  onChange={(e) => {
                    setRoleFilter(e.target.value);
                    setPage(1);
                  }}
                  style={{ padding: '9px 12px', borderRadius: '8px', background: 'var(--border)', color: 'var(--foreground)', border: '1px solid var(--border-strong)', fontWeight: 600 }}
                >
                  <option value="all">All Roles</option>
                  <option value="user">Users</option>
                  <option value="admin">Admins</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  style={{ padding: '9px 12px', borderRadius: '8px', background: 'var(--border)', color: 'var(--foreground)', border: '1px solid var(--border-strong)', fontWeight: 600 }}
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>

                {selectedIds.length > 0 && (
                  <div style={{ display: 'flex', gap: '8px', paddingRight: '10px', borderRight: '1px solid var(--border-light)' }}>
                    <button onClick={() => handleBulkStatus(false)} style={{ background: 'rgba(245, 158, 11, 0.2)', color: '#f59e0b', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>Suspend ({selectedIds.length})</button>
                    <button onClick={() => handleBulkStatus(true)} style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#10b981', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>Activate</button>
                    <button onClick={handleBulkDelete} style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>Delete</button>
                  </div>
                )}

                <button onClick={handleExportCSV} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--border-strong)', color: 'var(--foreground)', border: 'none', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>
                  <FileText size={16} /> CSV
                </button>
                <button onClick={handleExportPDF} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--card-pink)', color: '#111', border: 'none', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>
                  <Download size={16} /> PDF
                </button>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-strong)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '14px', width: '40px' }}>
                      <input type="checkbox" checked={users.length > 0 && selectedIds.length === users.filter((u) => u._id !== user.id).length} onChange={toggleSelectAll} />
                    </th>
                    <th style={{ padding: '14px' }}>User</th>
                    <th style={{ padding: '14px' }}>Email</th>
                    <th style={{ padding: '14px' }}>Role</th>
                    <th style={{ padding: '14px' }}>Status</th>
                    <th style={{ padding: '14px' }}>Joined</th>
                    <th style={{ padding: '14px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 ? (
                    <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>No matching accounts found</td></tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u._id} style={{ borderBottom: '1px solid var(--border-light)', background: selectedIds.includes(u._id) ? 'rgba(255,255,255,0.03)' : 'transparent' }}>
                        <td style={{ padding: '14px' }}>
                          {u._id !== user.id && (
                            <input type="checkbox" checked={selectedIds.includes(u._id)} onChange={() => toggleSelectUser(u._id)} />
                          )}
                        </td>
                        <td style={{ padding: '14px', fontWeight: 600 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--card-purple)', color: '#111', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                              {u.avatarUrl ? <img src={u.avatarUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : u.name.charAt(0).toUpperCase()}
                            </div>
                            <span>{u.name} {u._id === user.id && <span style={{ fontSize: '0.78rem', color: 'var(--card-blue)' }}>(You)</span>}</span>
                          </div>
                        </td>
                        <td style={{ padding: '14px', color: 'var(--text-muted)' }}>{u.email}</td>
                        <td style={{ padding: '14px' }}>
                          <span style={{
                            padding: '4px 10px',
                            borderRadius: '14px',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            background: u.role === 'admin' ? 'rgba(168, 85, 247, 0.16)' : 'var(--border)',
                            color: u.role === 'admin' ? '#c084fc' : 'var(--text-muted)',
                          }}>
                            {u.role.toUpperCase()}
                          </span>
                        </td>
                        <td style={{ padding: '14px' }}>
                          <span style={{ color: u.isActive ? '#10b981' : '#f87171', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: u.isActive ? '#10b981' : '#f87171' }} />
                            {u.isActive ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td style={{ padding: '14px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '-'}
                        </td>
                        <td style={{ padding: '14px', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => router.push(`/admin/users/${u._id}`)}
                            style={{ color: 'var(--card-blue)', background: 'rgba(59, 130, 246, 0.12)', padding: '8px', borderRadius: '8px', cursor: 'pointer', border: 'none', display: 'flex', alignItems: 'center' }}
                            title="View Account Details"
                          >
                            <ShieldCheck size={17} />
                          </button>
                          <button
                            onClick={() => openEditModal(u)}
                            style={{ color: 'var(--card-purple)', background: 'rgba(168, 85, 247, 0.12)', padding: '8px', borderRadius: '8px', cursor: 'pointer', border: 'none', display: 'flex', alignItems: 'center' }}
                            title="Edit User Details & Role"
                          >
                            <Edit2 size={17} />
                          </button>
                          {u._id !== user.id && (
                            <>
                              <button
                                onClick={() => toggleUserStatus(u._id)}
                                style={{ color: u.isActive ? '#f59e0b' : '#10b981', background: 'var(--border)', padding: '8px', borderRadius: '8px', cursor: 'pointer', border: 'none', display: 'flex', alignItems: 'center' }}
                                title={u.isActive ? 'Suspend Account' : 'Activate Account'}
                              >
                                <Power size={17} />
                              </button>
                              <button
                                onClick={() => deleteUser(u._id)}
                                style={{ color: '#ef4444', background: 'rgba(239, 68, 68, 0.12)', padding: '8px', borderRadius: '8px', cursor: 'pointer', border: 'none', display: 'flex', alignItems: 'center' }}
                                title="Delete Account"
                              >
                                <Trash2 size={17} />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--border-light)' }}>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Showing {Math.min((page - 1) * limit + 1, total)} to {Math.min(page * limit, total)} of {total} accounts
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                    style={{ background: 'var(--border)', border: '1px solid var(--border-light)', color: page === 1 ? 'var(--text-muted)' : 'var(--foreground)', padding: '8px 12px', borderRadius: '6px', cursor: page === 1 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center' }}
                  >
                    <ChevronLeft size={16} /> Prev
                  </button>
                  <button
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    style={{ background: 'var(--border)', border: '1px solid var(--border-light)', color: page === totalPages ? 'var(--text-muted)' : 'var(--foreground)', padding: '8px 12px', borderRadius: '6px', cursor: page === totalPages ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center' }}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Create User Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Create User Account">
        <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {createError && <div style={{ color: '#f87171', fontSize: '0.88rem', fontWeight: 600 }}>{createError}</div>}
          <Input label="Full Name" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} required />
          <Input label="Email Address" type="email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} required />
          <Input label="Temporary Password" type="password" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} required />
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-muted)' }}>Account Role</label>
            <select
              value={createForm.role}
              onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as 'user' | 'admin' })}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--border)', color: 'var(--foreground)', border: '1px solid var(--border-strong)' }}
            >
              <option value="user">Standard User</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
            <button type="button" onClick={() => setIsCreateOpen(false)} style={{ padding: '10px 16px', borderRadius: '8px', background: 'var(--border)', color: 'var(--foreground)', border: 'none', cursor: 'pointer' }}>Cancel</button>
            <button type="submit" style={{ padding: '10px 18px', borderRadius: '8px', background: 'var(--sidebar-yellow)', color: '#111', fontWeight: 700, border: 'none', cursor: 'pointer' }}>Create Account</button>
          </div>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal isOpen={!!editingUser} onClose={() => setEditingUser(null)} title="Edit User Account">
        <form onSubmit={handleSaveEditUser} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {editError && <div style={{ color: '#f87171', fontSize: '0.88rem', fontWeight: 600 }}>{editError}</div>}
          <Input label="Full Name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
          <Input label="Email Address" type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} required />
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-muted)' }}>Account Role</label>
            <select
              value={editForm.role}
              onChange={(e) => setEditForm({ ...editForm, role: e.target.value as 'user' | 'admin' })}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--border)', color: 'var(--foreground)', border: '1px solid var(--border-strong)' }}
            >
              <option value="user">Standard User</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-muted)' }}>Status</label>
            <select
              value={editForm.isActive ? 'active' : 'suspended'}
              onChange={(e) => setEditForm({ ...editForm, isActive: e.target.value === 'active' })}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--border)', color: 'var(--foreground)', border: '1px solid var(--border-strong)' }}
            >
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
          <Input label="Reset Password (Optional)" type="password" placeholder="Leave blank to keep unchanged" value={editForm.password} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
            <button type="button" onClick={() => setEditingUser(null)} style={{ padding: '10px 16px', borderRadius: '8px', background: 'var(--border)', color: 'var(--foreground)', border: 'none', cursor: 'pointer' }}>Cancel</button>
            <button type="submit" style={{ padding: '10px 18px', borderRadius: '8px', background: 'var(--card-blue)', color: '#111', fontWeight: 700, border: 'none', cursor: 'pointer' }}>Save Changes</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
