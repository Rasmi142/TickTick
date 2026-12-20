'use client';
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTask } from '@/context/TaskContext';
import { useCategory } from '@/context/CategoryContext';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { Subtask, Task } from '@/types';
import {
  ArrowLeft,
  Calendar,
  Tag,
  AlertCircle,
  CheckCircle2,
  Clock,
  Users,
  Mail,
  Plus,
  CheckSquare,
  Square,
  Paperclip,
  Trash2,
  Edit2,
  X,
  Hash,
  Play,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { TaskForm } from '@/components/tasks/TaskForm';
import { FocusOverlay } from '@/components/smart/FocusOverlay';

export default function TaskDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = String(params?.id || '');
  const router = useRouter();
  const { tasks, updateTask, deleteTask, fetchTasks, loading } = useTask();
  const { categories } = useCategory();
  const { canEdit } = useAuth();

  const [task, setTask] = useState<Task | null>(null);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isFocusOpen, setIsFocusOpen] = useState(false);
  const [isBreakingDown, setIsBreakingDown] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  useEffect(() => {
    if (!loading) {
      const foundTask = tasks.find((t) => t.id === id || t._id === id);
      if (foundTask) setTask(foundTask);
      else router.push('/tasks');
    }
  }, [tasks, loading, id, router]);

  useEffect(() => {
    api.get('/team/members')
      .then((res) => {
        if (Array.isArray(res.data)) setTeamMembers(res.data);
      })
      .catch(() => {});
  }, []);

  if (loading || !task) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading task...</div>;
  }

  const category =
    categories.find((c) => c.id === task.categoryId || c._id === task.categoryId) ||
    (typeof task.categoryId === 'object' && task.categoryId ? task.categoryId : { categoryName: 'Uncategorized' });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getPriorityColor = () => {
    switch (task.priority) {
      case 'high':
        return '#ef4444';
      case 'medium':
        return '#f59e0b';
      case 'low':
        return '#10b981';
      default:
        return '#94a3b8';
    }
  };

  const isCompleted = task.status === 'completed';
  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
  const completedSubtasksCount = subtasks.filter((s) => s.isCompleted).length;
  const subtaskPercent = subtasks.length > 0 ? Math.round((completedSubtasksCount / subtasks.length) * 100) : 0;

  const assignees = Array.isArray(task.assignees) ? task.assignees.filter(Boolean) : [];
  const tags = Array.isArray(task.tags) ? task.tags.filter(Boolean) : [];
  const attachments = Array.isArray(task.attachments) ? task.attachments.filter(Boolean) : [];

  const handleToggleSubtask = async (subtaskId: string) => {
    const updatedSubtasks: Subtask[] = subtasks.map((s) =>
      s.id === subtaskId ? { ...s, isCompleted: !s.isCompleted } : s
    );
    await updateTask(task.id, { subtasks: updatedSubtasks });
  };

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    const updatedSubtasks: Subtask[] = [
      ...subtasks,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title: newSubtaskTitle.trim(), isCompleted: false },
    ];
    await updateTask(task.id, { subtasks: updatedSubtasks });
    setNewSubtaskTitle('');
  };

  const handleDeleteSubtask = async (subtaskId: string) => {
    const updatedSubtasks = subtasks.filter((s) => s.id !== subtaskId);
    await updateTask(task.id, { subtasks: updatedSubtasks });
  };

  const handleAssignPerson = async (personNameOrEmail: string) => {
    const trimmed = personNameOrEmail.trim();
    if (!trimmed || assignees.includes(trimmed)) return;
    await updateTask(task.id, { assignees: [...assignees, trimmed] });
  };

  const handleRemoveAssignee = async (person: string) => {
    await updateTask(task.id, { assignees: assignees.filter((a) => a !== person) });
  };

  const handleInviteAndAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = inviteEmail.trim();
    if (!email) return;

    try {
      await api.post('/team/invite', { email, role: 'Editor' }).catch(() => {});
      await handleAssignPerson(email);
      setInviteEmail('');
      setIsInviteModalOpen(false);
    } catch (error) {
      console.error('Failed to assign member', error);
    }
  };

  const handleDeleteTask = async () => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      await deleteTask(task.id);
      router.push('/tasks');
    }
  };

  // Real workspace members not yet assigned to this task (never hardcoded dummy users)
  const availableTeamMembers = teamMembers.filter(
    (m) => !assignees.includes(m.name) && !assignees.includes(m.email)
  );

  return (
    <div style={{ maxWidth: '880px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px', paddingBottom: '40px' }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button
            onClick={() => router.push('/tasks')}
            style={{ background: 'var(--panel-bg)', color: 'var(--foreground)', border: '1px solid var(--border-strong)', padding: '11px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            title="Back to Tasks"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, margin: 0 }}>Task Details</h1>
        </div>

        {canEdit && (
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setIsFocusOpen(true)}
              style={{ background: 'var(--card-yellow)', color: '#111111', border: 'none', padding: '10px 16px', borderRadius: '20px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
            >
              <Play size={15} /> Focus Mode
            </button>
            <button
              onClick={() => setIsEditModalOpen(true)}
              style={{ background: 'var(--panel-bg)', color: 'var(--foreground)', border: '1px solid var(--border-strong)', padding: '10px 16px', borderRadius: '20px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Edit2 size={15} /> Edit Task
            </button>
            <button
              onClick={handleDeleteTask}
              style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.35)', padding: '10px 16px', borderRadius: '20px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Trash2 size={15} /> Delete
            </button>
          </div>
        )}
      </header>

      <div style={{ background: 'var(--panel-bg)', padding: '28px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', position: 'relative' }}>
        {/* Header & Primary Action */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ flex: 1, minWidth: '240px' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '12px', textDecoration: isCompleted ? 'line-through' : 'none', opacity: isCompleted ? 0.6 : 1, color: 'var(--foreground)', lineHeight: 1.2 }}>
              {task.title}
            </h2>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'var(--border)', padding: '6px 12px', borderRadius: '20px', fontSize: '0.86rem', fontWeight: 600, color: 'var(--foreground)' }}>
                <Tag size={15} /> {(category as any).categoryName || 'Uncategorized'}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'var(--border)', padding: '6px 12px', borderRadius: '20px', fontSize: '0.86rem', fontWeight: 600, color: getPriorityColor() }}>
                <AlertCircle size={15} /> Priority: {task.priority.toUpperCase()}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: isCompleted ? 'rgba(16, 185, 129, 0.14)' : 'rgba(245, 158, 11, 0.14)', padding: '6px 12px', borderRadius: '20px', fontSize: '0.86rem', fontWeight: 600, color: isCompleted ? '#10b981' : '#f59e0b' }}>
                {isCompleted ? <CheckCircle2 size={15} /> : <Clock size={15} />}
                Status: {task.status.toUpperCase()}
              </span>
            </div>
          </div>

          {canEdit && (
            <button
              onClick={() => updateTask(task.id, { status: isCompleted ? 'pending' : 'completed' })}
              style={{
                background: isCompleted ? 'var(--border-strong)' : 'var(--sidebar-yellow)',
                color: isCompleted ? 'var(--foreground)' : '#111',
                border: 'none',
                padding: '12px 22px',
                borderRadius: '24px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <CheckCircle2 size={18} />
              {isCompleted ? 'Mark as Pending' : 'Mark as Completed'}
            </button>
          )}
        </div>

        {/* Description */}
        <div style={{ background: 'var(--border)', padding: '20px', borderRadius: '16px', marginBottom: '24px' }}>
          <h3 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: '10px', color: 'var(--foreground)' }}>Description</h3>
          <p style={{ color: 'var(--text-muted)', lineHeight: 1.65, whiteSpace: 'pre-wrap', margin: 0 }}>
            {task.description || 'No description provided.'}
          </p>
        </div>

        {/* Schedule Metadata */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', borderTop: '1px solid var(--border-strong)', paddingTop: '20px', marginBottom: '24px' }}>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '4px' }}>Deadline</p>
            <p style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', color: new Date(task.deadline) < new Date() && !isCompleted ? '#ef4444' : 'var(--foreground)', margin: 0 }}>
              <Calendar size={17} /> {formatDate(task.deadline)}
            </p>
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '4px' }}>Created Date</p>
            <p style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--foreground)', margin: 0 }}>
              <Clock size={17} /> {formatDate(task.createdAt)}
            </p>
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '4px' }}>Duration, Energy &amp; Focus Logged</p>
            <p style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--foreground)', margin: 0 }}>
              <Zap size={17} color="var(--card-yellow)" /> ~{task.estimatedMinutes || 30}m • {(task.energyLevel || 'medium').toUpperCase()} energy • {task.focusMinutesLogged || 0}m focused
            </p>
          </div>
        </div>

        {/* Interactive Subtasks Section */}
        <div style={{ borderTop: '1px solid var(--border-strong)', paddingTop: '24px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--foreground)', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              <CheckSquare size={20} color="var(--card-green)" /> Subtasks ({completedSubtasksCount}/{subtasks.length})
            </h3>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              {canEdit && (
                <button
                  type="button"
                  disabled={isBreakingDown}
                  onClick={async () => {
                    setIsBreakingDown(true);
                    try {
                      const res = await api.post(`/smart/breakdown/${task.id}`);
                      if (res.data) {
                        setTask({ ...res.data, id: res.data._id || res.data.id });
                        await fetchTasks();
                      }
                    } finally {
                      setIsBreakingDown(false);
                    }
                  }}
                  style={{
                    background: 'var(--card-purple)',
                    color: '#111111',
                    border: 'none',
                    padding: '6px 12px',
                    borderRadius: '999px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    cursor: 'pointer',
                  }}
                >
                  <Sparkles size={13} /> {isBreakingDown ? 'Generating...' : 'AI Break Into Steps'}
                </button>
              )}
              {subtasks.length > 0 && (
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--card-green)' }}>{subtaskPercent}% Complete</span>
              )}
            </div>
          </div>

          {subtasks.length > 0 && (
            <div style={{ width: '100%', height: '8px', background: 'var(--border-strong)', borderRadius: '999px', overflow: 'hidden', marginBottom: '16px' }}>
              <div style={{ width: `${subtaskPercent}%`, height: '100%', background: 'var(--card-green)', transition: 'width 0.25s ease' }} />
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
            {subtasks.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>No subtasks added yet. Add checklist items below.</p>
            ) : (
              subtasks.map((st) => (
                <div
                  key={st.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    background: 'var(--border)',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => canEdit && handleToggleSubtask(st.id)}
                    disabled={!canEdit}
                    style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, textAlign: 'left', color: 'var(--foreground)', fontSize: '0.96rem', fontWeight: 500, cursor: canEdit ? 'pointer' : 'default' }}
                  >
                    {st.isCompleted ? (
                      <CheckSquare size={19} color="#10b981" />
                    ) : (
                      <Square size={19} color="var(--text-muted)" />
                    )}
                    <span style={{ textDecoration: st.isCompleted ? 'line-through' : 'none', opacity: st.isCompleted ? 0.6 : 1 }}>
                      {st.title}
                    </span>
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => handleDeleteSubtask(st.id)}
                      style={{ color: 'var(--text-muted)', padding: '4px' }}
                      title="Remove Subtask"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          {canEdit && (
            <form onSubmit={handleAddSubtask} style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                placeholder="Add a new subtask..."
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                style={{ flex: 1, padding: '10px 14px', borderRadius: '10px', background: 'var(--border)', border: '1px solid var(--border-strong)', color: 'var(--foreground)', fontSize: '0.92rem' }}
              />
              <button
                type="submit"
                style={{ background: 'var(--card-blue)', color: '#111', fontWeight: 700, padding: '10px 16px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Plus size={16} /> Add
              </button>
            </form>
          )}
        </div>

        {/* Tags Section */}
        {tags.length > 0 && (
          <div style={{ borderTop: '1px solid var(--border-strong)', paddingTop: '20px', marginBottom: '24px' }}>
            <h3 style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--foreground)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Hash size={18} color="var(--card-purple)" /> Tags
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {tags.map((t) => (
                <span key={t} style={{ background: 'var(--card-purple)', color: '#111', padding: '5px 14px', borderRadius: '999px', fontSize: '0.84rem', fontWeight: 700 }}>
                  #{t}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Attachments Section */}
        {attachments.length > 0 && (
          <div style={{ borderTop: '1px solid var(--border-strong)', paddingTop: '20px', marginBottom: '24px' }}>
            <h3 style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--foreground)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Paperclip size={18} color="var(--card-yellow)" /> Attachments ({attachments.length})
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px' }}>
              {attachments.map((src, i) => (
                <div key={i} style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-strong)', background: 'var(--border)' }}>
                  <img src={src} alt={`Attachment ${i + 1}`} style={{ width: '100%', height: '150px', objectFit: 'cover', display: 'block' }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Assigned Team Section (Real Task Assignees Only — Zero Fake Members) */}
        <div style={{ borderTop: '1px solid var(--border-strong)', paddingTop: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--foreground)', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              <Users size={20} /> Assigned People ({assignees.length})
            </h3>
            {canEdit && (
              <button
                onClick={() => setIsInviteModalOpen(true)}
                style={{ background: 'var(--border)', color: 'var(--foreground)', padding: '8px 16px', borderRadius: '20px', fontSize: '0.88rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid var(--border-strong)', cursor: 'pointer' }}
              >
                <Plus size={16} /> Assign / Invite
              </button>
            )}
          </div>

          {assignees.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', margin: 0 }}>
              No team members assigned to this task yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {assignees.map((person, idx) => (
                <div
                  key={`${person}-${idx}`}
                  style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--border)', padding: '10px 14px', borderRadius: '12px', border: '1px solid var(--border-strong)' }}
                >
                  <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'var(--card-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#111', fontWeight: 700, fontSize: '0.86rem' }}>
                    {person.charAt(0).toUpperCase()}
                  </div>
                  <span style={{ fontWeight: 600, color: 'var(--foreground)' }}>{person}</span>
                  {canEdit && (
                    <button
                      onClick={() => handleRemoveAssignee(person)}
                      style={{ color: 'var(--text-muted)', padding: '2px', marginLeft: '4px' }}
                      title="Unassign"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Assign / Invite Modal */}
      <Modal isOpen={isInviteModalOpen} onClose={() => setIsInviteModalOpen(false)} title="Assign or Invite to Task">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {availableTeamMembers.length > 0 && (
            <div>
              <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                Select Existing Workspace Member
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {availableTeamMembers.map((m, i) => (
                  <button
                    key={m.id || i}
                    type="button"
                    onClick={async () => {
                      await handleAssignPerson(m.name || m.email);
                      setIsInviteModalOpen(false);
                    }}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: '10px', background: 'var(--border)', border: '1px solid var(--border-strong)', color: 'var(--foreground)', fontWeight: 600 }}
                  >
                    <span>{m.name || m.email}</span>
                    <Plus size={16} color="var(--card-blue)" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleInviteAndAssign} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                Assign by Name or Invite Email
              </label>
              <input
                type="text"
                placeholder="Enter name or colleague@example.com..."
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                style={{ width: '100%', padding: '12px', background: 'var(--border)', border: '1px solid var(--border-strong)', borderRadius: '8px', color: 'var(--foreground)' }}
                required
              />
            </div>
            <button
              type="submit"
              style={{ width: '100%', padding: '12px', background: 'var(--card-blue)', color: '#111', fontWeight: 700, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              <Mail size={18} /> Assign to Task
            </button>
          </form>
        </div>
      </Modal>

      {/* Edit Task Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit Task">
        <TaskForm
          initialData={task}
          onSubmit={async (updatedData) => {
            await updateTask(task.id, updatedData);
            setIsEditModalOpen(false);
          }}
          onCancel={() => setIsEditModalOpen(false)}
        />
      </Modal>

      {isFocusOpen && (
        <FocusOverlay
          task={task}
          onClose={() => setIsFocusOpen(false)}
          onSessionSaved={() => fetchTasks()}
        />
      )}
    </div>
  );
}
