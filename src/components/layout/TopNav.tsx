'use client';
import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';
import { Bell, Clock, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import styles from './TopNav.module.css';

export const TopNav = () => {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead } = useNotification();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target as Node)) {
        setShowProfileDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', overflow: 'hidden' }}>
            <img src="/logo.png" alt="TickTick Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
          <span style={{ fontWeight: 800, fontSize: '1.2rem', letterSpacing: '-0.5px', background: 'linear-gradient(135deg, #a855f7, #ec4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            TickTick
          </span>
        </div>
        <div className={styles.spacer}></div>
        
        <div className={styles.actions}>
          <div style={{ position: 'relative' }} ref={dropdownRef}>
            <button className={styles.iconBtn} onClick={() => setShowDropdown(!showDropdown)}>
              <Bell size={20} />
              {unreadCount > 0 && <span className={styles.badge}>{unreadCount > 9 ? '9+' : unreadCount}</span>}
            </button>
            
            {showDropdown && (
              <div style={{ position: 'absolute', top: '120%', right: 0, width: '320px', background: 'var(--panel-bg)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <div style={{ padding: '16px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Notifications</h3>
                  {unreadCount > 0 && <span style={{ background: 'var(--card-pink)', color: '#111', padding: '2px 8px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 800 }}>{unreadCount} New</span>}
                </div>
                <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  {notifications.length === 0 ? (
                    <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>No notifications</div>
                  ) : (
                    notifications.slice(0, 5).map(notif => (
                      <div key={notif.id} style={{ padding: '16px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', gap: '12px', opacity: notif.isRead ? 0.7 : 1, background: notif.isRead ? 'transparent' : 'rgba(255,255,255,0.02)' }} onClick={() => !notif.isRead && markAsRead(notif.id)}>
                        <div style={{ flex: 1 }}>
                          <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '4px', color: notif.isRead ? 'var(--text-muted)' : '#fff' }}>NOTIFICATION</h4>
                          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{notif.message}</p>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Clock size={12} /> {new Date(notif.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <div style={{ padding: '12px', borderTop: '1px solid var(--border-light)', textAlign: 'center' }}>
                  <Link href="/notifications" onClick={() => setShowDropdown(false)} style={{ color: 'var(--card-blue)', fontWeight: 600, fontSize: '0.9rem', display: 'block', padding: '8px' }}>
                    View All Notifications
                  </Link>
                </div>
              </div>
            )}
          </div>
          
          <div style={{ position: 'relative' }} ref={profileDropdownRef}>
            <button className={styles.profile} onClick={() => setShowProfileDropdown(!showProfileDropdown)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left' }}>
              <div className={styles.avatar}>
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className={styles.userInfo}>
                <span className={styles.userName}>{user?.name || 'User'}</span>
              </div>
            </button>
            
            {showProfileDropdown && (
              <div style={{ position: 'absolute', top: '120%', right: 0, width: '240px', background: 'var(--panel-bg)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <div style={{ padding: '16px', borderBottom: '1px solid var(--border-light)' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff', marginBottom: '4px' }}>{user?.name || 'User Name'}</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{user?.email || 'user@example.com'}</p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', padding: '8px' }}>
                  <Link href="/settings" onClick={() => setShowProfileDropdown(false)} style={{ padding: '10px 16px', color: '#fff', fontSize: '0.9rem', fontWeight: 500, borderRadius: '8px', transition: 'background 0.2s', display: 'block' }} onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'} onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}>
                    Settings
                  </Link>
                  <button onClick={() => { setShowProfileDropdown(false); logout(); router.push('/login'); }} style={{ padding: '10px 16px', color: 'var(--card-pink)', fontSize: '0.9rem', fontWeight: 500, borderRadius: '8px', transition: 'background 0.2s', display: 'block', textAlign: 'left', border: 'none', cursor: 'pointer', background: 'transparent' }} onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'} onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}>
                    Log Out
                  </button>
                </div>
              </div>
            )}
          </div>
          
          <button 
            className={styles.iconBtn} 
            onClick={() => { logout(); router.push('/login'); }}
            title="Log Out"
            style={{ color: 'var(--card-pink)' }}
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>
    </header>
  );
};
