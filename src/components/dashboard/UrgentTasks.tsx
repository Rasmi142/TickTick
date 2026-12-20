'use client';
import React, { useState, useEffect } from 'react';
import { useTask } from '@/context/TaskContext';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import styles from './UrgentTasks.module.css';
import { Clock, ArrowUpRight, X, CheckCircle2, Users } from 'lucide-react';
import Link from 'next/link';

export const UrgentTasks = () => {
  const { tasks } = useTask();
  const {
    user,
    canEdit,
    canManageTeam,
    workspaceMode,
    workspaceRole,
    hasExternalTeam,
    sharedTeamName,
    sharedTeamRole,
    switchWorkspaceMode,
  } = useAuth();
  const [teamName, setTeamName] = useState<string>('');
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteFeedback, setInviteFeedback] = useState('');

  useEffect(() => {
    if (!user) return;
    api.get('/team')
      .then((res) => {
        if (res.data && Array.isArray(res.data.members)) {
          setTeamName(res.data.teamName || '');
          setTeamMembers(res.data.members);
        } else if (Array.isArray(res.data)) {
          setTeamMembers(res.data);
        }
      })
      .catch(() => {});
  }, [user?.name, user?.email, workspaceMode]);

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    try {
      const res = await api.post('/team/invite', { email: inviteEmail.trim(), role: 'Editor' });
      if (Array.isArray(res.data)) setTeamMembers(res.data);
      setInviteFeedback(`Invitation email sent to ${inviteEmail.trim()}`);
      setInviteEmail('');
      setTimeout(() => {
        setInviteFeedback('');
        setShowInviteModal(false);
      }, 1800);
    } catch (err: any) {
      setInviteFeedback(err?.response?.data?.message || 'Failed to send invitation');
    }
  };

  // Prioritize high-priority incomplete tasks, then earliest deadline
  const urgentTasks = [...tasks]
    .filter((t) => t.status !== 'completed')
    .sort((a, b) => {
      const weight = (p: string) => (p === 'high' ? 0 : p === 'medium' ? 1 : 2);
      const diff = weight(a.priority) - weight(b.priority);
      if (diff !== 0) return diff;
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    })
    .slice(0, 3);

  const cardColors = ['bg-pink', 'bg-purple', 'bg-blue', 'bg-green'];

  const getProgressPercent = (task: any) => {
    if (Array.isArray(task.subtasks) && task.subtasks.length > 0) {
      const done = task.subtasks.filter((s: any) => s.isCompleted).length;
      return Math.round((done / task.subtasks.length) * 100);
    }
    if (task.status === 'completed') return 100;
    if (task.status === 'in-progress') return 50;
    return 0;
  };

  const hasTeamMembers = teamMembers.length > 1;
  const isPersonalAccount = workspaceMode === 'personal';
  const resolvedTeamName = isPersonalAccount
    ? `${user?.name || 'My'}'s Private Account`
    : hasTeamMembers
    ? teamName || sharedTeamName || 'Team Workspace'
    : teamName || 'Personal Workspace';

  return (
    <div className={styles.urgentContainer} style={{ background: 'var(--panel-bg)', borderRadius: 'var(--radius-lg)' }}>
      <div className={styles.header}>
        <div className={styles.titleWrap} style={{ flexWrap: 'wrap' }}>
          <span className="text-muted text-sm">
            {isPersonalAccount ? 'Private:' : 'Workspace:'}
          </span>
          <Link href="/team" className={styles.teamTag} title="Open Team Management">
            <span className={styles.teamAvatar}>
              {resolvedTeamName ? resolvedTeamName.charAt(0).toUpperCase() : <Users size={13} />}
            </span>
            <span>
              {resolvedTeamName}
              {!isPersonalAccount && hasTeamMembers ? ` (${teamMembers.length})` : ''}
            </span>
          </Link>
          {!canEdit && (
            <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '999px', background: 'rgba(245, 158, 11, 0.16)', color: '#f59e0b' }}>
              {workspaceRole} (View Only)
            </span>
          )}
          {hasExternalTeam && (
            <button
              onClick={() => switchWorkspaceMode(isPersonalAccount ? 'team' : 'personal')}
              style={{
                fontSize: '0.73rem',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: '999px',
                background: isPersonalAccount ? 'rgba(195, 148, 255, 0.18)' : 'rgba(16, 185, 129, 0.16)',
                color: isPersonalAccount ? 'var(--card-purple)' : '#10b981',
                border: '1px solid var(--border-strong)',
              }}
            >
              {isPersonalAccount
                ? `Open ${sharedTeamName || 'Team'} (${sharedTeamRole || 'Member'})`
                : 'Switch to My Private Account'}
            </button>
          )}
        </div>
      </div>

      <h2 className={styles.title}>Urgent Tasks ({urgentTasks.length})</h2>

      <div className={styles.taskList}>
        {urgentTasks.length === 0 ? (
          <p className="text-muted text-center py-4">No urgent tasks.</p>
        ) : (
          urgentTasks.map((task, index) => {
            const colorClass = cardColors[index % cardColors.length];
            const progress = getProgressPercent(task);
            const deadlineDate = new Date(task.deadline);
            const statusLabel =
              task.status === 'in-progress'
                ? 'In progress'
                : task.status === 'completed'
                ? 'Completed'
                : 'Pending';

            const assignees = Array.isArray(task.assignees) ? task.assignees.filter(Boolean) : [];

            return (
              <div key={task.id} className={`${styles.taskCard} ${colorClass}`}>
                <div className={styles.cardTop}>
                  <div className={styles.timeInfo}>
                    <Clock size={14} />
                    <span>
                      {deadlineDate.toLocaleDateString()} •{' '}
                      {deadlineDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <Link href={`/tasks/${task.id}`} className={styles.arrowBtn} title="View task details">
                    <ArrowUpRight size={18} />
                  </Link>
                </div>

                <h3 className={styles.taskTitle}>{task.title}</h3>

                <div className={styles.cardMiddle}>
                  {assignees.length > 0 ? (
                    <>
                      <span className="text-muted text-sm" style={{ color: '#333' }}>Assigned:</span>
                      <div className={styles.members}>
                        {assignees.slice(0, 3).map((person: string, i: number) => (
                          <div
                            key={i}
                            className={styles.memberAvatar}
                            title={person}
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.68rem', fontWeight: 700, color: '#fff' }}
                          >
                            {person.charAt(0).toUpperCase()}
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <span className="text-muted text-sm" style={{ color: '#333' }}>Unassigned</span>
                  )}
                  {canManageTeam && (
                    <button className={styles.inviteBtn} style={{ color: '#111' }} onClick={() => setShowInviteModal(true)}>
                      + Invite Member
                    </button>
                  )}
                </div>

                <div className={styles.cardBottom}>
                  <span className={`${styles.statusBadge} bg-panel text-white`}>
                    {statusLabel}
                  </span>
                  <div className={styles.progressWrap}>
                    <div className={styles.progressBar}>
                      <div className={styles.progressFill} style={{ width: `${progress}%` }} />
                    </div>
                    <span>{progress}%</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {showInviteModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}>
          <div className="hide-scrollbar" style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: '16px', width: '100%', maxWidth: '400px', maxHeight: '85vh', overflowY: 'auto', border: '1px solid var(--border-strong)', color: 'var(--foreground)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 600 }}>Invite Team Member</h3>
              <button onClick={() => setShowInviteModal(false)} style={{ color: 'var(--text-muted)' }}><X size={20} /></button>
            </div>
            {inviteFeedback && (
              <div style={{ padding: '10px 12px', borderRadius: '8px', background: 'rgba(16,185,129,0.15)', color: '#10b981', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem' }}>
                <CheckCircle2 size={16} /> {inviteFeedback}
              </div>
            )}
            <form onSubmit={sendInvite}>
              <input
                type="email"
                placeholder="Enter email address..."
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'var(--border)', color: 'var(--foreground)', marginBottom: '16px' }}
                required
              />
              <button type="submit" style={{ width: '100%', padding: '12px', background: 'var(--card-blue)', color: '#111', fontWeight: 700, borderRadius: '8px' }}>
                Send Invitation Email
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
