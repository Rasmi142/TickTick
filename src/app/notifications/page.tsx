'use client';
import React from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';
import { GlassCard } from '@/components/ui/GlassCard';
import { getNotificationTarget } from '@/utils/notificationTarget';
import { Bell, Check, CheckCheck, Trash2, Volume2, VolumeX, Radio, Sparkles, ArrowUpRight } from 'lucide-react';
import styles from '../tasks/Tasks.module.css';

export default function NotificationsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    notifications,
    loading,
    unreadCount,
    socketConnected,
    soundEnabled,
    toggleSound,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
    triggerTestNotification,
  } = useNotification();

  return (
    <div className={styles.container}>
      <header className={styles.header} style={{ flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1 className="text-gradient" style={{ margin: 0 }}>Notifications</h1>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '0.78rem',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: '999px',
                background: socketConnected ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                color: socketConnected ? '#10b981' : '#f59e0b',
              }}
            >
              <Radio size={13} />
              {socketConnected ? 'Real-Time Sync' : 'Offline Mode'}
            </span>
          </div>
          <p className={styles.subtitle}>
            Real-time task alerts, reminders &amp; audio chimes ({unreadCount} unread).
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            onClick={toggleSound}
            className="pill-button"
            style={{
              background: soundEnabled ? 'rgba(16, 185, 129, 0.18)' : 'var(--border)',
              color: soundEnabled ? '#10b981' : 'var(--foreground)',
            }}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            {soundEnabled ? 'Sound On' : 'Muted'}
          </button>

          <button
            onClick={() => triggerTestNotification()}
            className="pill-button"
            style={{ background: 'var(--sidebar-yellow)', color: '#111', fontWeight: 700 }}
          >
            <Sparkles size={16} /> Test Alert &amp; Sound
          </button>

          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="pill-button"
              style={{ background: 'var(--card-blue)', color: '#111', fontWeight: 700 }}
            >
              <CheckCheck size={16} /> Mark All Read
            </button>
          )}

          {notifications.length > 0 && (
            <button
              onClick={clearAllNotifications}
              className="pill-button"
              style={{ background: 'rgba(239, 68, 68, 0.16)', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.35)', fontWeight: 700 }}
            >
              <Trash2 size={16} /> Clear All
            </button>
          )}
        </div>
      </header>

      <GlassCard className="animate-scale-in">
        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
            <Bell size={48} style={{ opacity: 0.5, margin: '0 auto 1rem' }} />
            <p style={{ marginBottom: '1rem' }}>You have no notifications yet.</p>
            <button
              onClick={() => triggerTestNotification()}
              style={{
                background: 'var(--sidebar-yellow)',
                color: '#111',
                fontWeight: 700,
                padding: '10px 18px',
                borderRadius: '999px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Volume2 size={16} /> Send Sample Real-Time Alert
            </button>
          </div>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {notifications.map((notif) => {
              const target = getNotificationTarget(notif, user?.role);
              return (
                <li
                  key={notif.id}
                  onClick={() => {
                    if (!notif.isRead) markAsRead(notif.id);
                    router.push(target.href);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '1rem',
                    padding: '1.15rem',
                    background: notif.isRead ? 'var(--border)' : 'rgba(248, 251, 121, 0.1)',
                    borderLeft: notif.isRead ? '4px solid transparent' : '4px solid var(--sidebar-yellow)',
                    borderRadius: '14px',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: '0 0 0.4rem', fontWeight: notif.isRead ? 400 : 600, color: 'var(--foreground)', wordBreak: 'break-word' }}>
                      {notif.message}
                    </p>
                    <small style={{ color: 'var(--text-muted)' }}>
                      {new Date(notif.createdAt).toLocaleString()}
                    </small>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!notif.isRead) markAsRead(notif.id);
                        router.push(target.href);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '5px 10px',
                        borderRadius: '999px',
                        background: 'var(--card-blue)',
                        color: '#111111',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        border: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      {target.label} <ArrowUpRight size={13} />
                    </button>
                    {!notif.isRead && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          markAsRead(notif.id);
                        }}
                        style={{ color: '#10b981', background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px' }}
                        title="Mark as read"
                        aria-label="Mark as read"
                      >
                        <Check size={20} />
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotification(notif.id);
                      }}
                      style={{ color: 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px' }}
                      title="Delete notification"
                      aria-label="Delete notification"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </GlassCard>
    </div>
  );
}
