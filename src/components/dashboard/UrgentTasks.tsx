'use client';
import React, { useState } from 'react';
import { useTask } from '@/context/TaskContext';
import styles from './UrgentTasks.module.css';
import { Clock, Users, Link as LinkIcon, ArrowUpRight, X } from 'lucide-react';
import Link from 'next/link';

export const UrgentTasks = () => {
  const { tasks } = useTask();

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');

  const sendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (inviteEmail) {
      alert(`Invitation sent to ${inviteEmail}!`);
      setShowInviteModal(false);
      setInviteEmail('');
    }
  };

  // Get high priority pending tasks
  const urgentTasks = tasks
    .filter(t => t.status !== 'completed')
    // We can simulate urgency if there are no high priority tasks
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .slice(0, 3);

  // Mock colors matching the design
  const cardColors = ['bg-pink', 'bg-purple', 'bg-blue', 'bg-green'];

  return (
    <div className={`${styles.urgentContainer}`} style={{ background: 'var(--panel-bg)', borderRadius: 'var(--radius-lg)' }}>
      <div className={styles.header}>
        <div className={styles.titleWrap}>
          <span className="text-muted text-sm">My Team:</span>
          <div className={styles.teamTag}>
            <span className={styles.teamAvatar}>F</span>
            <span>FlexTeam</span>
          </div>
        </div>
      </div>

      <h2 className={styles.title}>Urgent Tasks ({urgentTasks.length})</h2>

      <div className={styles.taskList}>
        {urgentTasks.length === 0 ? (
          <p className="text-muted text-center py-4">No urgent tasks.</p>
        ) : (
          urgentTasks.map((task, index) => {
            const colorClass = cardColors[index % cardColors.length];
            return (
              <div key={task.id} className={`${styles.taskCard} ${colorClass}`}>
                <div className={styles.cardTop}>
                  <div className={styles.timeInfo}>
                    <Clock size={14} />
                    <span>09:00 - 12:00</span>
                  </div>
                  <Link href={`/tasks/${task.id}`} className={styles.arrowBtn}>
                    <ArrowUpRight size={18} />
                  </Link>
                </div>
                
                <h3 className={styles.taskTitle}>{task.title}</h3>
                
                <div className={styles.cardMiddle}>
                  <span className="text-muted text-sm">Members:</span>
                  <div className={styles.members}>
                    <div className={styles.memberAvatar}></div>
                    <div className={styles.memberAvatar}></div>
                  </div>
                  <button className={styles.inviteBtn} onClick={() => setShowInviteModal(true)}>+ Invitation</button>
                </div>

                <div className={styles.cardBottom}>
                  <span className={`${styles.statusBadge} bg-panel text-white`}>
                    In progress
                  </span>
                  <div className={styles.progressWrap}>
                    <div className={styles.progressBar}>
                      <div className={styles.progressFill} style={{width: '67%'}}></div>
                    </div>
                    <span>67%</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {showInviteModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="hide-scrollbar" style={{ background: '#262635', padding: '24px', borderRadius: '16px', width: '90%', maxWidth: '400px', maxHeight: '85vh', overflowY: 'auto', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 600 }}>Invite Team Member</h3>
              <button onClick={() => setShowInviteModal(false)} style={{ color: 'var(--text-muted)' }}><X size={20} /></button>
            </div>
            <form onSubmit={sendInvite}>
              <input 
                type="email" 
                placeholder="Enter email address..." 
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'rgba(255,255,255,0.05)', color: 'white', marginBottom: '16px' }}
                required
              />
              <button type="submit" style={{ width: '100%', padding: '12px', background: 'var(--card-blue)', color: '#111', fontWeight: 600, borderRadius: '8px' }}>Send Invitation</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
