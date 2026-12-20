'use client';
import React, { useEffect, useState } from 'react';
import api from '@/services/api';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, User, ShieldCheck, Power, Trash2, Calendar, Lock, Save, Send, Bell } from 'lucide-react';
import styles from '../../../tasks/Tasks.module.css';

export default function AdminUserDetailsPage() {
  const params = useParams<{ id: string }>();
  const targetId = String(params?.id || '');
  const router = useRouter();

  const [account, setAccount] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'user', isActive: true, password: '' });
  const [directAlert, setDirectAlert] = useState('');

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const fetchUser = async () => {
    try {
      const res = await api.get(`/admin/users/${targetId}`);
      const u = res.data?.user || res.data;
      setAccount(u);
      setEditForm({
        name: u.name || '',
        email: u.email || '',
        role: u.role || 'user',
        isActive: u.isActive !== false,
        password: '',
      });
    } catch (err) {
      console.error(err);
      router.push('/admin');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (targetId) fetchUser();
  }, [targetId]);

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setActionLoading(true);
    try {
      const payload: any = {
        name: editForm.name,
        email: editForm.email,
        role: editForm.role,
        isActive: editForm.isActive,
      };
      if (editForm.password.trim()) payload.password = editForm.password.trim();
      await api.put(`/admin/users/${targetId}`, payload);
      await fetchUser();
      showToast('Account details updated.');
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Unable to update user details.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendDirectAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directAlert.trim()) return;
    setActionLoading(true);
    try {
      await api.post('/admin/notifications', { userId: targetId, message: directAlert.trim() });
      setDirectAlert('');
      showToast('Direct alert dispatched to user.');
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Failed to send alert.');
    } finally {
      setActionLoading(false);
    }
  };

  const toggleStatus = async () => {
    try {
      setActionLoading(true);
      await api.put(`/admin/users/${targetId}/status`);
      await fetchUser();
      showToast('Account status updated.');
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Failed to toggle status');
    } finally {
      setActionLoading(false);
    }
  };

  const deleteAccount = async () => {
    if (window.confirm(`Permanently delete the account for ${account.name}?`)) {
      try {
        setActionLoading(true);
        await api.delete(`/admin/users/${targetId}`);
        router.push('/admin');
      } catch (err: any) {
        setErrorMsg(err?.response?.data?.message || 'Failed to delete user');
        setActionLoading(false);
      }
    }
  };

  if (loading) return <div className={styles.container}>Loading Account Details...</div>;
  if (!account) return <div className={styles.container}>User not found.</div>;

  return (
    <div className={styles.container} style={{ maxWidth: '940px', margin: '0 auto', paddingBottom: '40px' }}>
      <header className={styles.header} style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '26px' }}>
        <button
          onClick={() => router.push('/admin')}
          style={{ background: 'var(--panel-bg)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '12px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          title="Back to Admin Console"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-gradient">User Account Details</h1>
          <p className={styles.subtitle}>Manage profile identity, role, access status, and direct administrative alerts.</p>
        </div>
      </header>

      {feedback && (
        <div style={{ marginBottom: '18px', padding: '12px 16px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(16, 185, 129, 0.4)', color: '#10b981', fontWeight: 600 }}>
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div style={{ marginBottom: '18px', padding: '12px 16px', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.14)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#f87171', fontWeight: 600 }}>
          {errorMsg}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '24px' }}>
        {/* User Account Summary */}
        <div style={{ background: 'var(--panel-bg)', padding: '28px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', height: 'fit-content' }}>
          <div style={{ width: '84px', height: '84px', background: 'var(--card-purple)', color: '#111', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px', overflow: 'hidden', fontSize: '2rem', fontWeight: 800 }}>
            {account.avatarUrl ? (
              <img src={account.avatarUrl} alt={account.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              account.name?.charAt(0).toUpperCase() || <User size={36} />
            )}
          </div>
          <h2 style={{ textAlign: 'center', fontSize: '1.35rem', fontWeight: 800, marginBottom: '4px' }}>{account.name}</h2>
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '22px', fontSize: '0.92rem' }}>{account.email}</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', borderTop: '1px solid var(--border-light)', paddingTop: '18px' }}>
            <div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Account ID</p>
              <code style={{ fontSize: '0.78rem', background: 'var(--border)', padding: '4px 8px', borderRadius: '6px' }}>{account._id || account.id}</code>
            </div>
            <div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Role</p>
              <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 700, background: account.role === 'admin' ? 'rgba(168, 85, 247, 0.16)' : 'var(--border)', color: account.role === 'admin' ? '#c084fc' : 'var(--foreground)' }}>
                {account.role?.toUpperCase()}
              </span>
            </div>
            <div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Account Status</p>
              <span style={{ background: account.isActive !== false ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.14)', color: account.isActive !== false ? '#10b981' : '#f87171', padding: '4px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 700 }}>
                {account.isActive !== false ? 'Active' : 'Suspended'}
              </span>
            </div>
            <div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Account Preferences</p>
              <p style={{ fontSize: '0.86rem', margin: 0 }}>
                Theme: <strong>{account.accountSettings?.theme || 'dark'}</strong> &bull; Alerts:{' '}
                <strong>{account.accountSettings?.emailNotifications ? 'Enabled' : 'Off'}</strong>
              </p>
            </div>
            {account.createdAt && (
              <div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Registered On</p>
                <p style={{ fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '6px', margin: 0 }}>
                  <Calendar size={14} /> {new Date(account.createdAt).toLocaleString()}
                </p>
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Edit Account Details */}
          <div style={{ background: 'var(--panel-bg)', padding: '26px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: '1.12rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={19} className="text-gradient" /> Edit Account Identity &amp; Access
            </h3>
            <form onSubmit={handleSaveDetails} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Full Name</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  required
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', background: 'var(--border)', color: 'var(--foreground)', border: '1px solid var(--border-strong)' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Email Address</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  required
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', background: 'var(--border)', color: 'var(--foreground)', border: '1px solid var(--border-strong)' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Role</label>
                  <select
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', background: 'var(--border)', color: 'var(--foreground)', border: '1px solid var(--border-strong)' }}
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Status</label>
                  <select
                    value={editForm.isActive ? 'active' : 'suspended'}
                    onChange={(e) => setEditForm({ ...editForm, isActive: e.target.value === 'active' })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', background: 'var(--border)', color: 'var(--foreground)', border: '1px solid var(--border-strong)' }}
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Reset Password (Optional)</label>
                <input
                  type="password"
                  value={editForm.password}
                  onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                  placeholder="Leave blank to keep unchanged"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', background: 'var(--border)', color: 'var(--foreground)', border: '1px solid var(--border-strong)' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
                <button
                  type="submit"
                  disabled={actionLoading}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '10px 16px', borderRadius: '8px', border: 'none', background: 'var(--card-blue)', color: '#111', fontWeight: 700, cursor: 'pointer' }}
                >
                  <Save size={16} /> Save Account
                </button>
                <button
                  type="button"
                  onClick={toggleStatus}
                  disabled={actionLoading}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '10px 16px', borderRadius: '8px', border: 'none', background: account.isActive !== false ? 'rgba(245, 158, 11, 0.16)' : 'rgba(16, 185, 129, 0.16)', color: account.isActive !== false ? '#f59e0b' : '#10b981', fontWeight: 600, cursor: 'pointer' }}
                >
                  <Power size={16} /> {account.isActive !== false ? 'Suspend' : 'Reactivate'}
                </button>
                <button
                  type="button"
                  onClick={deleteAccount}
                  disabled={actionLoading}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '10px 16px', borderRadius: '8px', border: 'none', background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', fontWeight: 600, cursor: 'pointer' }}
                >
                  <Trash2 size={16} /> Delete
                </button>
              </div>
            </form>
          </div>

          {/* Direct User Notification */}
          <div style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bell size={18} color="var(--sidebar-yellow)" /> Send Direct Account Alert
            </h3>
            <form onSubmit={handleSendDirectAlert} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input
                type="text"
                value={directAlert}
                onChange={(e) => setDirectAlert(e.target.value)}
                placeholder={`Message for ${account.name}...`}
                style={{ flex: 1, minWidth: '200px', padding: '10px 12px', borderRadius: '8px', background: 'var(--border)', color: 'var(--foreground)', border: '1px solid var(--border-strong)' }}
              />
              <button
                type="submit"
                disabled={actionLoading}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '10px 16px', borderRadius: '8px', border: 'none', background: 'var(--sidebar-yellow)', color: '#111', fontWeight: 700, cursor: 'pointer' }}
              >
                <Send size={15} /> Send Alert
              </button>
            </form>
          </div>

          {/* Privacy Guarantee */}
          <div style={{ background: 'var(--panel-bg)', padding: '22px', borderRadius: 'var(--radius-lg)', borderLeft: '4px solid #10b981' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px', color: '#10b981' }}>
              <Lock size={17} /> Strict Personal Data Isolation
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.5, margin: 0 }}>
              Only account identity and access settings are visible to administrators. Personal tasks, categories, Keep Notes, and workspace activity remain strictly private to the account holder.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
