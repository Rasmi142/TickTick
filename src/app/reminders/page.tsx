'use client';
import React, { useState, useEffect } from 'react';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useTask } from '@/context/TaskContext';
import { useNotification } from '@/context/NotificationContext';
import {
  Mail,
  Clock,
  Send,
  ShieldAlert,
  CheckCircle2,
  Bell,
  BellOff,
  Plus,
  Trash2,
  Moon,
  ExternalLink,
  Power,
  Calendar,
} from 'lucide-react';
import styles from '../tasks/Tasks.module.css';

interface ReminderRule {
  id: string;
  label: string;
  time: string;
  days?: string[];
  specificDate?: string;
  type: 'daily' | 'overdue' | 'urgent' | 'due_today';
  channel: 'both' | 'email' | 'in_app';
  enabled: boolean;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function RemindersPage() {
  const { user } = useAuth();
  const { tasks } = useTask();
  const { fetchNotifications } = useNotification();

  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [dueLeadMinutes, setDueLeadMinutes] = useState(60);
  const [quietHoursEnabled, setQuietHoursEnabled] = useState(false);
  const [quietHoursStart, setQuietHoursStart] = useState('22:00');
  const [quietHoursEnd, setQuietHoursEnd] = useState('07:00');
  const [reminders, setReminders] = useState<ReminderRule[]>([]);

  // Add New Alarm / Reminder Form
  const [newLabel, setNewLabel] = useState('');
  const [newTime, setNewTime] = useState('09:00');
  const [newDays, setNewDays] = useState<string[]>([...WEEKDAYS]);
  const [newSpecificDate, setNewSpecificDate] = useState('');
  const [newType, setNewType] = useState<'daily' | 'overdue' | 'urgent' | 'due_today'>('daily');
  const [newChannel, setNewChannel] = useState<'both' | 'email' | 'in_app'>('both');

  const [savedMsg, setSavedMsg] = useState('');
  const [sendingNow, setSendingNow] = useState(false);
  const [emailPreviewUrl, setEmailPreviewUrl] = useState<string | null>(null);

  const hydratePrefs = (data: any) => {
    if (!data) return;
    setRemindersEnabled(data.remindersEnabled ?? true);
    setEmailNotifications(data.emailNotifications ?? true);
    setDueLeadMinutes(data.dueLeadMinutes ?? 60);
    setQuietHoursEnabled(data.quietHoursEnabled ?? false);
    setQuietHoursStart(data.quietHoursStart || '22:00');
    setQuietHoursEnd(data.quietHoursEnd || '07:00');
    if (Array.isArray(data.reminders)) setReminders(data.reminders);
  };

  useEffect(() => {
    api.get('/reminders')
      .then((res) => hydratePrefs(res.data))
      .catch(() => {});
  }, []);

  const flashMsg = (msg: string) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(''), 4000);
  };

  const toggleDayInForm = (day: string) => {
    setNewDays((prev) =>
      prev.includes(day) ? (prev.length > 1 ? prev.filter((d) => d !== day) : prev) : [...prev, day]
    );
  };

  const handleToggleMasterReminders = async () => {
    const nextVal = !remindersEnabled;
    setRemindersEnabled(nextVal);
    try {
      const res = await api.put('/reminders/preferences', { remindersEnabled: nextVal });
      hydratePrefs(res.data);
      fetchNotifications();
      flashMsg(nextVal ? 'All task reminders & alarms are now active.' : 'All reminders turned OFF.');
    } catch {
      flashMsg('Failed to update reminder status');
    }
  };

  const handleSaveGlobalPrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.put('/reminders/preferences', {
        remindersEnabled,
        emailNotifications,
        dueLeadMinutes,
        quietHoursEnabled,
        quietHoursStart,
        quietHoursEnd,
      });
      hydratePrefs(res.data);
      fetchNotifications();
      flashMsg('Smart reminder settings saved!');
    } catch {
      flashMsg('Failed to save preferences');
    }
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    try {
      const res = await api.post('/reminders', {
        label: newLabel.trim(),
        time: newTime,
        days: newSpecificDate ? [] : newDays,
        specificDate: newSpecificDate,
        type: newType,
        channel: newChannel,
        enabled: true,
      });
      hydratePrefs(res.data);
      const addedTitle = newLabel.trim();
      setNewLabel('');
      setNewSpecificDate('');
      flashMsg(
        `Alarm "${addedTitle}" set for ${newTime} (${newSpecificDate || newDays.join(', ')})`
      );
    } catch {
      flashMsg('Failed to add reminder alarm');
    }
  };

  const handleToggleRule = async (rule: ReminderRule) => {
    try {
      const res = await api.put(`/reminders/${rule.id}`, { enabled: !rule.enabled });
      hydratePrefs(res.data);
    } catch {
      flashMsg('Failed to toggle reminder');
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    try {
      const res = await api.delete(`/reminders/${ruleId}`);
      hydratePrefs(res.data);
      flashMsg('Reminder removed');
    } catch {
      flashMsg('Failed to delete reminder');
    }
  };

  const handleSendReminderNow = async (rule?: ReminderRule) => {
    if (!remindersEnabled) {
      flashMsg('Reminders are currently turned OFF. Turn them ON first to send.');
      return;
    }
    setSendingNow(true);
    setEmailPreviewUrl(null);
    try {
      const res = await api.post('/reminders/send-now', {
        reminderType: rule?.type || 'daily',
        reminderLabel: rule?.label || 'Instant Task Summary',
        channel: rule?.channel || 'both',
      });
      flashMsg('Reminder email and in-app alert sent!');
      if (res.data?.emailResult?.previewUrl) {
        setEmailPreviewUrl(res.data.emailResult.previewUrl);
      }
      fetchNotifications();
    } catch {
      flashMsg('Failed to send reminder');
    } finally {
      setSendingNow(false);
    }
  };

  const activePendingTasks = tasks
    .filter((t) => t.status !== 'completed')
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .slice(0, 5);

  return (
    <div className={styles.container} style={{ maxWidth: '1040px', margin: '0 auto', paddingBottom: '40px' }}>
      <header className={styles.header} style={{ flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="text-gradient">Smart Alarms &amp; Reminders</h1>
          <p className={styles.subtitle}>
            Set recurring alarms for specific days of the week or exact dates — triggers automatically with sound, in-app alerts, and email.
          </p>
        </div>

        {/* Master ON / OFF Switch */}
        <button
          onClick={handleToggleMasterReminders}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '11px 20px',
            borderRadius: '999px',
            fontWeight: 700,
            background: remindersEnabled ? 'rgba(16, 185, 129, 0.16)' : 'rgba(239, 68, 68, 0.16)',
            color: remindersEnabled ? '#10b981' : '#ef4444',
            border: `1.5px solid ${remindersEnabled ? '#10b981' : '#ef4444'}`,
          }}
        >
          {remindersEnabled ? <Bell size={18} /> : <BellOff size={18} />}
          {remindersEnabled ? 'Alarms & Reminders: ON' : 'Alarms & Reminders: OFF'}
        </button>
      </header>

      {savedMsg && (
        <div style={{ background: 'rgba(16, 185, 129, 0.12)', border: '1px solid #10b981', color: '#10b981', padding: '12px 16px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
            <CheckCircle2 size={18} /> {savedMsg}
          </span>
          {emailPreviewUrl && (
            <a
              href={emailPreviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--card-blue)', fontWeight: 700, fontSize: '0.88rem' }}
            >
              <ExternalLink size={15} /> View Sent Email Copy
            </a>
          )}
        </div>
      )}

      {/* Multiple Custom Alarm Schedules */}
      <div style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-strong)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', margin: 0, color: 'var(--foreground)' }}>
            <Clock size={20} color="var(--sidebar-yellow)" /> Scheduled Alarms ({reminders.length})
          </h2>
          <button
            onClick={() => handleSendReminderNow()}
            disabled={sendingNow || !remindersEnabled}
            style={{
              background: remindersEnabled ? 'var(--sidebar-yellow)' : 'var(--border)',
              color: remindersEnabled ? '#111' : 'var(--text-muted)',
              padding: '9px 16px',
              borderRadius: '999px',
              fontWeight: 700,
              fontSize: '0.85rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Send size={14} /> {sendingNow ? 'Sending...' : 'Send Summary Now'}
          </button>
        </div>

        {/* Add New Alarm Rule */}
        <form
          onSubmit={handleAddRule}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            marginBottom: '22px',
            padding: '16px',
            borderRadius: '14px',
            background: 'var(--border)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
            <input
              type="text"
              placeholder="Alarm name (e.g. Morning Standup)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              required
              style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'var(--panel-bg)', color: 'var(--foreground)', fontSize: '0.9rem' }}
            />
            <input
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'var(--panel-bg)', color: 'var(--foreground)', fontSize: '0.9rem' }}
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as any)}
              style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'var(--panel-bg)', color: 'var(--foreground)', fontSize: '0.9rem' }}
            >
              <option value="daily">All Pending Tasks</option>
              <option value="urgent">High Priority Only</option>
              <option value="due_today">Due Today</option>
              <option value="overdue">Overdue Only</option>
            </select>
            <select
              value={newChannel}
              onChange={(e) => setNewChannel(e.target.value as any)}
              style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'var(--panel-bg)', color: 'var(--foreground)', fontSize: '0.9rem' }}
            >
              <option value="both">Email &amp; In-App</option>
              <option value="email">Email Only</option>
              <option value="in_app">In-App Only</option>
            </select>
          </div>

          {/* Specific Day Selection (Like Phone Alarm) OR Specific Calendar Date */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)', marginRight: '4px' }}>Repeat Days:</span>
              {WEEKDAYS.map((day) => {
                const active = !newSpecificDate && newDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => {
                      setNewSpecificDate('');
                      toggleDayInForm(day);
                    }}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '999px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      background: active ? 'var(--sidebar-yellow)' : 'var(--panel-bg)',
                      color: active ? '#111' : 'var(--foreground)',
                      border: '1px solid var(--border-strong)',
                    }}
                  >
                    {day}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setNewSpecificDate('');
                  setNewDays(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
                }}
                style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--card-blue)', padding: '4px 8px' }}
              >
                Weekdays
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewSpecificDate('');
                  setNewDays([...WEEKDAYS]);
                }}
                style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--card-blue)', padding: '4px 8px' }}
              >
                Every Day
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Calendar size={14} /> Or Specific Date:
              </span>
              <input
                type="date"
                value={newSpecificDate}
                onChange={(e) => setNewSpecificDate(e.target.value)}
                style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'var(--panel-bg)', color: 'var(--foreground)', fontSize: '0.84rem' }}
              />
              {newSpecificDate && (
                <button
                  type="button"
                  onClick={() => setNewSpecificDate('')}
                  style={{ fontSize: '0.76rem', color: '#f87171', fontWeight: 600 }}
                >
                  Clear Date
                </button>
              )}
              <button
                type="submit"
                style={{
                  background: 'var(--card-blue)',
                  color: '#111',
                  fontWeight: 700,
                  padding: '9px 16px',
                  borderRadius: '8px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Plus size={16} /> Add Alarm
              </button>
            </div>
          </div>
        </form>

        {/* Active Reminder Rules List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {reminders.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '16px 0' }}>
              No alarms configured yet. Add one above!
            </p>
          ) : (
            reminders.map((rule) => {
              const daysLabel = rule.specificDate
                ? `Date: ${rule.specificDate}`
                : !rule.days || rule.days.length === 0 || rule.days.length === 7
                ? 'Every Day'
                : rule.days.join(', ');

              return (
                <div
                  key={rule.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '12px',
                    padding: '14px 16px',
                    borderRadius: '14px',
                    background: 'var(--border)',
                    border: '1px solid var(--border-strong)',
                    opacity: rule.enabled && remindersEnabled ? 1 : 0.55,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#111', background: 'var(--card-blue)', padding: '5px 12px', borderRadius: '10px' }}>
                      {rule.time}
                    </span>
                    <div>
                      <h4 style={{ margin: 0, fontWeight: 700, color: 'var(--foreground)' }}>{rule.label}</h4>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        <strong>{daysLabel}</strong> • Scope: {rule.type.replace('_', ' ')} • Channel:{' '}
                        {rule.channel === 'both' ? 'Email + In-App' : rule.channel === 'email' ? 'Email' : 'In-App'}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      onClick={() => handleSendReminderNow(rule)}
                      disabled={!remindersEnabled || sendingNow}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '999px',
                        background: 'var(--panel-bg)',
                        border: '1px solid var(--border-strong)',
                        color: 'var(--foreground)',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                      }}
                      title="Test this alarm right now"
                    >
                      Run Now
                    </button>
                    <button
                      onClick={() => handleToggleRule(rule)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '999px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        background: rule.enabled ? 'rgba(16,185,129,0.16)' : 'rgba(239,68,68,0.14)',
                        color: rule.enabled ? '#10b981' : '#ef4444',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Power size={13} /> {rule.enabled ? 'ON' : 'OFF'}
                    </button>
                    <button
                      onClick={() => handleDeleteRule(rule.id)}
                      style={{ color: '#ef4444', padding: '6px' }}
                      title="Delete alarm"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Grid: Smart Lead Time / Quiet Hours + Email Digest Preview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
        <div style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-strong)' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--foreground)' }}>
            <Moon size={19} color="var(--card-purple)" /> Deadline Lead Time &amp; Quiet Hours
          </h2>

          <form onSubmit={handleSaveGlobalPrefs} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600, fontSize: '0.9rem', color: 'var(--foreground)' }}>
                Alert Before Task Deadline
              </label>
              <select
                value={dueLeadMinutes}
                onChange={(e) => setDueLeadMinutes(Number(e.target.value))}
                style={{ width: '100%', padding: '11px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'var(--input-bg)', color: 'var(--foreground)' }}
              >
                <option value={15}>15 minutes before due</option>
                <option value={30}>30 minutes before due</option>
                <option value={60}>1 hour before due</option>
                <option value={180}>3 hours before due</option>
                <option value={1440}>24 hours before due</option>
              </select>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.92rem', fontWeight: 600, color: 'var(--foreground)' }}>
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                style={{ width: '17px', height: '17px' }}
              />
              Send Email Alerts (alongside in-app notifications)
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.92rem', fontWeight: 600, color: 'var(--foreground)' }}>
              <input
                type="checkbox"
                checked={quietHoursEnabled}
                onChange={(e) => setQuietHoursEnabled(e.target.checked)}
                style={{ width: '17px', height: '17px' }}
              />
              Enable Do-Not-Disturb Quiet Hours
            </label>

            {quietHoursEnabled && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Quiet Start</label>
                  <input
                    type="time"
                    value={quietHoursStart}
                    onChange={(e) => setQuietHoursStart(e.target.value)}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'var(--input-bg)', color: 'var(--foreground)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Quiet End</label>
                  <input
                    type="time"
                    value={quietHoursEnd}
                    onChange={(e) => setQuietHoursEnd(e.target.value)}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'var(--input-bg)', color: 'var(--foreground)' }}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              style={{
                background: 'linear-gradient(135deg, var(--card-blue), var(--card-purple))',
                color: '#111',
                border: 'none',
                padding: '12px',
                borderRadius: '10px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Save Smart Settings
            </button>
          </form>
        </div>

        {/* Live Email Digest Preview */}
        <div style={{ background: '#f8fafc', padding: 0, borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border-strong)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ background: '#e2e8f0', padding: '12px 16px', display: 'flex', gap: '8px', borderBottom: '1px solid #cbd5e1' }}>
            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#f87171' }} />
            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#fbbf24' }} />
            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#34d399' }} />
          </div>

          <div style={{ padding: '24px', flex: 1, color: '#334155' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '18px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
              <Mail size={24} color="#2563eb" />
              <div>
                <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>To: {user?.email || 'you@example.com'}</p>
                <p style={{ fontWeight: 700, margin: 0 }}>Subject: TICKTICK Task Alarm</p>
              </div>
            </div>

            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '10px', color: '#0f172a' }}>
              Hello {user?.name || 'User'},
            </h3>

            <div style={{ background: '#fff', border: '1px solid #e2e8f0', padding: '16px', borderRadius: '10px', marginBottom: '14px' }}>
              <h4 style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', marginTop: 0 }}>
                <ShieldAlert size={16} /> Active Pending Tasks ({activePendingTasks.length})
              </h4>
              {activePendingTasks.length === 0 ? (
                <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>All caught up! No pending tasks.</p>
              ) : (
                <ul style={{ paddingLeft: '20px', margin: 0, fontSize: '0.88rem', lineHeight: 1.75 }}>
                  {activePendingTasks.map((t) => (
                    <li key={t.id}>
                      <strong>{t.title}</strong> ({t.priority.toUpperCase()} — Due {new Date(t.deadline).toLocaleDateString()})
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#475569' }}>
              <Bell size={15} color="#2563eb" />
              <span>Triggers automatically at scheduled days &amp; times in your Notification Center.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
