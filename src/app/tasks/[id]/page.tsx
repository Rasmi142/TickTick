'use client';
import React, { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { useTask } from '@/context/TaskContext';
import { useCategory } from '@/context/CategoryContext';
import { Task } from '@/types';
import { ArrowLeft, Calendar, Tag, AlertCircle, CheckCircle2, Clock, Users, Mail, Plus } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';

export default function TaskDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();
  const { tasks, updateTask, deleteTask, loading } = useTask();
  const { categories } = useCategory();
  const [task, setTask] = useState<Task | null>(null);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  
  // Dummy team members for demo
  const [assignedMembers, setAssignedMembers] = useState([
    { id: 1, name: 'Suhail Ahamed', avatar: 'S' },
    { id: 2, name: 'Alex Johnson', avatar: 'A' }
  ]);

  useEffect(() => {
    if (!loading) {
      const foundTask = tasks.find(t => t.id === id);
      if (foundTask) setTask(foundTask);
      else router.push('/tasks');
    }
  }, [tasks, loading, id, router]);

  if (loading || !task) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading task...</div>;
  }

  const category = categories.find(c => c.id === task.categoryId) || 
                  (typeof task.categoryId === 'object' ? task.categoryId : { categoryName: 'Uncategorized' });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString(undefined, {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  const getPriorityColor = () => {
    switch (task.priority) {
      case 'high': return '#ef4444';
      case 'medium': return '#f59e0b';
      case 'low': return '#10b981';
      default: return '#94a3b8';
    }
  };

  const isCompleted = task.status === 'completed';

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (inviteEmail) {
      setAssignedMembers([...assignedMembers, { id: Date.now(), name: inviteEmail.split('@')[0], avatar: inviteEmail.charAt(0).toUpperCase() }]);
      setInviteEmail('');
      setIsInviteModalOpen(false);
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <button 
          onClick={() => router.push('/tasks')}
          style={{ background: 'var(--panel-bg)', border: 'none', padding: '12px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <ArrowLeft size={20} />
        </button>
        <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Task Details</h1>
      </header>

      <div style={{ background: 'var(--panel-bg)', padding: '40px', borderRadius: 'var(--radius-lg)', position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '24px' }}>
          <div>
            <h2 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '8px', textDecoration: isCompleted ? 'line-through' : 'none', opacity: isCompleted ? 0.6 : 1 }}>
              {task.title}
            </h2>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(0,0,0,0.05)', padding: '6px 12px', borderRadius: '20px', fontSize: '0.9rem', fontWeight: 600 }}>
                <Tag size={16} /> {(category as any).categoryName || 'Uncategorized'}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(0,0,0,0.05)', padding: '6px 12px', borderRadius: '20px', fontSize: '0.9rem', fontWeight: 600, color: getPriorityColor() }}>
                <AlertCircle size={16} /> Priority: {task.priority.toUpperCase()}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: isCompleted ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)', padding: '6px 12px', borderRadius: '20px', fontSize: '0.9rem', fontWeight: 600, color: isCompleted ? '#10b981' : '#f59e0b' }}>
                {isCompleted ? <CheckCircle2 size={16} /> : <Clock size={16} />}
                Status: {task.status.toUpperCase()}
              </span>
            </div>
          </div>
          
          <button 
            onClick={() => updateTask(task.id, { status: isCompleted ? 'pending' : 'completed' })}
            style={{ 
              background: isCompleted ? 'rgba(0,0,0,0.05)' : '#111', 
              color: isCompleted ? '#666' : 'var(--card-yellow)', 
              border: 'none', 
              padding: '12px 24px', 
              borderRadius: '24px', 
              fontWeight: 700, 
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s'
            }}
          >
            {isCompleted ? 'Mark as Pending' : 'Mark as Completed'}
          </button>
        </div>

        <div style={{ background: 'rgba(0,0,0,0.03)', padding: '24px', borderRadius: '16px', marginBottom: '32px' }}>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '12px', color: 'var(--text-main)' }}>Description</h3>
          <p style={{ color: 'var(--text-muted)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
            {task.description || 'No description provided.'}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', borderTop: '1px solid var(--border-strong)', paddingTop: '24px' }}>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '4px' }}>Deadline</p>
            <p style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', color: (new Date(task.deadline) < new Date() && !isCompleted) ? '#ef4444' : 'var(--text-main)' }}>
              <Calendar size={18} /> {formatDate(task.deadline)}
            </p>
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '4px' }}>Created Date</p>
            <p style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={18} /> {formatDate(task.createdAt)}
            </p>
          </div>
        </div>

        <div style={{ marginTop: '32px', borderTop: '1px solid var(--border-strong)', paddingTop: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1.2rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Users size={20} /> Assigned Team
            </h3>
            <button 
              onClick={() => setIsInviteModalOpen(true)}
              style={{ background: 'rgba(255,255,255,0.05)', color: 'white', padding: '8px 16px', borderRadius: '20px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '8px', border: '1px solid var(--border-strong)', cursor: 'pointer' }}
            >
              <Plus size={16} /> Invite Member
            </button>
          </div>
          
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            {assignedMembers.map(member => (
              <div key={member.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(0,0,0,0.2)', padding: '12px 16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--card-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#111', fontWeight: 700, fontSize: '0.9rem' }}>
                  {member.avatar}
                </div>
                <span style={{ fontWeight: 500 }}>{member.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal isOpen={isInviteModalOpen} onClose={() => setIsInviteModalOpen(false)} title="Invite Team Member">
        <form onSubmit={handleInvite} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Email Address</label>
            <input 
              type="email" 
              placeholder="Enter email to invite..." 
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white' }}
              required
            />
          </div>
          <button type="submit" style={{ width: '100%', padding: '12px', background: 'var(--card-blue)', color: '#111', fontWeight: 600, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <Mail size={18} /> Send Invitation
          </button>
        </form>
      </Modal>
    </div>
  );
}
