'use client';
import React, { useEffect, useState } from 'react';
import api from '@/services/api';
import { useRouter } from 'next/navigation';
import { ArrowLeft, User, Activity, Calendar, Clock, CheckSquare } from 'lucide-react';
import styles from '../../../tasks/Tasks.module.css';

export default function AdminUserDetailsPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await api.get(`/admin/users/${params.id}`);
        setUser(res.data);
      } catch (err) {
        console.error(err);
        router.push('/admin/users');
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [params.id, router]);

  if (loading) return <div className={styles.container}>Loading User Details...</div>;
  if (!user) return <div className={styles.container}>User not found.</div>;

  return (
    <div className={styles.container} style={{ maxWidth: '900px', margin: '0 auto' }}>
      <header className={styles.header} style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px' }}>
        <button 
          onClick={() => router.push('/admin')} // Back to admin dashboard which has users list
          style={{ background: 'var(--panel-bg)', border: 'none', padding: '12px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-gradient">User Details</h1>
          <p className={styles.subtitle}>Detailed view of user activity and assigned tasks.</p>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '32px' }}>
        
        {/* User Info Sidebar */}
        <div style={{ background: 'var(--panel-bg)', padding: '32px', borderRadius: 'var(--radius-lg)', height: 'fit-content' }}>
          <div style={{ width: '80px', height: '80px', background: 'rgba(59, 130, 246, 0.1)', color: 'var(--card-blue)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
            <User size={40} />
          </div>
          <h2 style={{ textAlign: 'center', fontSize: '1.5rem', fontWeight: 800, marginBottom: '8px' }}>{user.name}</h2>
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '24px' }}>{user.email}</p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', borderTop: '1px solid var(--border-light)', paddingTop: '24px' }}>
            <div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Role</p>
              <p style={{ fontWeight: 600, textTransform: 'capitalize' }}>{user.role}</p>
            </div>
            <div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Status</p>
              <span style={{ background: user.isActive !== false ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: user.isActive !== false ? '#10b981' : '#ef4444', padding: '4px 10px', borderRadius: '12px', fontSize: '0.85rem', fontWeight: 700 }}>
                {user.isActive !== false ? 'Active' : 'Deactivated'}
              </span>
            </div>
            <div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Total Tasks Assigned</p>
              <p style={{ fontWeight: 600, fontSize: '1.2rem' }}>{user.tasks?.length || 0}</p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* Assigned Tasks */}
          <div style={{ background: 'var(--panel-bg)', padding: '32px', borderRadius: 'var(--radius-lg)' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckSquare size={20} className="text-gradient" /> Assigned Tasks
            </h3>
            
            {(!user.tasks || user.tasks.length === 0) ? (
              <p style={{ color: 'var(--text-muted)' }}>No tasks assigned to this user.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {user.tasks.map((task: any) => (
                  <div key={task._id} style={{ border: '1px solid var(--border-light)', padding: '16px', borderRadius: '12px' }}>
                    <h4 style={{ fontWeight: 700, marginBottom: '8px' }}>{task.title}</h4>
                    <div style={{ display: 'flex', gap: '16px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      <span>Status: <strong style={{ color: task.status === 'completed' ? '#10b981' : 'inherit' }}>{task.status}</strong></span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Calendar size={14} /> {new Date(task.deadline).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Activity Logs */}
          <div style={{ background: 'var(--panel-bg)', padding: '32px', borderRadius: 'var(--radius-lg)' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity size={20} color="var(--card-purple)" /> Recent Activity
            </h3>
            
            {(!user.activity || user.activity.length === 0) ? (
              <p style={{ color: 'var(--text-muted)' }}>No recent activity for this user.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {user.activity.slice(0, 10).map((log: any) => (
                  <div key={log._id} style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <span style={{ fontWeight: 600, color: 'white', fontSize: '0.9rem' }}>{log.action}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} /> {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{log.details}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
