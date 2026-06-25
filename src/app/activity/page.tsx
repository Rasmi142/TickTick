'use client';
import React, { useEffect, useState } from 'react';
import api from '@/services/api';
import { Activity, Clock } from 'lucide-react';
import styles from '../tasks/Tasks.module.css';

interface Log {
  _id: string;
  userId: string;
  action: string;
  details: string;
  createdAt: string;
}

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await api.get('/activity');
        setLogs(res.data);
      } catch (err) {
        console.error('Failed to fetch activity logs', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  if (loading) return <div className={styles.container}><p>Loading Activity...</p></div>;

  return (
    <div className={styles.container} style={{ maxWidth: '800px', margin: '0 auto' }}>
      <header className={styles.header}>
        <div>
          <h1 className="text-gradient">Activity Logs</h1>
          <p className={styles.subtitle}>Track everything that happens in your workspace.</p>
        </div>
      </header>

      <div style={{ background: 'var(--panel-bg)', borderRadius: 'var(--radius-lg)', padding: '24px' }}>
        {logs.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '32px' }}>No activity recorded yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {logs.map(log => (
              <div key={log._id} style={{ display: 'flex', gap: '16px', borderBottom: '1px solid var(--border-light)', paddingBottom: '16px' }}>
                <div style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--card-blue)', padding: '12px', borderRadius: '50%', height: '48px', width: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Activity size={24} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '4px' }}>{log.action}</h3>
                  <p style={{ color: 'var(--text-main)', fontSize: '0.95rem', marginBottom: '8px' }}>{log.details}</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={14} />
                    {new Date(log.createdAt).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
