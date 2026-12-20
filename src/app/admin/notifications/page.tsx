'use client';
import React, { useEffect, useState } from 'react';
import api from '@/services/api';
import { Bell, Send, Trash2 } from 'lucide-react';
import styles from '../../tasks/Tasks.module.css';

interface TargetUser {
  _id: string;
  name: string;
  email: string;
}

export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<TargetUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [userId, setUserId] = useState('all');
  const [sentNotice, setSentNotice] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [notifRes, usersRes] = await Promise.all([
        api.get('/admin/notifications'),
        api.get('/admin/users?limit=100'),
      ]);
      setNotifications(Array.isArray(notifRes.data) ? notifRes.data : []);
      setUsersList(usersRes.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    try {
      await api.post('/admin/notifications', { userId, message: message.trim() });
      setMessage('');
      setSentNotice('System alert dispatched.');
      setTimeout(() => setSentNotice(''), 3000);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete notification?')) {
      try {
        await api.delete(`/admin/notifications/${id}`);
        fetchData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const resolveRecipientLabel = (uid: string) => {
    const matched = usersList.find((u) => u._id === uid);
    return matched ? `${matched.name} (${matched.email})` : uid;
  };

  if (loading) return <div className={styles.container}>Loading Notifications...</div>;

  return (
    <div className={styles.container} style={{ maxWidth: '1040px', margin: '0 auto', display: 'flex', gap: '28px', flexWrap: 'wrap' }}>
      <div style={{ flex: '1 1 540px' }}>
        <header className={styles.header}>
          <div>
            <h1 className="text-gradient">System Alerts</h1>
            <p className={styles.subtitle}>Broadcast announcements to all users or target a specific account.</p>
          </div>
        </header>

        <div style={{ background: 'var(--panel-bg)', borderRadius: 'var(--radius-lg)', padding: '24px', border: '1px solid var(--border)' }}>
          {notifications.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>No system alerts sent yet.</p> : null}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {notifications.map((n) => (
              <div key={n.id || n._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '14px', gap: '12px' }}>
                <div>
                  <h4 style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <Bell size={16} color="var(--card-purple)" /> {n.message}
                  </h4>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
                    To: {resolveRecipientLabel(String(n.userId))} &bull; {new Date(n.createdAt).toLocaleString()} &bull; {n.isRead ? 'Read' : 'Unread'}
                  </p>
                </div>
                <button onClick={() => handleDelete(n.id || n._id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}>
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ flex: '0 0 340px', width: '100%' }}>
        <div style={{ background: 'var(--panel-bg)', borderRadius: 'var(--radius-lg)', padding: '24px', border: '1px solid var(--border)', position: 'sticky', top: '24px' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Send size={19} className="text-gradient" /> Send Alert
          </h2>
          {sentNotice && (
            <div style={{ marginBottom: '14px', padding: '10px 12px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.14)', color: '#10b981', fontWeight: 600, fontSize: '0.88rem' }}>
              {sentNotice}
            </div>
          )}
          <form onSubmit={handleSend} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '0.88rem' }}>Target Recipient</label>
              <select
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'var(--border)', color: 'var(--foreground)' }}
              >
                <option value="all">All Active Users</option>
                {usersList.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '0.88rem' }}>Alert Message</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={4}
                placeholder="Scheduled maintenance begins tonight at 11:00 PM."
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'var(--border)', color: 'var(--foreground)' }}
              />
            </div>
            <button
              type="submit"
              style={{ background: 'linear-gradient(135deg, var(--card-blue), var(--card-purple))', color: '#111', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
            >
              Broadcast Alert
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
