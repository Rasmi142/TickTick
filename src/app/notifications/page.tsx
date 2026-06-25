'use client';
import React from 'react';
import { useNotification } from '@/context/NotificationContext';
import { GlassCard } from '@/components/ui/GlassCard';
import { Bell, Check } from 'lucide-react';
import styles from '../tasks/Tasks.module.css';

export default function NotificationsPage() {
  const { notifications, loading, markAsRead } = useNotification();

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className="text-gradient">Notifications</h1>
          <p className={styles.subtitle}>Stay updated with your tasks.</p>
        </div>
      </header>

      <GlassCard className="animate-scale-in">
        {loading ? (
          <p>Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'rgba(255,255,255,0.5)' }}>
            <Bell size={48} style={{ opacity: 0.5, margin: '0 auto 1rem' }} />
            <p>You have no notifications.</p>
          </div>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {notifications.map(notif => (
              <li 
                key={notif.id} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'flex-start', 
                  gap: '1rem', 
                  padding: '1.5rem', 
                  background: notif.isRead ? 'rgba(255,255,255,0.05)' : 'rgba(229, 255, 80, 0.1)', // primary color with low opacity
                  borderLeft: notif.isRead ? '4px solid transparent' : '4px solid var(--primary)',
                  borderRadius: '8px' 
                }}
              >
                <div style={{ flex: 1 }}>
                  <p style={{ margin: '0 0 0.5rem', fontWeight: notif.isRead ? 400 : 600 }}>{notif.message}</p>
                  <small style={{ color: 'rgba(255,255,255,0.5)' }}>{new Date(notif.createdAt).toLocaleString()}</small>
                </div>
                {!notif.isRead && (
                  <button 
                    onClick={() => markAsRead(notif.id)}
                    style={{ color: 'var(--success)', background: 'transparent', border: 'none', cursor: 'pointer' }}
                    title="Mark as read"
                  >
                    <Check size={20} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </GlassCard>
    </div>
  );
}
