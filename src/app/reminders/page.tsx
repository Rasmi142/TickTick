'use client';
import React, { useState } from 'react';
import { Mail, Clock, Send, ShieldAlert } from 'lucide-react';
import styles from '../tasks/Tasks.module.css';
import { Input } from '@/components/ui/Input';

export default function RemindersPage() {
  const [reminderTime, setReminderTime] = useState('09:00');
  const [reminderType, setReminderType] = useState('daily');
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className={styles.container} style={{ maxWidth: '900px', margin: '0 auto' }}>
      <header className={styles.header}>
        <div>
          <h1 className="text-gradient">Email Reminders</h1>
          <p className={styles.subtitle}>Configure when and how you want to be notified.</p>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
        
        {/* Settings Form */}
        <div style={{ background: 'var(--panel-bg)', padding: '32px', borderRadius: 'var(--radius-lg)' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={20} className="text-gradient" /> Reminder Settings
          </h2>
          
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>Daily Reminder Time</label>
              <input 
                type="time" 
                value={reminderTime} 
                onChange={(e) => setReminderTime(e.target.value)}
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'rgba(0,0,0,0.02)', color: 'var(--text-main)', fontSize: '1rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>Reminder Type</label>
              <select 
                value={reminderType}
                onChange={(e) => setReminderType(e.target.value)}
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'rgba(0,0,0,0.02)', color: 'var(--text-main)', fontSize: '1rem' }}
              >
                <option value="daily">Daily Summary</option>
                <option value="overdue">Only Overdue Tasks</option>
                <option value="all">All Activity (Immediate)</option>
              </select>
            </div>

            <button 
              type="submit"
              style={{
                background: 'linear-gradient(135deg, var(--card-blue), var(--card-purple))',
                color: '#111',
                border: 'none',
                padding: '14px',
                borderRadius: '8px',
                fontWeight: 700,
                cursor: 'pointer',
                marginTop: '16px'
              }}
            >
              {saved ? 'Settings Saved!' : 'Save Preferences'}
            </button>
          </form>
        </div>

        {/* Mock Email Preview */}
        <div style={{ background: '#f8fafc', padding: '0', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border-strong)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ background: '#e2e8f0', padding: '12px 16px', display: 'flex', gap: '8px', borderBottom: '1px solid #cbd5e1' }}>
            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#f87171' }}></div>
            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#fbbf24' }}></div>
            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#34d399' }}></div>
          </div>
          
          <div style={{ padding: '24px', flex: 1, color: '#334155' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px', borderBottom: '1px solid #e2e8f0', paddingBottom: '16px' }}>
              <Mail size={24} color="#64748b" />
              <div>
                <p style={{ fontSize: '0.8rem', color: '#64748b' }}>From: TICKTICK Notifications</p>
                <p style={{ fontWeight: 600 }}>Subject: Your Daily Task Summary ({reminderTime})</p>
              </div>
            </div>

            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '16px', color: '#0f172a' }}>Hello User,</h3>
            <p style={{ marginBottom: '16px', lineHeight: 1.6 }}>Here is your {reminderType === 'daily' ? 'daily summary' : reminderType === 'overdue' ? 'overdue alert report' : 'activity report'} for today.</p>
            
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', padding: '16px', borderRadius: '8px', marginBottom: '16px' }}>
              <h4 style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <ShieldAlert size={16} /> Urgent Tasks
              </h4>
              <ul style={{ paddingLeft: '20px', margin: 0, fontSize: '0.9rem', lineHeight: 1.8 }}>
                <li>Complete Deliverable 3 (Overdue)</li>
                <li>Submit Final Report (Due Today)</li>
              </ul>
            </div>

            <button style={{ background: '#3b82f6', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '4px', fontWeight: 600, width: '100%', marginTop: '16px' }}>
              Open TICKTICK Dashboard
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
