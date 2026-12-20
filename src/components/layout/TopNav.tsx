'use client';
import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';
import { usePWA } from '@/context/PWAContext';
import { Bell, Clock, LogOut, Settings, Volume2, VolumeX, Download, Wifi, WifiOff, RefreshCw, Radio, CheckCheck, Trash2, Check, User as UserIcon, Users, ArrowUpRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getNotificationTarget } from '@/utils/notificationTarget';
import styles from './TopNav.module.css';

export const TopNav = () => {
  const { user, logout, workspaceMode, hasExternalTeam, sharedTeamName, sharedTeamRole, switchWorkspaceMode } = useAuth();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
    soundEnabled,
    toggleSound,
    socketConnected,
    triggerTestNotification,
  } = useNotification();
  const {
    isOnline,
    isStandalone,
    pendingSyncCount,
    isSyncing,
    installApp,
    syncNow,
  } = usePWA();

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
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <Link href={user?.role === 'admin' ? '/admin' : '/'} className={styles.brandWrap}>
          <img
            src="/TICKTICK-removebg-preview.png"
            alt="TICKTICK Logo"
            className={styles.brandLogo}
          />
        </Link>

        <div className={styles.spacer} />

        {/* Private Account vs Owner Shared Team Switcher (for Invited Members) */}
        {user && user.role !== 'admin' && hasExternalTeam && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              background: 'var(--border)',
              border: '1px solid var(--border-strong)',
              borderRadius: '999px',
              padding: '3px',
              gap: '4px',
              marginRight: '8px',
            }}
          >
            <button
              onClick={() => switchWorkspaceMode('personal')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 11px',
                borderRadius: '999px',
                fontSize: '0.76rem',
                fontWeight: 700,
                background: workspaceMode === 'personal' ? 'var(--card-green)' : 'transparent',
                color: workspaceMode === 'personal' ? '#111' : 'var(--text-muted)',
              }}
              title="Switch to your private personal account"
            >
              <UserIcon size={13} /> My Private Account
            </button>
            <button
              onClick={() => switchWorkspaceMode('team')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 11px',
                borderRadius: '999px',
                fontSize: '0.76rem',
                fontWeight: 700,
                background: workspaceMode === 'team' ? 'var(--card-purple)' : 'transparent',
                color: workspaceMode === 'team' ? '#111' : 'var(--text-muted)',
              }}
              title={`Open Shared Team (${sharedTeamRole || 'Member'})`}
            >
              <Users size={13} /> {sharedTeamName || 'Team Portal'} ({sharedTeamRole || 'Member'})
            </button>
          </div>
        )}

        <div className={styles.actions}>
          {/* Sync / Network Status Pill */}
          {pendingSyncCount > 0 && isOnline ? (
            <button
              onClick={syncNow}
              className={styles.downloadBtn}
              style={{ background: 'var(--card-blue)', color: '#111' }}
              title="Sync pending offline changes"
            >
              <RefreshCw size={14} className={isSyncing ? styles.spin : ''} />
              <span className={styles.downloadLabel}>Sync ({pendingSyncCount})</span>
            </button>
          ) : !isOnline ? (
            <span className={styles.offlineBadge} title="Offline mode enabled">
              <WifiOff size={13} />
              <span className={styles.hideMobileSmall}>Offline</span>
            </span>
          ) : null}

          {/* Mobile & PWA Download / Install App Button */}
          {!isStandalone && (
            <button
              onClick={installApp}
              className={styles.downloadBtn}
              title="Download TICKTICK App for Offline & Mobile Use"
            >
              <Download size={15} />
              <span className={styles.downloadLabel}>Download App</span>
              <span className={styles.downloadLabelMobile}>Install</span>
            </button>
          )}

          {/* Real-time Sound Toggle */}
          <button
            className={styles.iconBtn}
            onClick={toggleSound}
            title={soundEnabled ? 'Mute notification sound' : 'Enable notification sound'}
            aria-label="Toggle notification sound"
          >
            {soundEnabled ? <Volume2 size={18} color="var(--card-green)" /> : <VolumeX size={18} />}
          </button>

          {/* Notifications Dropdown */}
          <div style={{ position: 'relative' }} ref={dropdownRef}>
            <button
              className={styles.iconBtn}
              onClick={() => setShowDropdown(!showDropdown)}
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className={styles.badgeCount}>{unreadCount > 9 ? '9+' : unreadCount}</span>
              )}
            </button>

            {showDropdown && (
              <div className={styles.dropdownPanel}>
                <div className={styles.dropdownHeader}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>Notifications</h3>
                    <span
                      title={socketConnected ? 'Real-time notifications active' : 'Offline sync active'}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '2px 7px',
                        borderRadius: '999px',
                        background: socketConnected ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                        color: socketConnected ? '#10b981' : '#f59e0b',
                      }}
                    >
                      <Radio size={11} />
                      {socketConnected ? 'Live' : 'Offline'}
                    </span>
                  </div>
                  {unreadCount > 0 && (
                    <span
                      style={{
                        background: 'var(--card-pink)',
                        color: '#111',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                      }}
                    >
                      {unreadCount} New
                    </span>
                  )}
                </div>

                <div style={{ padding: '8px 14px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => triggerTestNotification()}
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: '#111',
                      background: 'var(--sidebar-yellow)',
                      padding: '4px 10px',
                      borderRadius: '999px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <Volume2 size={12} /> Test Sound
                  </button>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: '#10b981',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                        title="Mark all notifications as read"
                      >
                        <CheckCheck size={14} /> Read All
                      </button>
                    )}
                    {notifications.length > 0 && (
                      <button
                        onClick={clearAllNotifications}
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: '#f87171',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                        title="Clear all notifications"
                      >
                        <Trash2 size={13} /> Clear All
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ maxHeight: '300px', overflowY: 'auto', overscrollBehavior: 'contain' }}>
                  {notifications.length === 0 ? (
                    <div style={{ padding: '28px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No notifications yet
                    </div>
                  ) : (
                    notifications.map((notif) => {
                      const target = getNotificationTarget(notif, user?.role);
                      return (
                        <div
                          key={notif.id}
                          style={{
                            padding: '12px 14px',
                            borderBottom: '1px solid var(--border)',
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '10px',
                            opacity: notif.isRead ? 0.72 : 1,
                            background: notif.isRead ? 'transparent' : 'rgba(248, 251, 121, 0.06)',
                          }}
                        >
                          <div
                            style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}
                            onClick={() => {
                              if (!notif.isRead) markAsRead(notif.id);
                              setShowDropdown(false);
                              router.push(target.href);
                            }}
                            title={`Click to go to ${target.label}`}
                          >
                            <p
                              style={{
                                fontSize: '0.84rem',
                                color: 'var(--foreground)',
                                fontWeight: notif.isRead ? 400 : 600,
                                margin: 0,
                                wordBreak: 'break-word',
                              }}
                            >
                              {notif.message}
                            </p>
                            <div
                              style={{
                                fontSize: '0.72rem',
                                color: 'var(--text-muted)',
                                marginTop: '5px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '6px',
                                flexWrap: 'wrap',
                              }}
                            >
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <Clock size={11} /> {new Date(notif.createdAt).toLocaleString()}
                              </span>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                  color: 'var(--card-blue)',
                                  fontWeight: 700,
                                }}
                              >
                                {target.label} <ArrowUpRight size={12} />
                              </span>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                            {!notif.isRead && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  markAsRead(notif.id);
                                }}
                                style={{ color: '#10b981', padding: '4px' }}
                                title="Mark as read"
                              >
                                <Check size={14} />
                              </button>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteNotification(notif.id);
                              }}
                              style={{ color: 'var(--text-muted)', padding: '4px' }}
                              title="Delete notification"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div style={{ padding: '10px', borderTop: '1px solid var(--border)', textAlign: 'center' }}>
                  <Link
                    href="/notifications"
                    onClick={() => setShowDropdown(false)}
                    style={{
                      color: 'var(--card-blue)',
                      fontWeight: 600,
                      fontSize: '0.88rem',
                      display: 'block',
                      padding: '6px',
                    }}
                  >
                    View All Notifications
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Direct Settings Button in Navbar */}
          <Link href="/settings" className={styles.iconBtn} title="Settings" aria-label="Settings">
            <Settings size={20} />
          </Link>

          {/* Profile Avatar & Dropdown */}
          <div style={{ position: 'relative' }} ref={profileDropdownRef}>
            <button
              className={styles.profile}
              onClick={() => setShowProfileDropdown(!showProfileDropdown)}
              aria-label="User menu"
            >
              <div className={styles.avatar}>
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt="Avatar"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  user?.name?.charAt(0).toUpperCase() || 'U'
                )}
              </div>
              <div className={styles.userInfo}>
                <span className={styles.userName}>{user?.name || 'User'}</span>
              </div>
            </button>

            {showProfileDropdown && (
              <div className={styles.profileDropdown}>
                <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
                  <h3 style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--foreground)', marginBottom: '2px' }}>
                    {user?.name || 'User Name'}
                  </h3>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
                    {user?.email || 'user@example.com'}
                  </p>
                  <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: isOnline ? '#10b981' : '#f59e0b', fontWeight: 600 }}>
                    {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
                    {isOnline ? 'Online & Synced' : 'Offline Mode Active'}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', padding: '8px' }}>
                  <Link
                    href="/settings"
                    onClick={() => setShowProfileDropdown(false)}
                    className={styles.dropdownLink}
                  >
                    <Settings size={15} /> Settings &amp; Theme
                  </Link>
                  <Link
                    href="/reminders"
                    onClick={() => setShowProfileDropdown(false)}
                    className={styles.dropdownLink}
                  >
                    <Clock size={15} /> Email Reminders
                  </Link>
                  {!isStandalone && (
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false);
                        installApp();
                      }}
                      className={styles.dropdownLink}
                      style={{ textAlign: 'left', color: 'var(--card-blue)' }}
                    >
                      <Download size={15} /> Download Offline App
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setShowProfileDropdown(false);
                      logout();
                      router.push('/login');
                    }}
                    className={styles.dropdownLink}
                    style={{ textAlign: 'left', color: '#f87171' }}
                  >
                    <LogOut size={15} /> Log Out
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            className={`${styles.iconBtn} ${styles.desktopOnly}`}
            onClick={() => {
              logout();
              router.push('/login');
            }}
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
