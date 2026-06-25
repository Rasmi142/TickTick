'use client';
import React, { useEffect, useState } from 'react';
import api from '@/services/api';
import { Bell, Send, Trash2 } from 'lucide-react';
import styles from '../../tasks/Tasks.module.css';

export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [userId, setUserId] = useState('all');

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/admin/notifications');
      setNotifications(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message) return;
    try {
      await api.post('/admin/notifications', { userId, message });
      setMessage('');
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete notification?')) {
      try {
        await api.delete(`/admin/notifications/${id}`);
        fetchNotifications();
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (loading) return <div className={styles.container}>Loading Notifications...</div>;

  return (
    <div className={styles.container} style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', gap: '32px' }}>
      <div style={{ flex: 1 }}>
        <header className={styles.header}>
          <div>
            <h1 className="text-gradient">System Notifications</h1>
            <p className={styles.subtitle}>View and manage user alerts.</p>
          </div>
        </header>

        <div style={{ background: 'var(--panel-bg)', borderRadius: 'var(--radius-lg)', padding: '24px' }}>
          {notifications.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>No notifications found.</p> : null}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {notifications.map(n => (
              <div key={n.id || n._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '16px' }}>
                <div>
                  <h4 style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <Bell size={16} color="var(--card-purple)" /> {n.message}
                  </h4>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    To: {n.userId} | {new Date(n.createdAt).toLocaleString()} | Status: {n.isRead ? 'Read' : 'Unread'}
                  </p>
                </div>
                <button onClick={() => handleDelete(n.id || n._id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={18} /></button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ width: '350px' }}>
        <div style={{ background: 'var(--panel-bg)', borderRadius: 'var(--radius-lg)', padding: '24px', position: 'sticky', top: '24px' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Send size={20} className="text-gradient" /> Send Alert
          </h2>
          <form onSubmit={handleSend} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '0.9rem' }}>Target User ID</label>
              <input 
                type="text" 
                value={userId}
                onChange={e => setUserId(e.target.value)}
                placeholder="all or specific User ID"
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'rgba(0,0,0,0.02)' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '0.9rem' }}>Message</label>
              <textarea 
                value={message}
                onChange={e => setMessage(e.target.value)}
                required
                rows={4}
                placeholder="System goes down for maintenance at midnight."
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'rgba(0,0,0,0.02)' }}
              />
            </div>
            <button 
              type="submit"
              style={{ background: 'linear-gradient(135deg, var(--card-blue), var(--card-purple))', color: '#111', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
            >
              Broadcast Message
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
