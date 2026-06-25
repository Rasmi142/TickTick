'use client';
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Users, Trash2, Power, ShieldAlert } from 'lucide-react';
import styles from '../tasks/Tasks.module.css';

interface AdminStats {
  totalUsers: number;
  totalTasks: number;
  totalCategories: number;
  totalNotifications: number;
}

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export default function AdminPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.role !== 'admin') {
      router.push('/');
      return;
    }

    const fetchAdminData = async () => {
      try {
        const [statsRes, usersRes] = await Promise.all([
          api.get('/admin/stats'),
          api.get('/admin/users')
        ]);
        setStats(statsRes.data);
        setUsers(usersRes.data);
      } catch (error) {
        console.error('Failed to fetch admin data', error);
      } finally {
        setLoading(false);
      }
    };

    if (user?.role === 'admin') {
      fetchAdminData();
    }
  }, [user, router]);

  const toggleUserStatus = async (id: string) => {
    try {
      await api.put(`/admin/users/${id}/status`);
      setUsers(users.map(u => u._id === id ? { ...u, isActive: !u.isActive } : u));
    } catch (error) {
      console.error('Failed to toggle status', error);
    }
  };

  const deleteUser = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this user and all their data?')) {
      try {
        await api.delete(`/admin/users/${id}`);
        setUsers(users.filter(u => u._id !== id));
      } catch (error) {
        console.error('Failed to delete user', error);
      }
    }
  };

  if (!user || user.role !== 'admin') return null;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className="text-gradient">Admin Dashboard</h1>
          <p className={styles.subtitle}>Manage platform users and statistics.</p>
        </div>
      </header>

      {loading ? (
        <p>Loading admin data...</p>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px', marginBottom: '32px' }}>
            <div style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: 'var(--radius-lg)' }} className="animate-scale-in">
              <h3 style={{ color: 'var(--text-muted)', marginBottom: '8px', fontSize: '1.1rem' }}>Total Users</h3>
              <p style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{stats?.totalUsers}</p>
            </div>
            <div onClick={() => router.push('/admin/tasks')} style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: 'var(--radius-lg)', cursor: 'pointer', border: '1px solid transparent', transition: 'border 0.2s' }} className="animate-scale-in delay-100" onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--card-blue)'} onMouseOut={(e) => e.currentTarget.style.borderColor = 'transparent'}>
              <h3 style={{ color: 'var(--text-muted)', marginBottom: '8px', fontSize: '1.1rem' }}>Total Tasks</h3>
              <p style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{stats?.totalTasks}</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--card-blue)', marginTop: '8px', fontWeight: 600 }}>Manage Tasks &rarr;</p>
            </div>
            <div onClick={() => router.push('/admin/categories')} style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: 'var(--radius-lg)', cursor: 'pointer', border: '1px solid transparent', transition: 'border 0.2s' }} className="animate-scale-in delay-200" onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--card-pink)'} onMouseOut={(e) => e.currentTarget.style.borderColor = 'transparent'}>
              <h3 style={{ color: 'var(--text-muted)', marginBottom: '8px', fontSize: '1.1rem' }}>Categories</h3>
              <p style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{stats?.totalCategories}</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--card-pink)', marginTop: '8px', fontWeight: 600 }}>Manage Categories &rarr;</p>
            </div>
            <div onClick={() => router.push('/admin/notifications')} style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: 'var(--radius-lg)', cursor: 'pointer', border: '1px solid transparent', transition: 'border 0.2s' }} className="animate-scale-in delay-200" onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--card-purple)'} onMouseOut={(e) => e.currentTarget.style.borderColor = 'transparent'}>
              <h3 style={{ color: 'var(--text-muted)', marginBottom: '8px', fontSize: '1.1rem' }}>Notifications</h3>
              <p style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{stats?.totalNotifications}</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--card-purple)', marginTop: '8px', fontWeight: 600 }}>Manage Alerts &rarr;</p>
            </div>
          </div>

          <div style={{ background: 'var(--panel-bg)', padding: '32px', borderRadius: 'var(--radius-lg)' }}>
            <h2 style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Users size={24} /> User Management
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-strong)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '16px' }}>Name</th>
                    <th style={{ padding: '16px' }}>Email</th>
                    <th style={{ padding: '16px' }}>Role</th>
                    <th style={{ padding: '16px' }}>Status</th>
                    <th style={{ padding: '16px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u._id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '16px', fontWeight: 600 }}>
                        {u.name} {u._id === user.id && '(You)'}
                      </td>
                      <td style={{ padding: '16px', color: 'var(--text-muted)' }}>{u.email}</td>
                      <td style={{ padding: '16px' }}>
                        <span style={{ 
                          padding: '4px 12px', 
                          borderRadius: '16px', 
                          fontSize: '0.85rem',
                          fontWeight: 600,
                          background: u.role === 'admin' ? 'rgba(168, 85, 247, 0.1)' : 'rgba(0,0,0,0.05)',
                          color: u.role === 'admin' ? '#a855f7' : 'var(--text-muted)'
                        }}>
                          {u.role.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: '16px' }}>
                        <span style={{ 
                          color: u.isActive ? '#10b981' : '#f87171',
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}>
                          <span style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            background: u.isActive ? '#10b981' : '#f87171'
                          }}></span>
                          {u.isActive ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td style={{ padding: '16px', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <button 
                          onClick={() => router.push(`/admin/users/${u._id}`)} 
                          style={{ 
                            color: 'var(--card-blue)', 
                            background: 'rgba(59, 130, 246, 0.1)', 
                            padding: '8px 16px',
                            borderRadius: '8px',
                            cursor: 'pointer', 
                            border: 'none',
                            fontWeight: 600
                          }}
                        >
                          View
                        </button>
                        {u._id !== user.id && (
                          <>
                            <button 
                              onClick={() => toggleUserStatus(u._id)} 
                              style={{ 
                                color: u.isActive ? '#f59e0b' : '#10b981', 
                                background: 'rgba(0,0,0,0.05)', 
                                padding: '8px',
                                borderRadius: '8px',
                                cursor: 'pointer', 
                                border: 'none',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              title={u.isActive ? "Deactivate User" : "Activate User"}
                            >
                              <Power size={18} />
                            </button>
                            <button 
                              onClick={() => deleteUser(u._id)} 
                              style={{ 
                                color: '#ef4444', 
                                background: 'rgba(239, 68, 68, 0.1)', 
                                padding: '8px',
                                borderRadius: '8px',
                                cursor: 'pointer', 
                                border: 'none',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              title="Delete User"
                            >
                              <Trash2 size={18} />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
