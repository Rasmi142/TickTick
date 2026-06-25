'use client';
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/services/api';
import { Activity, Clock, User } from 'lucide-react';
import styles from '../../tasks/Tasks.module.css';

interface ActivityLog {
  _id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  createdAt: string;
}

export default function AdminActivityPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.role !== 'admin') {
      router.push('/');
      return;
    }

    const fetchLogs = async () => {
      try {
        const res = await api.get('/admin/activity');
        setLogs(res.data);
      } catch (error) {
        console.error('Failed to fetch activity logs', error);
      } finally {
        setLoading(false);
      }
    };

    if (user?.role === 'admin') {
      fetchLogs();
    }
  }, [user, router]);

  if (!user || user.role !== 'admin') return null;

  return (
    <div className={`${styles.container} scroll-area animate-fade-in`}>
      <header className={styles.header}>
        <div>
          <h1 className="text-gradient" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Activity size={32} color="var(--card-blue)" /> Global Activity Monitor
          </h1>
          <p className={styles.subtitle}>Real-time logs of all user actions across the platform.</p>
        </div>
      </header>

      <div style={{ background: 'var(--panel-bg)', padding: '32px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(255,255,255,0.05)' }}>
        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading activity logs...</p>
        ) : logs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
            <Activity size={48} style={{ opacity: 0.2, margin: '0 auto 16px' }} />
            <p>No activity recorded yet.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {logs.map((log) => (
              <div 
                key={log._id} 
                style={{ 
                  display: 'flex', 
                  gap: '16px', 
                  padding: '16px', 
                  background: 'rgba(0,0,0,0.2)', 
                  borderRadius: '12px',
                  border: '1px solid rgba(255,255,255,0.03)'
                }}
              >
                <div style={{ 
                  width: '40px', height: '40px', 
                  borderRadius: '50%', 
                  background: 'rgba(59, 130, 246, 0.1)', 
                  color: 'var(--card-blue)', 
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <User size={20} />
                </div>
                
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <h4 style={{ fontWeight: 600, color: 'white', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {log.userName}
                      <span style={{ fontSize: '0.8rem', padding: '2px 8px', borderRadius: '12px', background: 'rgba(168, 85, 247, 0.1)', color: '#a855f7', fontWeight: 500 }}>
                        {log.action}
                      </span>
                    </h4>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={14} /> {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>{log.details}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
