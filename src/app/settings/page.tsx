'use client';
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { Moon, Sun, Trash2, Monitor, User, Mail, Shield, CheckCircle2, Camera } from 'lucide-react';
import styles from '../tasks/Tasks.module.css';

export default function SettingsPage() {
  const { user, updateProfile, logout } = useAuth();
  const router = useRouter();
  
  // Theme State
  const [theme, setTheme] = useState('dark');

  // Profile State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState({ name: '', email: '', avatarUrl: '', password: '' });
  const [profileSuccess, setProfileSuccess] = useState('');

  // Load initial data
  useEffect(() => {
    const savedTheme = localStorage.getItem('ticktick_theme') || 'dark';
    setTheme(savedTheme);
  }, []);

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        email: user.email || '',
        avatarUrl: user.avatarUrl || '',
        password: ''
      });
    }
  }, [user]);

  // Handlers
  const handleThemeChange = (newTheme: string) => {
    setTheme(newTheme);
    localStorage.setItem('ticktick_theme', newTheme);
    if (newTheme === 'light') {
      alert("Light theme selected. (Mock functionality).");
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updates = { ...profileData };
      if (!updates.password) delete (updates as any).password;
      
      await updateProfile(updates);
      setIsEditingProfile(false);
      setProfileSuccess('Profile updated successfully!');
      setTimeout(() => setProfileSuccess(''), 3000);
    } catch (error) {
      console.error('Failed to update profile', error);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileData(prev => ({ ...prev, avatarUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClearData = () => {
    if (window.confirm("Are you sure? This will delete all tasks, categories, and settings. You will be logged out.")) {
      localStorage.clear();
      logout();
      router.push('/login');
    }
  };

  return (
    <div className={`${styles.container} scroll-area animate-fade-in`} style={{ maxWidth: '800px', margin: '0 auto', paddingBottom: '40px' }}>
      <header className={styles.header} style={{ marginBottom: '32px' }}>
        <div>
          <h1 className="text-gradient" style={{ fontSize: '2.5rem', fontWeight: 800 }}>Settings</h1>
          <p className={styles.subtitle}>Manage your profile, preferences, and data.</p>
        </div>
      </header>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
        
        {/* Profile Settings */}
        <div style={{ background: 'var(--panel-bg)', padding: '32px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <User size={20} color="var(--card-blue)" /> Profile Settings
            </h2>
            {!isEditingProfile && (
              <button 
                onClick={() => setIsEditingProfile(true)}
                style={{ background: 'rgba(255,255,255,0.05)', color: 'white', padding: '8px 16px', borderRadius: '20px', fontSize: '0.9rem', fontWeight: 600, border: '1px solid var(--border-strong)', cursor: 'pointer' }}
              >
                Edit Profile
              </button>
            )}
          </div>

          {profileSuccess && (
            <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '12px 16px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px', border: '1px solid #10b981' }}>
              <CheckCircle2 size={18} /> {profileSuccess}
            </div>
          )}

          <form onSubmit={handleProfileSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', gap: '24px', alignItems: 'center', marginBottom: '24px' }}>
              <div style={{ position: 'relative', width: '100px', height: '100px' }}>
                <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: 'var(--card-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                  {profileData.avatarUrl ? (
                    <img src={profileData.avatarUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <span style={{ fontSize: '2.5rem', fontWeight: 800, color: '#111' }}>{profileData.name ? profileData.name.charAt(0).toUpperCase() : 'U'}</span>
                  )}
                </div>
                {isEditingProfile && (
                  <label style={{ position: 'absolute', bottom: 0, right: 0, background: 'var(--card-blue)', padding: '8px', borderRadius: '50%', cursor: 'pointer', color: '#111', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                    <Camera size={16} />
                    <input type="file" accept="image/*" onChange={handleAvatarUpload} style={{ display: 'none' }} />
                  </label>
                )}
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: '0 0 4px 0' }}>{user?.name}</h3>
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>{user?.role === 'admin' ? 'Administrator' : 'User Account'}</p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  <User size={14} /> Full Name
                </label>
                <input 
                  type="text" 
                  value={profileData.name}
                  onChange={(e) => setProfileData({...profileData, name: e.target.value})}
                  disabled={!isEditingProfile}
                  style={{ width: '100%', padding: '12px', background: isEditingProfile ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: isEditingProfile ? 'white' : 'var(--text-muted)' }}
                  required
                />
              </div>
              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  <Mail size={14} /> Email Address
                </label>
                <input 
                  type="email" 
                  value={profileData.email}
                  onChange={(e) => setProfileData({...profileData, email: e.target.value})}
                  disabled={!isEditingProfile}
                  style={{ width: '100%', padding: '12px', background: isEditingProfile ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: isEditingProfile ? 'white' : 'var(--text-muted)' }}
                  required
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                <Shield size={14} /> Password
              </label>
              <input 
                type="password" 
                value={isEditingProfile ? profileData.password : "********"}
                onChange={(e) => setProfileData({...profileData, password: e.target.value})}
                disabled={!isEditingProfile}
                placeholder={isEditingProfile ? "Leave blank to keep unchanged" : ""}
                style={{ width: '100%', padding: '12px', background: isEditingProfile ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: isEditingProfile ? 'white' : 'var(--text-muted)' }}
              />
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '6px' }}>
                {isEditingProfile ? "Enter a new password to change it." : "Manage your secure password."}
              </p>
            </div>

            {isEditingProfile && (
              <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                <button type="button" onClick={() => { setIsEditingProfile(false); setProfileData({ name: user?.name || '', email: user?.email || '', avatarUrl: user?.avatarUrl || '', password: '' }); }} style={{ flex: 1, padding: '12px', borderRadius: '8px', background: 'rgba(255,255,255,0.1)', color: 'white', fontWeight: 600 }}>Cancel</button>
                <button type="submit" style={{ flex: 1, padding: '12px', borderRadius: '8px', background: 'var(--card-blue)', color: '#111', fontWeight: 600 }}>Save Profile</button>
              </div>
            )}
          </form>
        </div>

        {/* Theme Settings */}
        <div style={{ background: 'var(--panel-bg)', padding: '32px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(255,255,255,0.05)' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Monitor size={20} color="var(--card-purple)" /> Theme Preferences
          </h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
            <button 
              onClick={() => handleThemeChange('dark')}
              style={{
                background: theme === 'dark' ? 'rgba(168, 85, 247, 0.1)' : 'rgba(0,0,0,0.2)',
                border: `2px solid ${theme === 'dark' ? 'var(--card-purple)' : 'transparent'}`,
                padding: '24px',
                borderRadius: '12px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
                cursor: 'pointer',
                color: 'white',
                fontWeight: 600,
                transition: 'all 0.2s'
              }}
            >
              <Moon size={32} color={theme === 'dark' ? 'var(--card-purple)' : 'var(--text-muted)'} />
              Dark Mode
            </button>

            <button 
              onClick={() => handleThemeChange('light')}
              style={{
                background: theme === 'light' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(0,0,0,0.2)',
                border: `2px solid ${theme === 'light' ? 'var(--card-yellow)' : 'transparent'}`,
                padding: '24px',
                borderRadius: '12px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
                cursor: 'pointer',
                color: 'white',
                fontWeight: 600,
                transition: 'all 0.2s'
              }}
            >
              <Sun size={32} color={theme === 'light' ? 'var(--card-yellow)' : 'var(--text-muted)'} />
              Light Mode
            </button>
          </div>
        </div>

        {/* Danger Zone */}
        <div style={{ background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '32px', borderRadius: 'var(--radius-lg)' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Trash2 size={20} /> Danger Zone
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '24px', fontSize: '0.9rem', lineHeight: 1.5 }}>
            Once you delete your data, there is no going back. This will completely wipe all tasks, categories, activity logs, and local storage data associated with your TICKTICK account.
          </p>
          <button 
            onClick={handleClearData}
            style={{
              background: '#ef4444',
              color: '#fff',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '8px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Trash2 size={18} /> Clear All Data
          </button>
        </div>

      </div>
    </div>
  );
}
