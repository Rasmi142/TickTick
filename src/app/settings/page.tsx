'use client';
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';
import { usePWA } from '@/context/PWAContext';
import { useRouter } from 'next/navigation';
import {
  Moon,
  Sun,
  Trash2,
  Monitor,
  User,
  Mail,
  Shield,
  CheckCircle2,
  Camera,
  Volume2,
  VolumeX,
  Bell,
  Smartphone,
  Download,
  Wifi,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import styles from '../tasks/Tasks.module.css';

export default function SettingsPage() {
  const { user, updateProfile, logout } = useAuth();
  const { soundEnabled, toggleSound, triggerTestNotification, socketConnected } = useNotification();
  const {
    isOnline,
    isStandalone,
    offlineReady,
    pendingSyncCount,
    isSyncing,
    installApp,
    cacheForOffline,
    syncNow,
  } = usePWA();
  const router = useRouter();

  const [theme, setTheme] = useState('dark');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState({ name: '', email: '', avatarUrl: '', password: '' });
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    const savedTheme = localStorage.getItem('ticktick_theme') || 'dark';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        email: user.email || '',
        avatarUrl: user.avatarUrl || '',
        password: '',
      });
    }
  }, [user]);

  const handleThemeChange = (newTheme: string) => {
    setTheme(newTheme);
    localStorage.setItem('ticktick_theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    try {
      const updates: any = {
        name: profileData.name.trim(),
        email: profileData.email.trim(),
        avatarUrl: profileData.avatarUrl,
      };
      if (profileData.password.trim()) {
        updates.password = profileData.password.trim();
      }

      await updateProfile(updates);
      setIsEditingProfile(false);
      setProfileSuccess('Profile updated successfully!');
      setTimeout(() => setProfileSuccess(''), 3000);
    } catch (error: any) {
      const msg = error?.response?.data?.message || error?.message || 'Unable to update profile. Please try again.';
      setProfileError(msg);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setProfileData((prev) => ({ ...prev, avatarUrl: canvas.toDataURL('image/jpeg', 0.82) }));
        } else {
          setProfileData((prev) => ({ ...prev, avatarUrl: dataUrl }));
        }
      };
      img.onerror = () => {
        setProfileData((prev) => ({ ...prev, avatarUrl: dataUrl }));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleClearData = () => {
    if (window.confirm('Are you sure? This will delete all tasks, categories, and local settings. You will be logged out.')) {
      localStorage.clear();
      logout();
      router.push('/login');
    }
  };

  return (
    <div className={`${styles.container} scroll-area animate-fade-in`} style={{ maxWidth: '820px', margin: '0 auto', paddingBottom: '40px' }}>
      <header className={styles.header} style={{ marginBottom: '20px' }}>
        <div>
          <h1 className="text-gradient" style={{ fontSize: '2.2rem', fontWeight: 800 }}>Settings</h1>
          <p className={styles.subtitle}>Manage your profile, alerts, offline mobile app, and theme.</p>
        </div>
      </header>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* Profile Settings */}
        <div style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--foreground)' }}>
              <User size={20} color="var(--card-blue)" /> Profile Settings
            </h2>
            {!isEditingProfile && (
              <button
                onClick={() => setIsEditingProfile(true)}
                style={{ background: 'var(--border)', color: 'var(--foreground)', padding: '8px 16px', borderRadius: '20px', fontSize: '0.88rem', fontWeight: 600, border: '1px solid var(--border-strong)', cursor: 'pointer' }}
              >
                Edit Profile
              </button>
            )}
          </div>

          {profileSuccess && (
            <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '12px 16px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', border: '1px solid #10b981' }}>
              <CheckCircle2 size={18} /> {profileSuccess}
            </div>
          )}

          {profileError && (
            <div style={{ background: 'rgba(239, 68, 68, 0.12)', color: '#f87171', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', border: '1px solid rgba(239, 68, 68, 0.45)', fontSize: '0.9rem', fontWeight: 600 }}>
              {profileError}
            </div>
          )}

          <form onSubmit={handleProfileSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', gap: '20px', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', width: '88px', height: '88px', flexShrink: 0 }}>
                <div style={{ width: '88px', height: '88px', borderRadius: '50%', background: 'var(--card-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                  {profileData.avatarUrl ? (
                    <img src={profileData.avatarUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <span style={{ fontSize: '2.2rem', fontWeight: 800, color: '#111' }}>{profileData.name ? profileData.name.charAt(0).toUpperCase() : 'U'}</span>
                  )}
                </div>
                {isEditingProfile && (
                  <label style={{ position: 'absolute', bottom: 0, right: 0, background: 'var(--card-blue)', padding: '7px', borderRadius: '50%', cursor: 'pointer', color: '#111', boxShadow: '0 4px 6px rgba(0,0,0,0.2)' }}>
                    <Camera size={15} />
                    <input type="file" accept="image/*" onChange={handleAvatarUpload} style={{ display: 'none' }} />
                  </label>
                )}
              </div>
              <div style={{ flex: 1, minWidth: '180px' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: '0 0 4px 0', color: 'var(--foreground)' }}>{user?.name}</h3>
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>{user?.role === 'admin' ? 'Administrator' : 'User Account'}</p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  <User size={14} /> Full Name
                </label>
                <input
                  type="text"
                  value={profileData.name}
                  onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                  disabled={!isEditingProfile}
                  style={{ width: '100%', padding: '12px', background: isEditingProfile ? 'var(--border)' : 'var(--border)', border: '1px solid var(--border-strong)', borderRadius: '10px', color: isEditingProfile ? 'var(--foreground)' : 'var(--text-muted)' }}
                  required
                />
              </div>
              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  <Mail size={14} /> Email Address
                </label>
                <input
                  type="email"
                  value={profileData.email}
                  onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                  disabled={!isEditingProfile}
                  style={{ width: '100%', padding: '12px', background: isEditingProfile ? 'var(--border)' : 'var(--border)', border: '1px solid var(--border-strong)', borderRadius: '10px', color: isEditingProfile ? 'var(--foreground)' : 'var(--text-muted)' }}
                  required
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                <Shield size={14} /> Password
              </label>
              <input
                type="password"
                value={isEditingProfile ? profileData.password : '********'}
                onChange={(e) => setProfileData({ ...profileData, password: e.target.value })}
                disabled={!isEditingProfile}
                placeholder={isEditingProfile ? 'Leave blank to keep unchanged' : ''}
                style={{ width: '100%', padding: '12px', background: 'var(--border)', border: '1px solid var(--border-strong)', borderRadius: '10px', color: isEditingProfile ? 'var(--foreground)' : 'var(--text-muted)' }}
              />
            </div>

            {isEditingProfile && (
              <div style={{ display: 'flex', gap: '12px', marginTop: '6px' }}>
                <button type="button" onClick={() => { setIsEditingProfile(false); setProfileData({ name: user?.name || '', email: user?.email || '', avatarUrl: user?.avatarUrl || '', password: '' }); }} style={{ flex: 1, padding: '12px', borderRadius: '10px', background: 'var(--border-strong)', color: 'var(--foreground)', fontWeight: 600 }}>Cancel</button>
                <button type="submit" style={{ flex: 1, padding: '12px', borderRadius: '10px', background: 'var(--card-blue)', color: '#111', fontWeight: 700 }}>Save Profile</button>
              </div>
            )}
          </form>
        </div>

        {/* Notifications & Sound Alerts */}
        <div style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--foreground)' }}>
              <Bell size={20} color="var(--sidebar-yellow)" /> Real-Time Notifications &amp; Sound
            </h2>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, padding: '4px 10px', borderRadius: '999px', background: socketConnected ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)', color: socketConnected ? '#10b981' : '#f59e0b' }}>
              {socketConnected ? 'Real-Time Alerts Active' : 'Offline Mode'}
            </span>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '16px' }}>
            Plays custom alert chime (<code>/notification.mp3</code>) whenever tasks, reminders, or team broadcasts arrive.
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={toggleSound}
              style={{
                padding: '11px 18px',
                borderRadius: '12px',
                background: soundEnabled ? 'rgba(16, 185, 129, 0.15)' : 'var(--border)',
                color: soundEnabled ? '#10b981' : 'var(--foreground)',
                border: `1px solid ${soundEnabled ? '#10b981' : 'var(--border-strong)'}`,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
              {soundEnabled ? 'Notification Sound: Enabled' : 'Notification Sound: Muted'}
            </button>

            <button
              onClick={() => triggerTestNotification()}
              style={{
                padding: '11px 18px',
                borderRadius: '12px',
                background: 'var(--sidebar-yellow)',
                color: '#111',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Bell size={18} /> Test Alert &amp; Chime
            </button>
          </div>
        </div>

        {/* Mobile App & Offline Works System */}
        <div style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--foreground)' }}>
              <Smartphone size={20} color="var(--card-green)" /> Mobile App &amp; Offline Works System
            </h2>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, padding: '4px 10px', borderRadius: '999px', background: isOnline ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)', color: isOnline ? '#10b981' : '#f59e0b', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              {isOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
              {isOnline ? 'Online' : 'Offline Mode'}
            </span>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '16px', lineHeight: 1.5 }}>
            Install TICKTICK on your phone or tablet for native full-screen app layout, cached offline access, and automatic background sync when reconnected.
            {offlineReady && ' (Offline access enabled on this device.)'}
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {!isStandalone && (
              <button
                onClick={installApp}
                style={{
                  padding: '11px 18px',
                  borderRadius: '12px',
                  background: 'var(--card-green)',
                  color: '#111',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Download size={18} /> Download / Install Mobile App
              </button>
            )}

            <button
              onClick={cacheForOffline}
              style={{
                padding: '11px 18px',
                borderRadius: '12px',
                background: 'var(--border)',
                color: 'var(--foreground)',
                border: '1px solid var(--border-strong)',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Download size={18} /> Refresh Offline Cache
            </button>

            {pendingSyncCount > 0 && isOnline && (
              <button
                onClick={syncNow}
                disabled={isSyncing}
                style={{
                  padding: '11px 18px',
                  borderRadius: '12px',
                  background: 'var(--card-blue)',
                  color: '#111',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <RefreshCw size={18} /> Sync {pendingSyncCount} Pending Changes
              </button>
            )}
          </div>
        </div>

        {/* Theme Settings */}
        <div style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--foreground)' }}>
            <Monitor size={20} color="var(--card-purple)" /> Theme Preferences
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '16px' }}>
            <button
              onClick={() => handleThemeChange('dark')}
              style={{
                background: theme === 'dark' ? 'rgba(168, 85, 247, 0.14)' : 'var(--border)',
                border: `2px solid ${theme === 'dark' ? 'var(--card-purple)' : 'transparent'}`,
                padding: '22px',
                borderRadius: '14px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '10px',
                cursor: 'pointer',
                color: 'var(--foreground)',
                fontWeight: 600,
                transition: 'all 0.2s',
              }}
            >
              <Moon size={30} color={theme === 'dark' ? 'var(--card-purple)' : 'var(--text-muted)'} />
              Dark Mode
            </button>

            <button
              onClick={() => handleThemeChange('light')}
              style={{
                background: theme === 'light' ? 'rgba(245, 158, 11, 0.18)' : 'var(--border)',
                border: `2px solid ${theme === 'light' ? '#f59e0b' : 'transparent'}`,
                padding: '22px',
                borderRadius: '14px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '10px',
                cursor: 'pointer',
                color: 'var(--foreground)',
                fontWeight: 600,
                transition: 'all 0.2s',
              }}
            >
              <Sun size={30} color={theme === 'light' ? '#f59e0b' : 'var(--text-muted)'} />
              Light Mode
            </button>
          </div>
        </div>

        {/* Danger Zone */}
        <div style={{ background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.25)', padding: '24px', borderRadius: 'var(--radius-lg)' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '8px', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Trash2 size={20} /> Danger Zone
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '20px', fontSize: '0.88rem', lineHeight: 1.5 }}>
            Once you delete your data, there is no going back. This will completely wipe all tasks, categories, activity logs, and local storage data associated with your TICKTICK account.
          </p>
          <button
            onClick={handleClearData}
            style={{
              background: '#ef4444',
              color: '#fff',
              border: 'none',
              padding: '12px 22px',
              borderRadius: '10px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Trash2 size={18} /> Clear All Data
          </button>
        </div>
      </div>
    </div>
  );
}
