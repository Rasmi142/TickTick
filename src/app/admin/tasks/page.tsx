'use client';
import React, { useEffect, useState } from 'react';
import api from '@/services/api';
import { Task } from '@/types';
import { Calendar, Tag, AlertCircle, CheckCircle2 } from 'lucide-react';
import styles from '../../tasks/Tasks.module.css';

export default function AdminTasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterUser, setFilterUser] = useState('all');

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const res = await api.get('/admin/tasks');
        setTasks(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchTasks();
  }, []);

  const uniqueUsers = Array.from(new Set(tasks.map(t => t.userId)));
  const filteredTasks = filterUser === 'all' ? tasks : tasks.filter(t => t.userId === filterUser);

  if (loading) return <div className={styles.container}>Loading Tasks...</div>;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className="text-gradient">Task Monitoring</h1>
          <p className={styles.subtitle}>View and monitor all tasks across the system.</p>
        </div>
      </header>

      <div style={{ marginBottom: '24px', display: 'flex', gap: '16px', background: 'var(--panel-bg)', padding: '16px', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Filter by User ID</label>
          <select 
            value={filterUser} 
            onChange={e => setFilterUser(e.target.value)}
            style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'rgba(0,0,0,0.02)' }}
          >
            <option value="all">All Users</option>
            {uniqueUsers.map(id => <option key={id} value={id}>{id}</option>)}
          </select>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {filteredTasks.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '32px' }}>No tasks found.</p>
        ) : (
          filteredTasks.map(task => (
            <div key={task.id || task._id} style={{ background: 'var(--panel-bg)', padding: '20px', borderRadius: 'var(--radius-lg)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: `4px solid ${task.status === 'completed' ? '#10b981' : task.priority === 'high' ? '#ef4444' : '#3b82f6'}` }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '8px' }}>{task.title}</h3>
                <div style={{ display: 'flex', gap: '16px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><AlertCircle size={14} /> Priority: {task.priority}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><CheckCircle2 size={14} /> Status: {task.status}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Calendar size={14} /> Deadline: {new Date(task.deadline).toLocaleDateString()}</span>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>User ID</p>
                <p style={{ fontWeight: 600, background: 'rgba(0,0,0,0.05)', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem' }}>{task.userId}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
