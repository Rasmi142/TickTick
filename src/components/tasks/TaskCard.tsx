import React from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Task } from '@/types';
import { Calendar, Tag, AlertCircle, CheckCircle2, Paperclip, CheckSquare } from 'lucide-react';
import styles from './TaskCard.module.css';

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onToggleStatus: (task: Task) => void;
  index?: number;
}

export const TaskCard: React.FC<TaskCardProps> = ({ 
  task, 
  onEdit, 
  onDelete, 
  onToggleStatus,
  index = 0
}) => {
  const router = useRouter();
  const { canEdit } = useAuth();
  const isCompleted = task.status === 'completed';

  const getPriorityColor = () => {
    switch (task.priority) {
      case 'high': return '#f87171'; // Red text for high priority on bright cards
      case 'medium': return '#d97706'; // Orange text for medium
      case 'low': return '#15803d'; // Green text for low
      default: return '#111111';
    }
  };

  const formatDate = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = { 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  // Pastel colors to match theme
  const cardColors = ['bg-yellow', 'bg-purple', 'bg-pink', 'bg-green', 'bg-blue'];
  const colorClass = cardColors[index % cardColors.length];

  return (
    <div className={`${styles.card} ${colorClass} ${isCompleted ? styles.completed : ''} animate-scale-in`}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <button 
            className={`${styles.checkBtn} ${isCompleted ? styles.checked : ''}`}
            onClick={() => canEdit && onToggleStatus(task)}
            disabled={!canEdit}
            style={{ opacity: canEdit ? 1 : 0.45, cursor: canEdit ? 'pointer' : 'not-allowed' }}
            title={!canEdit ? 'View-only access' : isCompleted ? 'Mark as pending' : 'Mark as completed'}
          >
            <CheckCircle2 size={24} />
          </button>
          <h3 className={styles.title}>{task.title}</h3>
        </div>
        <div className={styles.actions}>
          <button className={styles.actionBtn} onClick={() => router.push(`/tasks/${task.id}`)}>View</button>
          {canEdit && (
            <>
              <button className={styles.actionBtn} onClick={() => onEdit(task)}>Edit</button>
              <button className={`${styles.actionBtn} ${styles.deleteBtn}`} onClick={() => onDelete(task.id)}>Delete</button>
            </>
          )}
        </div>
      </div>

      <p className={styles.description}>{task.description}</p>

      <div className={styles.footer}>
        <div className={styles.meta}>
          <span className={styles.badge} style={{ color: getPriorityColor() }}>
            <AlertCircle size={14} />
            {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
          </span>
          <span className={styles.badge}>
            <Tag size={14} />
            {typeof task.categoryId === 'object' ? (task.categoryId as any).categoryName : 'Uncategorized'}
          </span>
          <span className={`${styles.badge} ${new Date(task.deadline) < new Date() && !isCompleted ? styles.overdue : ''}`}>
            <Calendar size={14} />
            {formatDate(task.deadline)}
          </span>
        </div>
        
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
          {task.tags && task.tags.map(t => (
            <span key={t} style={{ background: 'rgba(0,0,0,0.1)', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600 }}>#{t}</span>
          ))}
        </div>

        <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '12px', color: '#475569', fontSize: '0.85rem', fontWeight: 600 }}>
            {task.subtasks && task.subtasks.length > 0 && (
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <CheckSquare size={14} />
                {task.subtasks.filter(s => s.isCompleted).length}/{task.subtasks.length}
              </span>
            )}
            {task.attachments && task.attachments.length > 0 && (
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Paperclip size={14} /> {task.attachments.length}
              </span>
            )}
          </div>

          {task.assignees && task.assignees.length > 0 && (
            <div style={{ display: 'flex', gap: '4px' }}>
              {task.assignees.slice(0, 3).map((a, i) => (
                <div key={i} title={a} style={{ width: '24px', height: '24px', borderRadius: '50%', background: '#fff', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700, border: '2px solid rgba(0,0,0,0.1)' }}>
                  {a.charAt(0).toUpperCase()}
                </div>
              ))}
              {task.assignees.length > 3 && (
                <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'rgba(0,0,0,0.1)', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700, border: '2px solid rgba(0,0,0,0.1)' }}>
                  +{task.assignees.length - 3}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
